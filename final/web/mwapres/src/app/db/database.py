from __future__ import annotations

import sqlite3
from pathlib import Path


class Database:
    def __init__(self, data_dir: Path) -> None:
        data_dir.mkdir(parents=True, exist_ok=True)
        self.path = data_dir / "portal.db"
        self._initialize()

    def connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.path)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        return connection

    def _initialize(self) -> None:
        with self.connect() as connection:
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS students (
                    nim TEXT PRIMARY KEY,
                    username TEXT NOT NULL UNIQUE,
                    nama TEXT NOT NULL,
                    academic_status TEXT NOT NULL,
                    demo_password TEXT
                );
                CREATE TABLE IF NOT EXISTS transcript_references (
                    nim TEXT NOT NULL,
                    semester TEXT NOT NULL,
                    artifact_name TEXT NOT NULL UNIQUE,
                    fingerprint INTEGER NOT NULL DEFAULT 0,
                    PRIMARY KEY (nim, semester),
                    FOREIGN KEY (nim) REFERENCES students(nim)
                );
                CREATE TABLE IF NOT EXISTS leaderboard_entries (
                    nama TEXT PRIMARY KEY,
                    ipk TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS games (
                    game_id TEXT PRIMARY KEY,
                    created_at INTEGER NOT NULL,
                    last_seen_at INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS submissions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    game_id TEXT NOT NULL,
                    nim TEXT NOT NULL,
                    nama TEXT,
                    semester TEXT,
                    ipk TEXT,
                    fingerprint INTEGER NOT NULL,
                    accepted INTEGER NOT NULL,
                    reason TEXT NOT NULL,
                    original_filename TEXT NOT NULL,
                    created_at INTEGER NOT NULL,
                    FOREIGN KEY (game_id) REFERENCES games(game_id) ON DELETE CASCADE,
                    FOREIGN KEY (nim) REFERENCES students(nim)
                );
                CREATE INDEX IF NOT EXISTS submissions_game_nim
                    ON submissions(game_id, nim, id DESC);
                """
            )
