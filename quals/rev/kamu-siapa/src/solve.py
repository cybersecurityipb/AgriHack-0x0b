#!/usr/bin/env python3
"""Solver admin mandiri, tanpa membaca server.py atau flag.txt."""
import argparse
import re
import socket
import sys


def calculate_response(nonce):
    if len(nonce) != 4:
        raise ValueError("Nonce harus terdiri dari 4 byte.")
    response = bytearray(8)
    previous = 0xA7
    for i in range(8):
        # Semua operasi byte pada verifier memakai modulo 256.
        value = (nonce[(3 * i + 1) % 4] + 0x3D + 17 * i) & 0xFF
        value ^= (0xB6 - 9 * i) & 0xFF
        shift = i % 7 + 1
        value = ((value << shift) | (value >> (8 - shift))) & 0xFF
        value ^= previous
        response[(5 * i + 3) % 8] = value
        previous = (value + nonce[i % 4]) & 0xFF
    return response.hex().upper()


def show(data):
    sys.stdout.buffer.write(data)
    sys.stdout.buffer.flush()


def receive_nonce(connection):
    data = bytearray()
    # Cari nonce langsung; teks prompt seperti "What > " bebas dikustom.
    while True:
        chunk = connection.recv(4096)
        if not chunk:
            raise ConnectionError("Server menutup koneksi sebelum mengirim nonce.")
        show(chunk)
        data.extend(chunk)
        match = re.search(rb"\bNonce:\s*([0-9A-Fa-f]{8})\b", data)
        if match is not None:
            return bytes.fromhex(match.group(1).decode("ascii")), bytes(data)
        if len(data) > 65536:
            raise ValueError("Nonce tidak ditemukan; pastikan host dan port benar.")


def solve_remote(host, port):
    accepted = bytearray()
    with socket.create_connection((host, port), timeout=10) as connection:
        for _ in range(3):
            nonce, prompt = receive_nonce(connection)
            accepted.extend(prompt)
            response = calculate_response(nonce)
            connection.sendall(response.encode("ascii") + b"\n")
            print(response, flush=True)
        # Setelah bukti ketiga, server mengirim hasil dan flag lalu menutup sesi.
        while True:
            chunk = connection.recv(4096)
            if not chunk:
                break
            show(chunk)
            accepted.extend(chunk)
    if accepted.count(b"[+] Hebattttttt") != 3:
        raise ValueError("Server belum menerima tiga bukti yang benar.")


def main():
    parser = argparse.ArgumentParser(description="Solver admin soal kamu siapa?")
    parser.add_argument("host", nargs="?", help="Alamat server challenge")
    parser.add_argument("port", nargs="?", type=int, default=31337, help="Port TCP (default: 31337)")
    parser.add_argument("--nonce", help="Hitung satu respons tanpa menghubungi server")
    args = parser.parse_args()
    if args.nonce is not None:
        if args.host is not None:
            parser.error("Pilih --nonce atau koneksi HOST PORT.")
        if re.fullmatch(r"[0-9A-Fa-f]{8}", args.nonce) is None:
            parser.error("Nonce harus tepat 8 digit heksadesimal.")
        print(calculate_response(bytes.fromhex(args.nonce)))
        return 0
    if not args.host:
        parser.error("Isi HOST untuk solve remote, atau gunakan --nonce NONCE.")
    if not 1 <= args.port <= 65535:
        parser.error("Port harus antara 1 dan 65535.")
    try:
        solve_remote(args.host, args.port)
    except (OSError, ValueError) as error:
        print(f"\n[-] Solver gagal: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
