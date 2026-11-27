"""Deterministic private parameters for Admin Oracle."""

from dataclasses import dataclass
import hashlib
import hmac
import random

from Crypto.Util.number import isPrime
from cryptography.hazmat.primitives import padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

P_BITS, B_BITS, BOUND = 256, 128, 1 << 16


@dataclass(frozen=True)
class ChallengeParameters:
    p: int
    g: int
    b: int
    factors: tuple


def prime(rng, low, high, used):
    low, high = max(3, low) | 1, min(high, BOUND - 1) | 1
    if low > high:
        return None
    start = low + 2 * rng.randrange((high - low) // 2 + 1)
    for n in tuple(range(start, high + 1, 2)) + tuple(range(low, start, 2)):
        if n not in used and isPrime(n):
            return n


def smooth_prime(seed):
    state = int.from_bytes(hashlib.sha256(seed + b"\0admin-oracle/p/v1").digest(), "big")
    rng = random.Random(state)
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
        if p.bit_length() == P_BITS and isPrime(p) and all(pow(2, (p - 1) // q, p) != 1 for q in factors):
            return p, tuple(factors)
    raise RuntimeError("unable to generate parameters")


def derive_parameters(seed_text):
    if len(seed_text) < 32:
        raise ValueError("ORACLE_SEED must contain at least 32 characters")
    seed = seed_text.encode()
    p, factors = smooth_prime(seed)
    b = int.from_bytes(hmac.new(seed, b"admin-oracle/b/v1", hashlib.sha256).digest()[:16], "big") | (1 << 127)
    return ChallengeParameters(p, 2, b, factors)


def derive_flag_key(b):
    return hashlib.sha256(str(b).encode()).digest()


def encrypt_flag(flag, b, iv):
    if len(iv) != 16:
        raise ValueError("AES-CBC IV must be 16 bytes")
    padder = padding.PKCS7(128).padder()
    encryptor = Cipher(algorithms.AES(derive_flag_key(b)), modes.CBC(iv)).encryptor()
    return iv + encryptor.update(padder.update(flag) + padder.finalize()) + encryptor.finalize()
