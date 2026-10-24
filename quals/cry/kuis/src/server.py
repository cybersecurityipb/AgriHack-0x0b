import os
import signal
import sys

from ciphers import generate_quiz

FLAG = os.environ["FLAG"]   # wajib diisi; container gagal start kalau env hilang
MAX_ATTEMPTS = 3            # percobaan per soal
TOTAL_TIMEOUT = 600         # detik, batas total per koneksi

sys.stdin.reconfigure(errors="ignore")


def out(s=""):
    sys.stdout.write(s + "\n")
    sys.stdout.flush()


def ask(prompt):
    sys.stdout.write(prompt)
    sys.stdout.flush()
    line = sys.stdin.readline()
    if not line:
        sys.exit(0)
    return line.strip()[:200]


def on_timeout(signum, frame):
    out("\n[!] Time is up. Connection closed.")
    sys.exit(0)


def main():
    signal.signal(signal.SIGALRM, on_timeout)
    signal.alarm(TOTAL_TIMEOUT)

    out("=" * 50)
    out("  AgriHack Quiz!")
    out("  Answer all questions correctly to get the flag.")
    out("  Answers are lowercase plaintext (case-insensitive, no spaces).")
    out("-" * 50)
    out("  You really don't need AI to do this.")
    out("=" * 50)

    quiz = generate_quiz()

    for i, q in enumerate(quiz, 1):
        out(f"\n[Question {i}] {q['name']}")
        out(f"Task  : {q['prompt']}")
        out(f"Data  : {q['data']}")

        for attempt in range(1, MAX_ATTEMPTS + 1):
            ans = ask("Answer> ").lower()
            if ans == q["answer"]:
                out("[+] Correct!")
                break
            left = MAX_ATTEMPTS - attempt
            if left == 0:
                out("[-] No attempts left. Connection closed, reconnect to restart.")
                return
            out(f"[-] Wrong. Attempts left: {left}")

    out("\nCongratulations all questions solved!")
    out(f"Flag: {FLAG}")


if __name__ == "__main__":
    try:
        main()
    except (BrokenPipeError, KeyboardInterrupt):
        pass