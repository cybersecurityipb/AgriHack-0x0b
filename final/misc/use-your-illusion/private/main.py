#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Split payload into custom RIFF chunks and insert at valid chunk boundaries
(not at the very end of the file).
"""

import struct
from pathlib import Path

# ──────────────────────────────────────────────────────────────
#  KONFIGURASI
# ──────────────────────────────────────────────────────────────
IMG_PATH = Path("cover.webp")
PAYLOAD  = b"agrihack{maybe_this_helps_https://pastebin.com/M0Nn1Gbc}"
# ──────────────────────────────────────────────────────────────


def parse_chunks(data: bytes):
    """Kembalikan list (tag, offset, size) untuk setiap chunk RIFF."""
    chunks = []
    offset = 12
    while offset + 8 <= len(data):
        tag = data[offset:offset + 4]
        size = struct.unpack("<I", data[offset + 4:offset + 8])[0]
        chunks.append((tag, offset, size))
        offset += 8 + size + (size % 2)
    return chunks


def build_chunk(tag: bytes, payload: bytes) -> bytes:
    """Bangun 1 chunk RIFF (tag + size + data + padding genap)."""
    size = len(payload)
    pad = b"\x00" if (size % 2) else b""
    return tag + struct.pack("<I", size) + payload + pad


def split_payload(payload: bytes, n: int):
    """Bagi payload jadi n bagian."""
    part_size = (len(payload) + n - 1) // n
    return [payload[i * part_size:(i + 1) * part_size] for i in range(n)]


def insert_chunks(data: bytearray, parts: list, positions: list) -> bytearray:
    """Sisipkan chunk dari offset terbesar ke terkecil supaya offset tidak bergeser."""
    order = sorted(range(len(parts)), key=lambda i: positions[i], reverse=True)
    for i in order:
        pos = positions[i]
        tag = f"CST{i + 1}".encode("ascii")
        chunk = build_chunk(tag, parts[i])
        data = data[:pos] + chunk + data[pos:]
    struct.pack_into("<I", data, 4, len(data) - 8)
    return data


def extract_all(data: bytes) -> bytes:
    """Ekstrak semua chunk CST<digit> dan gabungkan payload-nya."""
    parts = {}
    for tag, offset, size in parse_chunks(data):
        if len(tag) == 4 and tag[:3] == b"CST" and tag[3:4].isdigit():
            idx = int(tag[3:4])
            parts[idx] = data[offset + 8:offset + 8 + size]
    return b"".join(parts[i] for i in sorted(parts))


def main():
    with open(IMG_PATH, "rb") as f:
        data = bytearray(f.read())
    orig_size = len(data)

    chunks = parse_chunks(data)
    print("── Struktur chunk (sebelum) ──")
    for tag, off, sz in chunks:
        print(f"  {tag.decode('ascii', 'replace'):4}  offset={off:5}  size={sz}")

    # Ambil batas chunk internal (setelah VP8X / sebelum VP8, dan sebelum EXIF/XMP)
    # Jadi tidak ada chunk payload di paling akhir file.
    positions = [off for tag, off, _ in chunks if tag in (b"VP8 ", b"VP8L", b"EXIF", b"XMP ")]
    if not positions:
        raise RuntimeError("Tidak ada batas chunk internal yang ditemukan.")

    parts = split_payload(PAYLOAD, len(positions))
    print(f"\nPayload ({len(PAYLOAD)} bytes) dibagi jadi {len(parts)} bagian:")
    for i, (pos, p) in enumerate(zip(positions, parts), 1):
        print(f"  CST{i} @ offset {pos}: {p}")

    new_data = insert_chunks(data, parts, positions)

    with open(IMG_PATH, "wb") as f:
        f.write(new_data)
    print(f"\n✓ {len(parts)} chunk disisipkan")
    print(f"  Ukuran file: {orig_size} → {len(new_data)} bytes")

    print("\n── Struktur chunk (sesudah) ──")
    for tag, off, sz in parse_chunks(new_data):
        print(f"  {tag.decode('ascii', 'replace'):4}  offset={off:5}  size={sz}")

    extracted = extract_all(new_data)
    print(f"\n✓ Payload terekstrak: {extracted.decode('utf-8', errors='replace')}")
    print(f"  Cocok dengan asli: {extracted == PAYLOAD}")

    try:
        from PIL import Image
        img = Image.open(IMG_PATH)
        img.load()
        print(f"✓ Gambar valid: {img.size} {img.format}")
    except ImportError:
        print("(Pillow tidak terinstall, verifikasi gambar di-skip)")
    except Exception as e:
        print(f"✗ Gambar rusak: {e}")


if __name__ == "__main__":
    main()
