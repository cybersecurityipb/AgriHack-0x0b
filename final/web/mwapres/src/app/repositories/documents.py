from __future__ import annotations

from ..db.database import Database
from ..models.entities import TranscriptReference


class DocumentsRepository:
    def __init__(self, database: Database) -> None:
        self.database = database

    def for_nim(self, nim: str, semester: str | None = None) -> TranscriptReference | None:
        query = """
            SELECT reference.nim, student.nama, reference.semester, reference.artifact_name, reference.fingerprint
            FROM transcript_references AS reference
            JOIN students AS student ON student.nim = reference.nim
            WHERE reference.nim = ?
        """
        parameters: tuple[str, ...] = (nim,)
        if semester is not None:
            query += " AND reference.semester = ?"
            parameters += (semester,)
        with self.database.connect() as connection:
            row = connection.execute(query, parameters).fetchone()
        if not row:
            return None
        return TranscriptReference(
            nim=row["nim"],
            nama=row["nama"],
            semester=row["semester"],
            artifact_name=row["artifact_name"],
            fingerprint=row["fingerprint"],
        )

    def sync_fingerprint(self, artifact_name: str, fingerprint: int) -> None:
        with self.database.connect() as connection:
            cursor = connection.execute(
                "UPDATE transcript_references SET fingerprint = ? WHERE artifact_name = ?",
                (fingerprint, artifact_name),
            )
        if cursor.rowcount != 1:
            raise RuntimeError(f"No transcript reference found for {artifact_name}")
