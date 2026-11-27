from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from io import BytesIO
from math import isfinite
from pathlib import PurePosixPath
from zipfile import BadZipFile, ZipFile, is_zipfile

from openpyxl import load_workbook

from .models.entities import TranscriptReference


@dataclass(frozen=True)
class VerificationResult:
    accepted: bool
    reason: str
    fingerprint: int
    nama: str | None = None
    nim: str | None = None
    semester: str | None = None
    ipk: Decimal | None = None


def compute_fingerprint(raw: bytes) -> int:
    return sum(raw)


def verify_transcript(raw: bytes, reference: TranscriptReference) -> VerificationResult:
    if len(raw) > 200 * 1024:
        return _rejected(raw, "Ukuran berkas melampaui batas 200 KB.")

    archive_error = _validate_archive(raw)
    if archive_error:
        return _rejected(raw, archive_error)

    try:
        workbook = load_workbook(BytesIO(raw), data_only=False, read_only=True, keep_links=False)
    except Exception:
        return _rejected(raw, "Isi workbook tidak dapat dibaca.")

    try:
        if workbook.sheetnames != ["Transkrip"]:
            return _rejected(raw, "Workbook harus memiliki satu sheet bernama Transkrip.")

        sheet = workbook["Transkrip"]
        preview = _preview(sheet)
        if sheet["B5"].value != reference.nama:
            return _rejected(raw, "Nama pada transkrip tidak sesuai.", preview)
        if sheet["B6"].value != reference.nim:
            return _rejected(raw, "NIM pada transkrip tidak sesuai.", preview)
        if sheet["B16"].value != reference.semester:
            return _rejected(raw, "Periode transkrip harus Semester 6.", preview)

        ipk_cell = sheet["E18"]
        if ipk_cell.data_type == "f" or (isinstance(ipk_cell.value, str) and ipk_cell.value.startswith("=")):
            return _rejected(raw, "IPK harus berupa angka, bukan formula.", preview)

        ipk = _parse_ipk(ipk_cell.value)
        if ipk is None or ipk_cell.number_format != "0.00":
            return _rejected(raw, "IPK harus numerik pada rentang 0,00–4,00 dengan dua desimal.", preview)

        preview["ipk"] = ipk
        fingerprint = compute_fingerprint(raw)
        if fingerprint != reference.fingerprint:
            return VerificationResult(False, "Fingerprint transkrip tidak cocok.", fingerprint, **preview)
        return VerificationResult(True, "Transkrip terverifikasi.", fingerprint, **preview)
    finally:
        workbook.close()


def _validate_archive(raw: bytes) -> str | None:
    if not raw.startswith(b"PK") or not is_zipfile(BytesIO(raw)):
        return "Berkas bukan XLSX/ZIP yang valid."

    try:
        with ZipFile(BytesIO(raw)) as archive:
            members = archive.infolist()
            names = [member.filename for member in members]
            if len(members) > 100 or len(names) != len(set(names)):
                return "Struktur XLSX tidak diizinkan."
            if sum(member.file_size for member in members) > 5 * 1024 * 1024:
                return "Ukuran isi XLSX melampaui batas."
            for member in members:
                path = PurePosixPath(member.filename)
                if member.flag_bits & 0x1 or path.is_absolute() or ".." in path.parts:
                    return "Struktur XLSX tidak diizinkan."
                if member.filename.lower().endswith("vbaproject.bin"):
                    return "Workbook dengan macro tidak diizinkan."
    except BadZipFile:
        return "XLSX rusak."
    return None


def _preview(sheet) -> dict[str, str | Decimal | None]:
    def value_as_text(cell: str) -> str | None:
        value = sheet[cell].value
        return str(value) if value is not None else None

    return {
        "nama": value_as_text("B5"),
        "nim": value_as_text("B6"),
        "semester": value_as_text("B16"),
    }


def _parse_ipk(value: object) -> Decimal | None:
    if isinstance(value, bool) or not isinstance(value, (int, float, Decimal)):
        return None
    if isinstance(value, float) and not isfinite(value):
        return None
    try:
        ipk = Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None
    if ipk.as_tuple().exponent < -2 or not Decimal("0.00") <= ipk <= Decimal("4.00"):
        return None
    return ipk.quantize(Decimal("0.00"))


def _rejected(
    raw: bytes,
    reason: str,
    preview: dict[str, str | Decimal | None] | None = None,
) -> VerificationResult:
    return VerificationResult(False, reason, compute_fingerprint(raw), **(preview or {}))
