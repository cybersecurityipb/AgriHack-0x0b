#!/usr/bin/env python3
"""
R_A = A^b mod p and p | R_A^2 - R_(A^2).
p is 256-bit, b is 128-bit, and p - 1 is square-free below 2^16.
GCD recovers p; Pohlig-Hellman and CRT recover b.
"""

import hashlib
from math import gcd
import os
import sys

import requests
from cryptography.hazmat.primitives import padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

URL = "http://127.0.0.1:8080/"
BASES = (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71)


def get(path, **kwargs):
    response = requests.get(URL + path, timeout=10, **kwargs)
    response.raise_for_status()
    return response


def oracle(a):
    return int(get("/api/status", params={"A": a}, headers={"X-Original-URL": "/admin/oracle"}).text)


def primes():
    sieve = bytearray(b"\1") * (1 << 16)
    sieve[:2] = b"\0\0"
    for n in range(2, 256):
        if sieve[n]:
            sieve[n * n::n] = b"\0" * len(sieve[n * n::n])
    return [n for n in range(1 << 16) if sieve[n]]


def recover_p(bits):
    p = 0
    for a in BASES:
        p = gcd(p, abs(oracle(a) ** 2 - oracle(a * a)))
        if p.bit_length() == bits:
            return p
    raise RuntimeError("could not isolate p")


def factor(p):
    factors, n = [], p - 1
    for q in primes():
        while n % q == 0:
            factors.append(q)
            n //= q
    if n != 1 or len(factors) != len(set(factors)):
        raise RuntimeError("unexpected p - 1")
    return factors


def log_q(g, h, p, q):
    x = 1
    for b in range(q):
        if x == h:
            return b
        x = x * g % p
    raise RuntimeError("discrete log failed")


def recover_b(p, g, factors):
    b, modulus = 0, 1
    for q in factors:
        u = pow(g, (p - 1) // q, p)
        r = log_q(u, oracle(u), p, q)
        b += modulus * ((r - b) * pow(modulus, -1, q) % q)
        modulus *= q
    return b % modulus


def decrypt(blob, b):
    iv, ciphertext = blob[:16], blob[16:]
    decryptor = Cipher(algorithms.AES(hashlib.sha256(str(b).encode()).digest()), modes.CBC(iv)).decryptor()
    unpadder = padding.PKCS7(128).unpadder()
    return (unpadder.update(decryptor.update(ciphertext) + decryptor.finalize()) + unpadder.finalize()).decode()


if __name__ == "__main__":
    if len(sys.argv) > 2:
        raise SystemExit(f"usage: {sys.argv[0]} [challenge-url]")
    if len(sys.argv) == 2:
        URL = sys.argv[1].rstrip("/")
    params = get("/params").json()
    p = recover_p(params["p_bits"])
    b = recover_b(p, params["g"], factor(p))
    print(decrypt(bytes.fromhex(get("/flag").text.strip()), b))
