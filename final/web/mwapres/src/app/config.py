from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    data_dir: Path
    runtime_dir: Path
    transcript_path: Path
    flag: str
    cookie_secure: bool

    @classmethod
    def from_environment(cls) -> "Settings":
        root = project_root()
        return cls(
            data_dir=Path(os.getenv("DATA_DIR", root / "data")),
            runtime_dir=Path(os.getenv("RUNTIME_DIR", root / "runtime")),
            transcript_path=Path(os.getenv("TRANSCRIPT_PATH", root / "assets" / "transkrip_gibranto_A.xlsx")),
            flag=os.getenv("FLAG", "FLAG_NOT_CONFIGURED"),
            cookie_secure=os.getenv("COOKIE_SECURE", "false").lower() == "true",
        )


def project_root() -> Path:
    return Path(__file__).resolve().parents[1]
