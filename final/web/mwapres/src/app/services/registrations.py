from __future__ import annotations

from pathlib import Path

from ..models.entities import Identity, TranscriptReference
from ..repositories.documents import DocumentsRepository
from ..repositories.registrations import RegistrationsRepository
from ..repositories.students import StudentsRepository
from ..transcript import VerificationResult, compute_fingerprint, verify_transcript


class RegistrationService:
    def __init__(
        self,
        students: StudentsRepository,
        documents: DocumentsRepository,
        registrations: RegistrationsRepository,
    ) -> None:
        self.students = students
        self.documents = documents
        self.registrations = registrations

    def document_for(self, identity: Identity | None) -> TranscriptReference | None:
        if not identity or not identity.active or not self.students.by_nim(identity.nim):
            return None
        return self.documents.for_nim(identity.nim)

    def submit(self, game_id: str, identity: Identity, filename: str, raw: bytes) -> VerificationResult:
        reference = self.document_for(identity)
        if reference is None:
            result = VerificationResult(False, "Identitas akun tidak memiliki arsip transkrip.", compute_fingerprint(raw))
        else:
            result = verify_transcript(raw, reference)
        self.registrations.record(
            game_id=game_id,
            nim=identity.nim,
            nama=result.nama,
            semester=result.semester,
            ipk=result.ipk,
            fingerprint=result.fingerprint,
            accepted=result.accepted,
            reason=result.reason,
            original_filename=Path(filename).name,
        )
        return result
