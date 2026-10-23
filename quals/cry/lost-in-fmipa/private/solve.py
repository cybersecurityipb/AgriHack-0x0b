#!/usr/bin/env python3
"""
Solver LOST IN FMIPA (versi per-ruangan berbeda).

Secret = gabungan segmen H (hilang) dan L (terlihat). Untuk tiap ruangan:
  CRT(a mod P, b mod Q) -> secret ≡ r (mod N), N = P*Q
  Σ x_i * c_i ≡ t (mod N),  c_i = 2^(shift_i) mod N,  x_i < 2^(w_i)
  t = r - Σ(leak * 2^shift)
Persamaan linear dengan k variabel kecil -> lattice (k+2)-dim (embedding Kannan),
direduksi dengan LLL (pure Python, Fraction), lalu dibaca vektor pendeknya.

Pemakaian paling mudah (manual):
  1. Jalankan main.py, salin kotak "┌─ RUANGAN ..." yang muncul
  2. Tempel ke ROOMS_TEXT di bawah (boleh satu atau beberapa ruangan sekaligus)
  3. python3 solver.py   -> jawaban dicetak, tinggal tempel ke prompt main.py

Mode lain:
  python3 solver.py local ../public/main.py
  python3 solver.py remote HOST PORT
  python3 solver.py file ../player/instance.txt   (cetak jawaban tiap ruangan)
"""
import re
import socket
import subprocess
import sys
from fractions import Fraction

# ======================================================================
#  TEMPEL DI SINI: kotak ruangan yang muncul saat menjalankan main.py.
#  Cukup ganti isi di antara tanda kutip tiga. Boleh paste 1 ruangan
#  atau beberapa ruangan sekaligus (baris "Masukkan ..." ikut pun tidak masalah).
# ======================================================================
ROOMS_TEXT = """
┌─ RUANGAN 2/3 ─────────────────────────
│ Layout kode (256 bit): [H1 64b | L1 32b | H2 64b | L2 32b | H3 64b]
│ L1 (terlihat): 0x5eb871cc
│ L2 (terlihat): 0xf18cd4b6
│ Petunjuk Sistem A: x ≡ 34465030005630551730153850684966455422 (mod 190823204782000131053612392778056531307)
│ Petunjuk Sistem B: x ≡ 39562998759282908987637590811422853060 (mod 198668991922071098107668115089175982749)
└────────────────────────────────────────────────────


┌─ RUANGAN 3/3 ─────────────────────────
│ Layout kode (256 bit): [H1 48b | L1 24b | H2 48b | L2 16b | H3 48b | L3 24b | H4 48b]
│ L1 (terlihat): 0x556dbb
│ L2 (terlihat): 0x1a71
│ L3 (terlihat): 0x78d90e
│ Petunjuk Sistem A: x ≡ 12698065329897891566693471840666093548 (mod 174753442754171867702443499923833939053)
│ Petunjuk Sistem B: x ≡ 12532293330253133934734592200955383688 (mod 296604133239625024437982828374375149171)
└────────────────────────────────────────────────────
Masukkan H1 H2 H3 H4 (hex 12 12 12 12 digit, pisah spasi): 
"""
# ======================================================================


# ---------------------------------------------------------------- LLL
def _dot(u, v):
    return sum(a * b for a, b in zip(u, v))


def lll(B, delta=Fraction(99, 100)):
    n = len(B)
    B = [list(r) for r in B]
    Bs = [None] * n
    mu = [[Fraction(0)] * n for _ in range(n)]
    nrm = [Fraction(0)] * n

    def gso_from(start):
        for i in range(start, n):
            v = [Fraction(x) for x in B[i]]
            for j in range(i):
                mu[i][j] = _dot(B[i], Bs[j]) / nrm[j]
                v = [a - mu[i][j] * b for a, b in zip(v, Bs[j])]
            Bs[i] = v
            nrm[i] = _dot(v, v)

    gso_from(0)
    k = 1
    while k < n:
        for j in range(k - 1, -1, -1):
            q = round(mu[k][j])
            if q:
                B[k] = [a - q * b for a, b in zip(B[k], B[j])]
                for l in range(j):
                    mu[k][l] -= q * mu[j][l]
                mu[k][j] -= q
        if nrm[k] >= (delta - mu[k][k - 1] ** 2) * nrm[k - 1]:
            k += 1
        else:
            B[k], B[k - 1] = B[k - 1], B[k]
            gso_from(k - 1)
            k = max(k - 1, 1)
    return B


