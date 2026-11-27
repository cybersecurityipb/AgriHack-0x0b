import os
import random
import signal
import sys
import time

# Flag palsu (umpan). Flag asli ada di tahap berikutnya.
FAKE_FLAG = "agrihack{}"

TOTAL_TIMEOUT = 300  # detik, batas total per koneksi
KEYS = [3, 13, 23]
PLAINTEXTS = ["alprogokil", "alinkomerz", "gemastik2027"]

# ANSI warna (nc di terminal biasanya mendukung)
RED = "\033[91m"
YEL = "\033[93m"
GRN = "\033[92m"
BOLD = "\033[1m"
RST = "\033[0m"

rng = random.SystemRandom()
sys.stdin.reconfigure(errors="ignore")


def out(s="", delay=0.0):
    sys.stdout.write(s + "\n")
    sys.stdout.flush()
    if delay:
        time.sleep(delay)


def ask(prompt):
    sys.stdout.write(prompt)
    sys.stdout.flush()
    line = sys.stdin.readline()
    if not line:
        sys.exit(0)
    return line.strip()[:200]


def on_timeout(signum, frame):
    out("\n[!] Waktu habis. Koneksi ditutup.")
    sys.exit(0)


def caesar(text, shift):
    """Geser huruf a-z saja; angka dan simbol tidak berubah."""
    res = []
    for c in text:
        if "a" <= c <= "z":
            res.append(chr((ord(c) - 97 + shift) % 26 + 97))
        else:
            res.append(c)
    return "".join(res)


def intro():
    out("aduhh... mau uas pak EPG malah ngasih kuis mulu shibal", 1.0)
    out("eh tapi kok soalnya aneh gini sih", 1.0)
    out("hmm kerjain ga ya?\n", 0.5)
    out("1. kerjain ah")
    out("2. mager")

    while True:
        choice = ask("> ")
        if choice in ("1", "2"):
            return choice
        out("Pilih 1 atau 2.")


def mager_ending():
    out("\nkamu menutup laptop dan tidur...", 1.2)
    out(f"\n{RED}{BOLD}NILAI AKHIR ANDA E!{RST}")


def quiz():
    out("\n===welcome to kuis 2 cryptography===", 0.8)
    out("kerjakan 3 kuis ini untuk dapat nilai A")
    out("(Cuma ada 1x kesempatan per soal. Hati-hati.)\n", 0.5)

    for i, pt in enumerate(PLAINTEXTS, 1):
        key = rng.choice(KEYS)  
        ct = caesar(pt, key)
        out(f"[{i}] Ciphertext: {ct}")
        out("key: " + "; key: ".join(str(k) for k in KEYS))
        ans = ask("Jawaban> ").lower()
        if ans != pt:
            out(f"\n{RED}[-] Salah.{RST}")
            out(f"{RED}{BOLD}NILAI AKHIR ANDA E!{RST}")
            out("(reconnect kalau mau mengulang)")
            return False
        out(f"{GRN}[+] Benar!{RST}\n")
    return True


def finale():
    out(f"{GRN}{BOLD}Wow selamat anda berhasil!{RST}", 1.0)
    out(f"flag: {FAKE_FLAG}", 2.0)

    out("")
    out(f"{RED}{BOLD}" + "!" * 50 + RST, 0.4)
    out(f"{RED}{BOLD}              A L E R T ! ! !{RST}", 0.4)
    out(f"{RED}{BOLD}" + "!" * 50 + RST, 1.0)
    out(f"{YEL}[sys] mendeteksi akses tidak sah pada sesi ini...{RST}", 1.0)
    out(f"{YEL}[sys] flag sedang dibaca oleh proses asing...{RST}", 1.0)
    out(f"{YEL}[sys] flag berhasil diekstrak ke luar server...{RST}", 1.2)
    out(f"{RED}[sys] FLAG HILANG.{RST}", 1.2)
    out("")
    out(f"{RED}{BOLD}flag telah dicuri!{RST}", 0.8)
    out(f"{RED}terindikasi oleh stalker {BOLD}@elgoryyy{RST}{RED} yang meninggalkan jejak di sini.{RST}", 1.0)
    out("")
    out("Kejar flag sampai kembali ke tangan kalian!")

def main():
    signal.signal(signal.SIGALRM, on_timeout)
    signal.alarm(TOTAL_TIMEOUT)

    if intro() == "2":
        mager_ending()
        return
    if quiz():
        finale()


if __name__ == "__main__":
    try:
        main()
    except (BrokenPipeError, KeyboardInterrupt):
        pass