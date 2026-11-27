from __future__ import annotations

import secrets
import time

from ..db.database import Database


class GamesRepository:
    def __init__(self, database: Database, game_ttl_seconds: int) -> None:
        self.database = database
        self.game_ttl_seconds = game_ttl_seconds

    def get_or_create(self, game_id: str | None) -> tuple[str, bool]:
        now = int(time.time())
        with self.database.connect() as connection:
            connection.execute("DELETE FROM games WHERE last_seen_at < ?", (now - self.game_ttl_seconds,))
            if game_id and self._exists(connection, game_id):
                connection.execute("UPDATE games SET last_seen_at = ? WHERE game_id = ?", (now, game_id))
                return game_id, False

            game_id = secrets.token_urlsafe(32)
            connection.execute(
                "INSERT INTO games(game_id, created_at, last_seen_at) VALUES (?, ?, ?)",
                (game_id, now, now),
            )
            return game_id, True

    @staticmethod
    def _exists(connection, game_id: str) -> bool:
        return connection.execute("SELECT 1 FROM games WHERE game_id = ?", (game_id,)).fetchone() is not None
