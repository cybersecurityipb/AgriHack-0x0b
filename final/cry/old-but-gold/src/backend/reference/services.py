import hashlib
import hmac
import random

# GET /flag returns encrypt_flag(flag, b, iv).hex() + "\n".
from Crypto.Util.number import isPrime
from cryptography.hazmat.primitives import padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

SEED = "REDACTED"
BOUND = 1 << 16


def prime(rng, low, high, used):
    low, high = max(3, low) | 1, min(high, BOUND - 1) | 1
    if low > high:
        return None
    start = low + 2 * rng.randrange((high - low) // 2 + 1)
    for n in tuple(range(start, high + 1, 2)) + tuple(range(low, start, 2)):
        if n not in used and isPrime(n):
            return n


def generate(seed):
    rng = random.Random(int.from_bytes(hashlib.sha256(seed.encode() + b"\0admin-oracle/p/v1").digest(), "big"))
    for _ in range(20_000):
        factors, used, n = [2], {2}, 2
        for _ in range(16):
            q = prime(rng, 1 << 14, (1 << 15) - 1, used)
            factors.append(q)
            used.add(q)
            n *= q
        q = prime(rng, ((1 << 239) + n - 1) // n, ((1 << 240) - 1) // n, used)
        if q is None:
            continue
        factors.append(q)
        used.add(q)
        n *= q
        q = prime(rng, ((1 << 255) + n - 1) // n, ((1 << 256) - 2) // n, used)
        if q is None:
            continue
        factors.append(q)
        p = n * q + 1
        if p.bit_length() == 256 and isPrime(p) and all(pow(2, (p - 1) // q, p) != 1 for q in factors):
            b = int.from_bytes(hmac.new(seed.encode(), b"admin-oracle/b/v1", hashlib.sha256).digest()[:16], "big") | (1 << 127)
            return p, 2, b
    raise RuntimeError("parameter generation failed")


P, G, B = generate(SEED)


def oracle(request):
    a = int(request.args["A"])
    if not 2 <= a < P:
        return "bad A", 400
    return str(pow(a, B, P))


def encrypt_flag(flag, b, iv):
    padder = padding.PKCS7(128).padder()
    encryptor = Cipher(algorithms.AES(hashlib.sha256(str(b).encode()).digest()), modes.CBC(iv)).encryptor()
    return iv + encryptor.update(padder.update(flag) + padder.finalize()) + encryptor.finalize()
