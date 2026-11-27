from __future__ import annotations

from dataclasses import dataclass

from ..auth import SSO
from ..models.entities import Identity
from ..repositories.students import StudentsRepository


@dataclass(frozen=True)
class LoginResult:
    token: str | None = None
    error: str | None = None


class AuthenticationService:
    def __init__(self, sso: SSO, students: StudentsRepository) -> None:
        self.sso = sso
        self.students = students

    def login(self, username: str, password: str) -> LoginResult:
        student = self.students.by_username(username)
        if student and student.status != "aktif":
            return LoginResult(error="Akun kampus ini dinonaktifkan oleh Akademik.")
        if not student or student.demo_password != password:
            return LoginResult(error="Username atau password tidak sesuai.")
        return LoginResult(token=self.sso.issue_token(self._identity(student)))

    def identity_from_token(self, token: str | None) -> Identity | None:
        if not token:
            return None
        try:
            return self.sso.verify_for_portal(token)
        except ValueError:
            return None

    @staticmethod
    def _identity(student) -> Identity:
        return Identity(student.username, student.nama, student.nim, student.status)
