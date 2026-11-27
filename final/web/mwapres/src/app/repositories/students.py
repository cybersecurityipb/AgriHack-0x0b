from __future__ import annotations

from ..db.database import Database
from ..models.entities import Student


class StudentsRepository:
    def __init__(self, database: Database) -> None:
        self.database = database

    def by_username(self, username: str) -> Student | None:
        with self.database.connect() as connection:
            row = connection.execute("SELECT * FROM students WHERE username = ?", (username,)).fetchone()
        return self._from_row(row) if row else None

    def by_nim(self, nim: str) -> Student | None:
        with self.database.connect() as connection:
            row = connection.execute("SELECT * FROM students WHERE nim = ?", (nim,)).fetchone()
        return self._from_row(row) if row else None

    @staticmethod
    def _from_row(row) -> Student:
        return Student(
            username=row["username"],
            nama=row["nama"],
            nim=row["nim"],
            status=row["academic_status"],
            demo_password=row["demo_password"],
        )
