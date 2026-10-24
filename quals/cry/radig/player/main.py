#!/usr/bin/env python3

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