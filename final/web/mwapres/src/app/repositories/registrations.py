from __future__ import annotations

import time
from decimal import Decimal

from ..db.database import Database
from ..models.entities import LeaderboardEntry, Submission


class RegistrationsRepository:
    def __init__(self, database: Database) -> None:
        self.database = database

    def record(
        self,
        *,
        game_id: str,
        nim: str,
        nama: str | None,
        semester: str | None,
        ipk: Decimal | None,
        fingerprint: int,
        accepted: bool,
        reason: str,
        original_filename: str,
    ) -> Submission:
        created_at = int(time.time())
        with self.database.connect() as connection:
            cursor = connection.execute(
                """
                INSERT INTO submissions(
                    game_id, nim, nama, semester, ipk, fingerprint, accepted,
                    reason, original_filename, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (game_id, nim, nama, semester, str(ipk) if ipk is not None else None, fingerprint,
                 int(accepted), reason, original_filename, created_at),
            )
        return Submission(cursor.lastrowid, game_id, nim, nama, semester, ipk, fingerprint, accepted, reason, created_at)

    def latest_accepted(self, game_id: str, nim: str) -> Submission | None:
        with self.database.connect() as connection:
            row = connection.execute(
                """
                SELECT * FROM submissions
                WHERE game_id = ? AND nim = ? AND accepted = 1
                ORDER BY id DESC LIMIT 1
                """,
                (game_id, nim),
            ).fetchone()
        return self._submission_from_row(row) if row else None

    def leaderboard(self, game_id: str, participant_nim: str | None) -> list[LeaderboardEntry]:
        with self.database.connect() as connection:
            fixed_rows = connection.execute("SELECT nama, ipk FROM leaderboard_entries").fetchall()
        entries = [LeaderboardEntry(0, row["nama"], Decimal(row["ipk"])) for row in fixed_rows]
        accepted = self.latest_accepted(game_id, participant_nim) if participant_nim else self._latest_for_game(game_id)
        if accepted and accepted.ipk is not None:
            entries.append(LeaderboardEntry(0, accepted.nama or accepted.nim, accepted.ipk, own=True))
        ordered = sorted(entries, key=lambda entry: (-entry.ipk, entry.nama))
        return [LeaderboardEntry(rank, entry.nama, entry.ipk, entry.own) for rank, entry in enumerate(ordered, 1)]

    def _latest_for_game(self, game_id: str) -> Submission | None:
        with self.database.connect() as connection:
            row = connection.execute(
                """
                SELECT * FROM submissions
                WHERE game_id = ? AND accepted = 1
                ORDER BY id DESC LIMIT 1
                """,
                (game_id,),
            ).fetchone()
        return self._submission_from_row(row) if row else None

    @staticmethod
    def _submission_from_row(row) -> Submission:
        return Submission(
            id=row["id"], game_id=row["game_id"], nim=row["nim"], nama=row["nama"],
            semester=row["semester"], ipk=Decimal(row["ipk"]) if row["ipk"] is not None else None,
            fingerprint=row["fingerprint"], accepted=bool(row["accepted"]), reason=row["reason"],
            created_at=row["created_at"],
        )
