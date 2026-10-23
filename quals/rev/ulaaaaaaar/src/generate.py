"""Jalankan sebelum PyInstaller; flag.txt tidak pernah diimpor game."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
flag = (ROOT / "flag.txt").read_text().strip().encode("ascii")
assert flag and len(flag) <= 512
key = b"gatau-mau-apa-ini-probset-di-paksa-buat-soal-mampus-key-nya-panjang"
encoded = bytes(c ^ key[i % len(key)] ^ ((i * 7 + 19) & 255)
                for i, c in enumerate(flag))
source = '''ENCODED = %r
KEY = b"gatau-mau-apa-ini-probset-di-paksa-buat-soal-mampus-key-nya-panjang"


def decode_flag():
    result = bytearray()
    for i in range(len(ENCODED)):
        value = ENCODED[i] ^ KEY[i %% len(KEY)] ^ ((i * 7 + 19) & 255)
        result.append(value)
    return result.decode("ascii")


def stomach_size():
    return len(ENCODED)
''' % encoded
(ROOT / "decryptor.py").write_text(source)
print("decryptor.py dibuat; flag asli hanya ada di flag.txt.")
