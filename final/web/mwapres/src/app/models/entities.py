from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class Identity:
    username: str
    nama: str
    nim: str
    status: str

    @property
    def active(self) -> bool:
        return self.status == "aktif"


@dataclass(frozen=True)
class Student:
    username: str
    nama: str
    nim: str
    status: str
    demo_password: str | None


@dataclass(frozen=True)
class TranscriptReference:
    nim: str
    nama: str
    semester: str
    artifact_name: str
    fingerprint: int


@dataclass(frozen=True)
class Submission:
    id: int
    game_id: str
    nim: str
    nama: str | None
    semester: str | None
    ipk: Decimal | None
    fingerprint: int
    accepted: bool
    reason: str
    created_at: int


@dataclass(frozen=True)
class LeaderboardEntry:
    rank: int
    nama: str
    ipk: Decimal
    own: bool = False
