from pwn import *

libc = ELF('/lib/x86_64-linux-gnu/libc.so.6', checksec=False)

print(f"puts offset : {libc.sym['puts']:#x}")
print(f"system      : {libc.sym['system']:#x}")
print(f"/bin/sh     : {next(libc.search(b'/bin/sh\x00')):#x}")