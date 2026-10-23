#!/usr/bin/env python3
from secrets import randbits
import os

TOTAL_BITS = 256

ROOMS = [
    {
        "P": 262116015452761424553419813723623380263,
        "Q": 209356444306986366176349501002545966547,
        "layout": [("H", 96), ("L", 64), ("H", 96)],
    },
    {
        "P": 190823204782000131053612392778056531307,
        "Q": 198668991922071098107668115089175982749,
        "layout": [("H", 64), ("L", 32), ("H", 64), ("L", 32), ("H", 64)],
    },
    {
        "P": 174753442754171867702443499923833939053,
        "Q": 296604133239625024437982828374375149171,
        "layout": [("H", 48), ("L", 24), ("H", 48), ("L", 16),
                   ("H", 48), ("L", 24), ("H", 48)],
    },
]
NUM_ROOMS = len(ROOMS)

FLAG = os.getenv("FLAG", "agrihack{Y3y_b1s4_k4bur_d4r1_fm1p4_k4p4n_y4_ssm1_puny4_g3dung_s3nd1r1_m4l3s_h4ru5_k3_f4p3t_btw_1n1_fl4gny4}")


def labels(layout):
    """[('H',96),('L',64),...] -> [('H1','H',96),('L1','L',64),...]"""
    cnt = {"H": 0, "L": 0}
    out = []
    for kind, bits in layout:
        cnt[kind] += 1
        out.append((f"{kind}{cnt[kind]}", kind, bits))
    return out


def make_room(cfg):
    assert sum(b for _, b in cfg["layout"]) == TOTAL_BITS
    secret = randbits(TOTAL_BITS)
    leaks, hidden = [], []
    shift = TOTAL_BITS
    for name, kind, bits in labels(cfg["layout"]):
        shift -= bits
        val = (secret >> shift) & ((1 << bits) - 1)
        (hidden if kind == "H" else leaks).append((name, bits, val))
    return leaks, secret % cfg["P"], secret % cfg["Q"], hidden


def render_room(room_no, cfg, leaks, rp, rq):
    lay = " | ".join(f"{n} {b}b" for n, _, b in labels(cfg["layout"]))
    lines = [
        f"\n┌─ RUANGAN {room_no}/{NUM_ROOMS} ─────────────────────────",
        f"│ Layout kode ({TOTAL_BITS} bit): [{lay}]",
    ]
    for name, bits, val in leaks:
        lines.append(f"│ {name} (terlihat): 0x{val:0{bits // 4}x}")
    lines += [
        f"│ Petunjuk Sistem A: x ≡ {rp} (mod {cfg['P']})",
        f"│ Petunjuk Sistem B: x ≡ {rq} (mod {cfg['Q']})",
        "└────────────────────────────────────────────────────",
    ]
    return "\n".join(lines)


def banner():
    print(r"""
╔══════════════════════════════════════════════════════╗
║                    LOST IN FMIPA                     ║
║             Temukan Peta. Temukan Jalan Keluar.      ║
╚══════════════════════════════════════════════════════╝
""")
    print("Kamu terjebak di Gedung FMIPA IPB.")
    print("Peta evakuasi gedung telah terpecah menjadi tiga bagian.")
    print("Setiap bagian peta terkunci di ruangan yang berbeda.")
    print("Makin dalam ruangannya, makin banyak potongan kode yang disembunyikan,")
    print("dan sistem keamanan di tiap ruangan pun berbeda.")
    print()
    print("Rekonstruksi bagian H (tersembunyi) dari tiap kode untuk")
    print("mendapatkan setiap potongan peta dan menemukan jalan keluar.\n")


def ask(room_no, cfg, leaks, rp, rq, hidden):
    print(render_room(room_no, cfg, leaks, rp, rq))
    names = " ".join(n for n, _, _ in hidden)
    widths = " ".join(str(b // 4) for _, b, _ in hidden)
    line = input(
        f"Masukkan {names} (hex {widths} digit, pisah spasi): "
    ).strip().lower().split()

    if len(line) != len(hidden):
        return False
    try:
        for tok, (_, bits, val) in zip(line, hidden):
            tok = tok.removeprefix("0x")
            if len(tok) != bits // 4 or int(tok, 16) != val:
                return False
    except ValueError:
        return False
    return True


def main():
    banner()
    for room_no, cfg in enumerate(ROOMS, 1):
        leaks, rp, rq, hidden = make_room(cfg)
        if not ask(room_no, cfg, leaks, rp, rq, hidden):
            print("\nAkses ditolak.  Ruangan terkunci.")
            print("Kamu harus mencoba kembali dari awal.")
            return
        print("Akses berhasil! Kamu mendapatkan satu potongan peta.")
        print("Lanjutkan ke ruangan berikutnya untuk mencari potongan lain.")

    print("\nKamu berhasil mengumpulkan seluruh potongan peta! Yayyyy")
    print("Kamu akhirnya bisa kabur dari Gedung FMIPA IPB.")
    print(f"Flag: {FLAG}")


if __name__ == "__main__":
    main()