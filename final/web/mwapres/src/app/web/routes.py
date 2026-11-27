from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlencode

from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import HTMLResponse, RedirectResponse, Response
from fastapi.templating import Jinja2Templates

from ..auth import SSO
from ..config import Settings, project_root
from ..models.entities import Identity
from ..repositories.documents import DocumentsRepository
from ..repositories.registrations import RegistrationsRepository
from ..services.authentication import AuthenticationService
from ..services.registrations import RegistrationService


@dataclass(frozen=True)
class PortalServices:
    settings: Settings
    sso: SSO
    authentication: AuthenticationService
    documents: DocumentsRepository
    registrations: RegistrationsRepository
    registration_service: RegistrationService
    archive_bytes: bytes
    archive_fingerprint: int
    game_cookie_name: str
    token_cookie_name: str
    token_ttl_seconds: int
    login_error: str


def create_router(services: PortalServices) -> APIRouter:
    router = APIRouter()
    templates = Jinja2Templates(directory=str(project_root() / "app" / "templates"))

    def identity(request: Request) -> Identity | None:
        return services.authentication.identity_from_token(request.cookies.get(services.token_cookie_name))

    def document_for(request: Request):
        return services.registration_service.document_for(identity(request))

    def base_context(request: Request, **extra: object) -> dict[str, object]:
        current = identity(request)
        participant_nim = current.nim if current else None
        return {
            "request": request,
            "identity": current,
            "can_access_documents": document_for(request) is not None,
            "leaderboard": services.registrations.leaderboard(request.state.game_id, participant_nim),
            "target_fingerprint": services.archive_fingerprint,
            **extra,
        }

    def registration_context(request: Request, **extra: object) -> dict[str, object]:
        current = identity(request)
        document = document_for(request)
        latest = services.registrations.latest_accepted(request.state.game_id, current.nim) if current else None
        leaderboard = services.registrations.leaderboard(request.state.game_id, current.nim if current else None)
        rank = next((entry.rank for entry in leaderboard if entry.own), None)
        won = bool(document and latest and latest.ipk == 4 and latest.fingerprint == document.fingerprint and rank == 1)
        return base_context(
            request,
            document=document,
            latest=latest,
            leaderboard=leaderboard,
            rank=rank,
            flag=services.settings.flag if won else None,
            **extra,
        )

    @router.get("/", response_class=HTMLResponse)
    async def index(request: Request) -> HTMLResponse:
        return templates.TemplateResponse(request, "index.html", base_context(request))

    @router.get("/sso/public-key")
    async def public_key() -> Response:
        return Response(services.sso.public_pem, media_type="application/x-pem-file")

    @router.get("/sso/login", response_class=HTMLResponse)
    async def login_form(request: Request, error: str | None = None) -> HTMLResponse:
        return templates.TemplateResponse(request, "login.html", base_context(request, error=error))

    @router.post("/sso/login")
    async def login(username: str = Form(""), password: str = Form("")) -> RedirectResponse:
        result = services.authentication.login(username, password)
        if not result.token:
            return _redirect_to_login(result.error or services.login_error)
        response = RedirectResponse("/", status_code=303)
        response.set_cookie(
            services.token_cookie_name,
            result.token,
            max_age=services.token_ttl_seconds,
            httponly=True,
            samesite="lax",
            secure=services.settings.cookie_secure,
            path="/",
        )
        return response

    @router.post("/logout")
    async def logout() -> RedirectResponse:
        response = RedirectResponse("/", status_code=303)
        response.delete_cookie(services.token_cookie_name, path="/")
        return response

    @router.get("/berkas", response_class=HTMLResponse)
    async def files(request: Request) -> HTMLResponse:
        if document_for(request) is None:
            return _redirect_to_login(services.login_error)
        return templates.TemplateResponse(request, "berkas.html", base_context(request))

    @router.get("/berkas/transkrip.xlsx")
    async def download_transcript(request: Request) -> Response:
        document = document_for(request)
        if document is None:
            return _redirect_to_login(services.login_error)
        return Response(
            services.archive_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename={Path(document.artifact_name).name}"},
        )

    @router.get("/pendaftaran", response_class=HTMLResponse)
    async def registration_form(request: Request) -> HTMLResponse:
        if document_for(request) is None:
            return _redirect_to_login(services.login_error)
        return templates.TemplateResponse(request, "pendaftaran.html", registration_context(request))

    @router.post("/pendaftaran", response_class=HTMLResponse)
    async def register(request: Request, transcript: UploadFile = File(...)) -> HTMLResponse:
        current = identity(request)
        if not current or document_for(request) is None:
            return _redirect_to_login(services.login_error)
        raw = await transcript.read(200 * 1024 + 1)
        filename = Path(transcript.filename or "unggahan.xlsx").name
        result = services.registration_service.submit(request.state.game_id, current, filename, raw)
        return templates.TemplateResponse(
            request,
            "pendaftaran.html",
            registration_context(request, submission=result, filename=filename),
        )

    return router


def _redirect_to_login(message: str) -> RedirectResponse:
    return RedirectResponse(f"/sso/login?{urlencode({'error': message})}", status_code=303)
