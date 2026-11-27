from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles

from .auth import SSO
from .config import Settings, project_root
from .db.database import Database
from .db.seed import seed_catalog
from .repositories.documents import DocumentsRepository
from .repositories.games import GamesRepository
from .repositories.registrations import RegistrationsRepository
from .repositories.students import StudentsRepository
from .services.authentication import AuthenticationService
from .services.registrations import RegistrationService
from .transcript import compute_fingerprint
from .web.routes import PortalServices, create_router


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_environment()
    archive_bytes = _read_transcript(settings.transcript_path)
    archive_fingerprint = compute_fingerprint(archive_bytes)

    database = Database(settings.data_dir)
    seed_catalog(database)
    students = StudentsRepository(database)
    documents = DocumentsRepository(database)
    documents.sync_fingerprint(settings.transcript_path.name, archive_fingerprint)
    registrations = RegistrationsRepository(database)
    game_ttl_seconds = 24 * 60 * 60
    games = GamesRepository(database, game_ttl_seconds)
    sso = SSO(settings.runtime_dir)
    authentication = AuthenticationService(sso, students)
    registration_service = RegistrationService(students, documents, registrations)

    services = PortalServices(
        settings=settings,
        sso=sso,
        authentication=authentication,
        documents=documents,
        registrations=registrations,
        registration_service=registration_service,
        archive_bytes=archive_bytes,
        archive_fingerprint=archive_fingerprint,
        game_cookie_name="game_id",
        token_cookie_name="portal_token",
        token_ttl_seconds=60 * 60,
        login_error="Identitas SSO tidak dapat diverifikasi.",
    )
    app = FastAPI(title="Seleksi Mapres UGM", docs_url=None, redoc_url=None)
    app.mount("/static", StaticFiles(directory=str(project_root() / "app" / "static")), name="static")
    app.state.archive_bytes = archive_bytes
    app.state.archive_fingerprint = archive_fingerprint
    app.state.sso = sso
    app.state.services = services

    @app.middleware("http")
    async def attach_game(request: Request, call_next):
        game_id, is_new_game = games.get_or_create(request.cookies.get(services.game_cookie_name))
        request.state.game_id = game_id
        response = await call_next(request)
        if is_new_game:
            response.set_cookie(
                services.game_cookie_name,
                game_id,
                max_age=game_ttl_seconds,
                httponly=True,
                samesite="lax",
                secure=settings.cookie_secure,
                path="/",
            )
        return response

    app.include_router(create_router(services))
    return app


def _read_transcript(path: Path) -> bytes:
    if not path.is_file():
        raise RuntimeError(f"Transcript artifact not found: {path}")
    return path.read_bytes()


app = create_app()
