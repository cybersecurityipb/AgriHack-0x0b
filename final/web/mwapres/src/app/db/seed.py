from __future__ import annotations

from .database import Database


def seed_catalog(database: Database) -> None:
    students = (
        ("22/490001/EK/10001", "budi", "Budi Santosa", "aktif", "mahasiswaaktif"),
        ("21/478312/EK/23409", "gibranto", "Gibranto Rakabuming Raka", "do", None),
    )
    transcript_references = (("21/478312/EK/23409", "Semester 6", "transkrip_gibranto_A.xlsx"),)
    leaderboard_entries = (("Mahfud", "3.99"), ("Anies Rasyid Baswedan", "3.98"), ("Ganjar Pranowo", "3.60"))
    with database.connect() as connection:
        connection.executemany(
            """
            INSERT OR IGNORE INTO students(nim, username, nama, academic_status, demo_password)
            VALUES (?, ?, ?, ?, ?)
            """,
            students,
        )
        connection.executemany(
            """
            INSERT OR IGNORE INTO transcript_references(nim, semester, artifact_name)
            VALUES (?, ?, ?)
            """,
            transcript_references,
        )
        connection.executemany(
            "INSERT OR IGNORE INTO leaderboard_entries(nama, ipk) VALUES (?, ?)",
            leaderboard_entries,
        )
