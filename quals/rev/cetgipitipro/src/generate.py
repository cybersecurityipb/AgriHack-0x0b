from pathlib import Path

ROOT = Path(__file__).resolve().parent
# Lisensi admin; tidak disalin ke EXE. 16 huruf kapital/angka, 4 grup.
LICENSE = "C33T-G1PT-PR0O-4B1S"
key = LICENSE.replace("-", "").encode("ascii")
assert len(key) == 16 and all(48 <= x <= 57 or 65 <= x <= 90 for x in key)
targets = []
previous = 0x6D
for i in range(16):
    current = key[(i * 5 + 3) % 16]
    targets.append(((current ^ previous) * (2 * i + 3) + 17 * i) & 255)
    previous = current
flag = (ROOT / "flag.txt").read_text().strip().encode("ascii")
assert flag and len(flag) <= 512
encoded = [c ^ key[(i * 7) % 16] ^ ((0x39 + 11 * i) & 255)
           for i, c in enumerate(flag)]
def array(name, values):
    return "static const unsigned char " + name + "[] = {" + ", ".join(
        f"0x{x:02x}" for x in values) + "};\n"
(ROOT / "license_data.h").write_text(
    "/* Dibuat otomatis; jangan edit. */\n" + array("targets", targets) +
    array("encoded_flag", encoded))
print("license_data.h dibuat.")
