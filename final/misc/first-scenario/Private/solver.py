from pwn import remote
from alphametic_solver import AlphameticSolver

io = remote("localhost", 5000)

io.recvuntil(b"> ")
io.sendline(b"1")

for i in range(10):
    while True:
        line = io.recvline().decode().strip()

        if "+" in line and "=" in line:
            break

    print(f"\n[Fragment {i+1:02}/10]")
    print(line)

    x, y, z = line.replace("+", " ").replace("=", " ").split()

    solver = AlphameticSolver(addends=[x, y], result=z, base=10)
    solution = solver.solve_one()

    if solution is None:
        print("No solution found")
        io.close()
        exit()

    a = solution.word_value(x)
    b = solution.word_value(y)
    c = solution.word_value(z)

    answer = f"{a} + {b} = {c}"

    io.recvuntil(b"Answer:\n")
    io.sendline(answer.encode())

    print(answer)

    response = io.recvline().decode().strip()
    print(response)

    if response != "Correct!":
        break

print(io.recvall().decode())
io.close()