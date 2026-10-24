#!/usr/bin/env python3
"""Organizer-only deterministic instance generator. Do not distribute."""

from pathlib import Path

FLAG = b"agrihack{ayo_diinget_inget_lagi_radignya_uasnya_susah_btw}"
SECRET_STATE = 9

TRUTH_TABLE = [
    0, 1, 0, 1,
    0, 1, 1, 0,
    1, 0, 1, 0,
    1, 0, 0, 1,
]


def encrypt(plaintext: bytes, secret_state: int) -> bytes:
    if not 0 <= secret_state < 16:
        raise ValueError("secret_state must be a 4-bit integer")

    plaintext_bits = [
        (byte >> bit_index) & 1
        for byte in plaintext
        for bit_index in range(7, -1, -1)
    ]

    ciphertext_bits = []

    for i, plaintext_bit in enumerate(plaintext_bits):
        state = (secret_state + i) & 0xF
        ciphertext_bits.append(
            plaintext_bit ^ TRUTH_TABLE[state]
        )

    ciphertext = bytearray()

    for i in range(0, len(ciphertext_bits), 8):
        value = 0

        for bit in ciphertext_bits[i:i + 8]:
            value = (value << 1) | bit

        ciphertext.append(value)

    return bytes(ciphertext)

def main() -> None:
    ciphertext = encrypt(FLAG, SECRET_STATE)

    lines = [
        "ciphertext_hex = " + ciphertext.hex(),
        "",
    ]

    output_path = Path(__file__).with_name("output.txt")
    output_path.write_text("\n".join(lines), encoding="utf-8")

    print(output_path.read_text(encoding="utf-8"), end="")


if __name__ == "__main__":
    main()