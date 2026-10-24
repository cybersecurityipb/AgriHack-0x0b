import base64
import os
import random
from urllib.parse import unquote

# Nama kota & buah (Indonesia). Semua huruf kecil a-z, satu kata.
WORDS = [
    # kota
    "bogor", "bandung", "jakarta", "medan", "malang", "solo", "bekasi",
    "depok", "cirebon", "padang", "manado", "kupang", "ambon", "jambi",
    "batam", "tegal", "kediri", "magelang", "pontianak", "makassar",
    "semarang", "surabaya", "denpasar", "mataram", "palembang",
    "pekanbaru", "samarinda", "yogyakarta",
    # buah
    "mangga", "jeruk", "pisang", "durian", "rambutan", "salak", "nanas",
    "semangka", "melon", "pepaya", "jambu", "manggis", "alpukat",
    "belimbing", "nangka", "kelapa", "markisa", "anggur", "lengkeng",
]
VIG_KEYS = ["padi", "sawah", "tani", "bumi", "kopi", "jagung", "kebun", "tebu"]

MORSE = {
    "a": ".-", "b": "-...", "c": "-.-.", "d": "-..", "e": ".", "f": "..-.",
    "g": "--.", "h": "....", "i": "..", "j": ".---", "k": "-.-", "l": ".-..",
    "m": "--", "n": "-.", "o": "---", "p": ".--.", "q": "--.-", "r": ".-.",
    "s": "...", "t": "-", "u": "..-", "v": "...-", "w": ".--", "x": "-..-",
    "y": "-.--", "z": "--..",
}
MORSE_REV = {v: k for k, v in MORSE.items()}


# ---------- primitif ----------
def caesar(text, shift):
    return "".join(chr((ord(c) - 97 + shift) % 26 + 97) for c in text)


def atbash(text):
    return "".join(chr(219 - ord(c)) for c in text)  # a<->z, b<->y, ...


def vigenere(text, key, decrypt=False):
    out = []
    for i, c in enumerate(text):
        k = ord(key[i % len(key)]) - 97
        if decrypt:
            k = -k
        out.append(chr((ord(c) - 97 + k) % 26 + 97))
    return "".join(out)


# ---------- generator soal ----------
# Tiap generator: (rng, pt) -> dict(name, prompt, data, answer, solve)
# 'solve' hanya untuk self-test, TIDAK dikirim ke peserta.

def q_binary(rng, pt):
    return {
        "name": "Binary (ASCII)",
        "prompt": "Decode this 8-bit ASCII binary string.",
        "data": " ".join(format(ord(c), "08b") for c in pt),
        "answer": pt,
        "solve": lambda d: "".join(chr(int(b, 2)) for b in d.split()),
    }


def q_hex(rng, pt):
    return {
        "name": "Hexadecimal (ASCII)",
        "prompt": "Decode this hexadecimal string as ASCII text.",
        "data": pt.encode().hex(),
        "answer": pt,
        "solve": lambda d: bytes.fromhex(d).decode(),
    }


def q_base64(rng, pt):
    return {
        "name": "Base64",
        "prompt": "Decode the Base64-encoded text.",
        "data": base64.b64encode(pt.encode()).decode(),
        "answer": pt,
        "solve": lambda d: base64.b64decode(d).decode(),
    }


def q_url(rng, pt):
    return {
        "name": "URL Encoding",
        "prompt": "Decode this percent-encoded (URL-encoded) text.",
        "data": "".join(f"%{ord(c):02X}" for c in pt),
        "answer": pt,
        "solve": lambda d: unquote(d),
    }


def q_caesar(rng, pt):
    shift = rng.choice([s for s in range(1, 26) if s != 13])
    return {
        "name": "Caesar Cipher",
        "prompt": f"The text was shifted {shift} letters forward during encryption. Decrypt it.",
        "data": caesar(pt, shift),
        "answer": pt,
        "solve": lambda d: caesar(d, -shift),
    }


def q_rot13(rng, pt):
    return {
        "name": "ROT13",
        "prompt": "Decrypt this text using ROT13.",
        "data": caesar(pt, 13),
        "answer": pt,
        "solve": lambda d: caesar(d, 13),
    }


def q_atbash(rng, pt):
    return {
        "name": "Atbash Cipher",
        "prompt": "Decrypt using the reversed alphabet (a<->z, b<->y, etc.).",
        "data": atbash(pt),
        "answer": pt,
        "solve": lambda d: atbash(d),
    }


def q_morse(rng, pt):
    return {
        "name": "Morse Code",
        "prompt": "Decode this Morse code (letters are separated by spaces).",
        "data": " ".join(MORSE[c] for c in pt),
        "answer": pt,
        "solve": lambda d: "".join(MORSE_REV[s] for s in d.split(" ")),
    }


def q_vigenere(rng, pt):
    key = rng.choice(VIG_KEYS)
    return {
        "name": "Vigenere Cipher",
        "prompt": f"Decrypt the ciphertext. Key: {key}. Use a=0, b=1, ..., z=25.",
        "data": vigenere(pt, key),
        "answer": pt,
        "solve": lambda d: vigenere(d, key, decrypt=True),
    }


def q_xor(rng, pt):
    key = rng.randint(1, 255)
    return {
        "name": "Single-byte XOR",
        "prompt": f"Each plaintext byte was XORed with the byte 0x{key:02X}. Ciphertext is in hex.",
        "data": " ".join(f"{b ^ key:02x}" for b in pt.encode()),
        "answer": pt,
        "solve": lambda d: bytes(int(h, 16) ^ key for h in d.split()).decode(),
    }


GENERATORS = [
    q_binary, q_hex, q_base64, q_url, q_caesar,
    q_rot13, q_atbash, q_morse, q_vigenere, q_xor,
]


def generate_quiz(seed=None):
    """10 soal, kata tidak berulang. seed=None -> acak tiap koneksi."""
    if seed is None:
        seed = int.from_bytes(os.urandom(8), "big")
    rng = random.Random(seed)
    words = rng.sample(WORDS, len(GENERATORS))
    return [gen(rng, w) for gen, w in zip(GENERATORS, words)]


# ---------- self-test: python3 ciphers.py ----------
if __name__ == "__main__":
    for w in WORDS:
        assert w.isalpha() and w.islower() and w.isascii(), w
    assert len(set(WORDS)) == len(WORDS)
    for seed in range(1000):
        quiz = generate_quiz(seed)
        assert len(quiz) == 10
        for i, q in enumerate(quiz, 1):
            got = q["solve"](q["data"])
            assert got == q["answer"], (seed, i, q["name"], q["data"], got, q["answer"])
    print("OK: 1000 seed x 10 soal lolos")
    for i, q in enumerate(generate_quiz(1), 1):
        print(f"[{i}] {q['name']}\n    {q['prompt']}\n    {q['data']}\n    -> {q['answer']}")