from pathlib import Path

root = Path(__file__).resolve().parent
flag = (root / "flag.txt").read_text().strip().encode("ascii")
assert flag and len(flag) <= 512
encoded = [((c ^ ((0x5A + 13 * i) & 255)) + 3 * i) & 255
           for i, c in enumerate(flag)]
(root / "flag_data.h").write_text(
    "/* Dibuat otomatis; edit flag.txt. */\n"
    "static const unsigned char encoded_flag[] = {" +
    ", ".join(f"0x{x:02x}" for x in encoded) + "};\n")
print("flag_data.h dibuat.")
