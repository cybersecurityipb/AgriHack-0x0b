#!/usr/bin/env python3
import argparse
import hmac
from pathlib import Path
import secrets
import socketserver

FLAG = (Path(__file__).resolve().parent / "flag.txt").read_text().strip()


def expected_response(nonce):
    result = bytearray(8)
    previous = 0xA7
    for i in range(8):
        value = (nonce[(3 * i + 1) % 4] + 0x3D + 17 * i) & 255
        value ^= (0xB6 - 9 * i) & 255
        shift = i % 7 + 1
        value = ((value << shift) | (value >> (8 - shift))) & 255
        value ^= previous
        result[(5 * i + 3) % 8] = value
        previous = (value + nonce[i % 4]) & 255
    return bytes(result)


class Handler(socketserver.StreamRequestHandler):
    def send(self, text):
        self.wfile.write(text.encode("utf-8"))
        self.wfile.flush()

    def handle(self):
        self.request.settimeout(120)
        try:
            self.send("[?] Kamu siapa?\n"
                      "btw samlah satu ngulang hehe\n")
            seen = set()
            for round_number in range(1, 4):
                nonce = secrets.token_bytes(4)
                while nonce in seen:
                    nonce = secrets.token_bytes(4)
                seen.add(nonce)
                self.send(f"\n[*] Round {round_number}/3\n"
                          f"[*] Nonce: {nonce.hex().upper()}\n"
                          "What > ")
                line = self.rfile.readline(128)
                if not line or not line.endswith(b"\n"):
                    self.send("\npanjang kali wak.\n")
                    return
                text = line.strip()
                if len(text) != 16 or any(c not in b"0123456789abcdefABCDEF" for c in text):
                    self.send("hayo di anu2in dulu\n")
                    return
                response = bytes.fromhex(text.decode("ascii"))
                if not hmac.compare_digest(response, expected_response(nonce)):
                    self.send("who are you??!?!??!?\n")
                    return
                self.send("[+] Hebattttttt\n")
            self.send(f"\n[+] Imni hamdiahnyaaaaa\n{FLAG}\n")
        except TimeoutError:
            self.send("\nLamaaaaaaaaaaa.\n")
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    parser = argparse.ArgumentParser(description="Server kamu siapa?")
    parser.add_argument("--host", default="0.0.0.0", help="Alamat bind server")
    parser.add_argument("--port", type=int, default=31337, help="Port TCP")
    args = parser.parse_args()
    with Server((args.host, args.port), Handler) as server:
        print(f"Gerbang identitas aktif di {args.host}:{args.port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nGerbang ditutup.", flush=True)


if __name__ == "__main__":
    main()
