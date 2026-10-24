TRUTH_TABLE = [
    0, 1, 0, 1,
    0, 1, 1, 0,
    1, 0, 1, 0,
    1, 0, 0, 1,
]

ciphertext_hex = (
    "33ca20c43acc31c629cc2bc20dc93bc4"
    "3cca37d90dc43cca37d90dc133ca3bf2"
    "20cc36c435c32bcc0dd833de3cd433f2"
    "21d821cc3af230d925d0"
)

ciphertext = bytes.fromhex(ciphertext_hex)


def F(state):
    # Represent state as four bits: ABCD
    A = (state >> 3) & 1
    B = (state >> 2) & 1
    C = (state >> 1) & 1
    D = state & 1

    return A ^ (B & C) ^ D


def generate_keystream(k, length):
    # Generate one keystream bit per ciphertext bit
    bits = [
        F((k + i) % 16)
        for i in range(length * 8)
    ]

    # Pack every 8 bits into one byte, most-significant bit first
    return bytes(
        int("".join(map(str, bits[i:i + 8])), 2)
        for i in range(0, len(bits), 8)
    )


# Try all possible initial states from 0 to 15
for k in range(16):
    keystream = generate_keystream(k, len(ciphertext))

    # Decrypt ciphertext using XOR
    plaintext = bytes(
        c ^ key for c, key in zip(ciphertext, keystream)
    )

    if plaintext.startswith(b"agrihack{") and plaintext.endswith(b"}"):
        print("K =", k)
        print("Flag =", plaintext.decode())
        break