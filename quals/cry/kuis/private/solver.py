#!/usr/bin/env python3
"""Solver Crypto Quiz. Pemakaian: python3 solve.py [host] [port]"""
import base64
import re
import socket
import sys
from urllib.parse import unquote

HOST = sys.argv[1] if len(sys.argv) > 1 else "localhost"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 33001

LETTERS = "abcdefghijklmnopqrstuvwxyz"
CODES = (".- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- "
         ".-. ... - ..- ...- .-- -..- -.-- --..").split()
MORSE_REV = dict(zip(CODES, LETTERS))


def caesar(t, s):
    return "".join(chr((ord(c) - 97 + s) % 26 + 97) for c in t)


def vigenere_dec(t, key):
    return "".join(
        chr((ord(c) - 97 - (ord(key[i % len(key)]) - 97)) % 26 + 97)
        for i, c in enumerate(t)
    )


def solve(name, prompt, data):
    if name.startswith("Binary"):
        return "".join(chr(int(b, 2)) for b in data.split())
    if name.startswith("Hexadecimal"):
        return bytes.fromhex(data).decode()
    if name == "Base64":
        return base64.b64decode(data).decode()
    if name == "URL Encoding":
        return unquote(data)
    if name == "Caesar Cipher":
        shift = int(re.search(r"shifted (\d+)", prompt).group(1))
        return caesar(data, -shift)
    if name == "ROT13":
        return caesar(data, 13)
    if name == "Atbash Cipher":
        return "".join(chr(219 - ord(c)) for c in data)
    if name == "Morse Code":
        return "".join(MORSE_REV[s] for s in data.split(" "))
    if name == "Vigenere Cipher":
        key = re.search(r"Key: (\w+)", prompt).group(1)
        return vigenere_dec(data, key)
    if name == "Single-byte XOR":
        key = int(re.search(r"0x([0-9A-Fa-f]{2})", prompt).group(1), 16)
        return bytes(int(h, 16) ^ key for h in data.split()).decode()
    raise ValueError(f"jenis soal tidak dikenal: {name}")


def recv_until(s, marker=b"Answer> "):
    buf = b""
    while marker not in buf:
        chunk = s.recv(4096)
        if not chunk:
            break
        buf += chunk
    return buf.decode(errors="ignore")


def main():
    s = socket.create_connection((HOST, PORT), timeout=15)
    while True:
        buf = recv_until(s)
        m = re.search(r"\[Question \d+(?:/\d+)?\] (.+)\nTask\s*: (.+)\nData\s*: (.+)", buf)
        if not m:
            print(buf)           # tidak ada soal lagi: cetak sisa output (berisi flag)
            break
        name, prompt, data = (g.strip() for g in m.groups())
        ans = solve(name, prompt, data)
        print(f"[{name}] {data}  ->  {ans}")
        s.sendall(ans.encode() + b"\n")


if __name__ == "__main__":
    main()