# ---------------------------------------------------------------- inti solver
def solve_room(layout, leaks, a, P, b, Q):
    """
    layout : [(nama, jenis, bits), ...] urut dari bit tertinggi
    leaks  : {nama: nilai}
    return : [nilai H1, H2, ...] sesuai urutan layout
    """
    N = P * Q
    total = sum(bits for _, _, bits in layout)
    r = (a * Q * pow(Q, -1, P) + b * P * pow(P, -1, Q)) % N

    known = 0
    hid = []                     # (nama, bits, shift)
    shift = total
    for name, kind, bits in layout:
        shift -= bits
        if kind == "L":
            known += leaks[name] << shift
        else:
            hid.append((name, bits, shift))
    k = len(hid)
    t = (r - known) % N

    # pusatkan variabel: x_i = 2^(w_i-1) + y_i, |y_i| < 2^(w_i-1)
    cs = [pow(2, s, N) for _, _, s in hid]
    t2 = (t - sum((1 << (w - 1)) * c for (_, w, _), c in zip(hid, cs))) % N

    wmax = max(w for _, w, _ in hid)
    Bw = [1 << (wmax - w) for _, w, _ in hid]     # penyeimbang bobot
    E = 1 << (wmax - 1)
    S = 1 << (wmax + 16)

    rows = []
    for i in range(k):
        row = [0] * (k + 2)
        row[i] = Bw[i]
        row[k] = cs[i] * S
        rows.append(row)
    rows.append([0] * k + [N * S, 0])
    rows.append([0] * k + [-t2 * S, E])

    red = lll(rows)
    for v in red:
        for sgn in (1, -1):
            w = [sgn * x for x in v]
            if w[k] != 0 or w[k + 1] != E:
                continue
            xs = []
            ok = True
            for i, (_, bits, _) in enumerate(hid):
                if w[i] % Bw[i]:
                    ok = False
                    break
                x = w[i] // Bw[i] + (1 << (bits - 1))
                if not 0 <= x < (1 << bits):
                    ok = False
                    break
                xs.append(x)
            if not ok:
                continue
            secret = known
            for x, (_, _, s) in zip(xs, hid):
                secret |= x << s
            if secret % P == a and secret % Q == b:
                return xs
    raise RuntimeError("gagal menemukan solusi")


# ---------------------------------------------------------------- parsing
def parse_room(text):
    lay = re.search(r"Layout kode \((\d+) bit\): \[(.*?)\]", text)
    layout = []
    for seg in lay.group(2).split(" | "):
        name, bits = re.match(r"(\w+) (\d+)b", seg).groups()
        layout.append((name, name[0], int(bits)))
    leaks = {n: int(v, 16) for n, v in re.findall(r"(L\d+) \(terlihat\): 0x([0-9a-f]+)", text)}
    a, P = map(int, re.search(r"Sistem A: x ≡ (\d+) \(mod (\d+)\)", text).groups())
    b, Q = map(int, re.search(r"Sistem B: x ≡ (\d+) \(mod (\d+)\)", text).groups())
    return layout, leaks, a, P, b, Q


def answer_line(layout, xs):
    hid = [bits for _, kind, bits in layout if kind == "H"]
    return " ".join(f"{x:0{b // 4}x}" for x, b in zip(xs, hid))


# ---------------------------------------------------------------- I/O
class IO:
    def __init__(self, mode, *args):
        if mode == "local":
            self.p = subprocess.Popen(
                [sys.executable, args[0]], stdin=subprocess.PIPE,
                stdout=subprocess.PIPE, text=True, bufsize=0)
            self.r, self.w = self.p.stdout, self.p.stdin
        else:
            s = socket.create_connection((args[0], int(args[1])))
            self.r = s.makefile("r")
            self.w = s.makefile("w", buffering=1)

    def read_until(self, token):
        buf = ""
        while token not in buf:
            ch = self.r.read(1)
            if not ch:
                break
            buf += ch
        return buf

    def send(self, s):
        self.w.write(s + "\n")
        self.w.flush()


def solve_text(t):
    chunks = re.split(r"(?=┌─ RUANGAN)", t)
    chunks = [c for c in chunks if "Layout kode" in c]
    if not chunks:
        sys.exit("Tidak ada data ruangan yang bisa dibaca. Tempel kotak dari main.py ke ROOMS_TEXT.")
    for i, ch in enumerate(chunks, 1):
        layout, leaks, a, P, b, Q = parse_room(ch)
        names = " ".join(n for n, k, _ in layout if k == "H")
        ans = answer_line(layout, solve_room(layout, leaks, a, P, b, Q))
        print(f"Ruangan {i}  ({names}):\n{ans}\n")


def solve_file(path):
    solve_text(open(path, encoding="utf-8").read())


def main():
    if len(sys.argv) == 1:
        return solve_text(ROOMS_TEXT)
    if sys.argv[1] == "file":
        return solve_file(sys.argv[2])
    io = IO(*sys.argv[1:])
    n = 0
    while True:
        data = io.read_until("pisah spasi): ")
        if "pisah spasi): " not in data:
            print(data)
            break
        n += 1
        layout, leaks, a, P, b, Q = parse_room(data)
        ans = answer_line(layout, solve_room(layout, leaks, a, P, b, Q))
        print(f"[+] ruangan {n}: {ans}")
        io.send(ans)
        if n == 3:
            print(io.read_until("Flag: ") + io.r.readline())
            break


if __name__ == "__main__":
    main()