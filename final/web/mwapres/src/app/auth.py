from __future__ import annotations

import base64
from datetime import datetime, timedelta, timezone
from pathlib import Path

import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

from .models.entities import Identity


class TokenError(ValueError):
    """Raised when the portal cannot verify an identity token."""


class SSO:
    """Small local SSO simulator with a runtime-generated RSA keypair."""

    def __init__(self, runtime_dir: Path) -> None:
        runtime_dir.mkdir(parents=True, exist_ok=True)
        self._private_path = runtime_dir / "sso_private.pem"
        self._public_path = runtime_dir / "sso_public.pem"
        self._private_pem, self._public_pem = self._load_or_create_keypair()
        public_key = serialization.load_pem_public_key(self._public_pem)
        public_der = public_key.public_bytes(
            serialization.Encoding.DER,
            serialization.PublicFormat.SubjectPublicKeyInfo,
        )
        self._hmac_key = base64.b64encode(public_der)

    @property
    def public_pem(self) -> bytes:
        return self._public_pem

    @property
    def public_hmac_material(self) -> bytes:
        return self._hmac_key

    def issue_token(self, identity: Identity) -> str:
        now = datetime.now(timezone.utc)
        claims = {
            "sub": identity.username,
            "nama": identity.nama,
            "nim": identity.nim,
            "status": identity.status,
            "iss": "sso-ugm",
            "aud": "portal-mapres",
            "iat": now,
            "exp": now + timedelta(hours=1),
        }
        return jwt.encode(claims, self._private_pem, algorithm="RS256")

    def verify_for_portal(self, token: str) -> Identity:
        try:
            header = jwt.get_unverified_header(token)
            algorithm = header.get("alg")
            key, algorithms = self._verification_key(algorithm)
            claims = jwt.decode(
                token,
                key,
                algorithms=algorithms,
                issuer="sso-ugm",
                audience="portal-mapres",
                options={"require": ["sub", "nama", "nim", "status", "iat", "exp"]},
            )
            return Identity(
                username=str(claims["sub"]),
                nama=str(claims["nama"]),
                nim=str(claims["nim"]),
                status=str(claims["status"]),
            )
        except (jwt.PyJWTError, KeyError, TypeError, ValueError) as error:
            raise TokenError("invalid identity token") from error

    def _verification_key(self, algorithm: object) -> tuple[bytes, list[str]]:
        if algorithm == "RS256":
            return self._public_pem, ["RS256"]
        if algorithm == "HS256":
            return self._hmac_key, ["HS256"]
        raise TokenError("unsupported algorithm")

    def _load_or_create_keypair(self) -> tuple[bytes, bytes]:
        if self._private_path.exists() and self._public_path.exists():
            return self._private_path.read_bytes(), self._public_path.read_bytes()

        private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        private_pem = private_key.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption(),
        )
        public_pem = private_key.public_key().public_bytes(
            serialization.Encoding.PEM,
            serialization.PublicFormat.SubjectPublicKeyInfo,
        )
        self._private_path.write_bytes(private_pem)
        self._public_path.write_bytes(public_pem)
        return private_pem, public_pem
