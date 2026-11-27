import os
import random
import signal
import sys

FLAG = os.environ["FLAG"]
TIME_LIMIT = 60
ROUNDS = 10
LINE = "-" * 60

def banner():
    print(r"""
[Main Scenario has been activated.]

[Attribute 'Reader' has been activated.]
""")

def scenario():
    print(r"""
< MAIN SCENARIO - THE FORGOTTEN LANGUAGE >

CATEGORY : MAIN

DIFFICULTY : C

CLEAR CONDITIONS :
Decipher the fragments of a forgotten language.
Every word conceals a numerical truth.
Every letter represents a different digit.

Uncover the meaning behind all ten fragments
and prove your understanding of this world.

DURATION : 60 SECONDS PER FRAGMENT

REWARD : ■■■■

FAILURE : EXPELLED FROM THE SCENARIO

* IDENTICAL LETTERS REPRESENT IDENTICAL DIGITS.

* DIFFERENT LETTERS REPRESENT DIFFERENT DIGITS.

* NO NUMBER MAY BEGIN WITH ZERO.

Answer format: NUMBER + NUMBER = NUMBER""")

def menu():
    print(f"""
{LINE}

1. Enter the Scenario
2. Leave
""")

def load_puzzles():
    puzzles = []

    with open("puzzles.txt") as file:
        for line in file:
            if line.strip():
                puzzles.append(line.strip())

    return puzzles

def timeout_handler(signum, frame):
    print(f"""{LINE}

[The permitted time has expired.]

You have failed to comprehend the fragment.

[Main Scenario has failed.]

[You have been expelled from the scenario.]

{LINE}""", flush=True)

    sys.exit()

def validate(puzzle, answer):
    words = puzzle.replace("+", " ").replace("=", " ").split()
    numbers = answer.replace("+", " ").replace("=", " ").split()

    if len(numbers) != 3:
        return False

    mapping = {}

    for word, number in zip(words, numbers):
        if not number.isascii() or not number.isdigit():
            return False

        if len(word) != len(number) or number[0] == "0":
            return False

        for letter, digit in zip(word, number):
            if letter in mapping:
                if mapping[letter] != digit:
                    return False
            else:
                if digit in mapping.values():
                    return False

                mapping[letter] = digit

    a, b, c = map(int, numbers)

    return a + b == c

signal.signal(signal.SIGALRM, timeout_handler)

banner()
scenario()

while True:
    menu()

    choice = input("> ").strip()

    if choice == "1":
        puzzles = random.sample(load_puzzles(), ROUNDS)

        print(r"""
[The first page of the forgotten story has opened.]

[Scenario verification has begun.]
""")

        for i, puzzle in enumerate(puzzles, 1):
            print(LINE)
            print(f"\n[Fragment {i:02}/{ROUNDS:02} has been revealed.]\n")

            print(puzzle)

            print(f"\n[You have {TIME_LIMIT} seconds to decipher this fragment.]\n")
            print("Answer:", flush=True)

            signal.alarm(TIME_LIMIT)
            answer = sys.stdin.readline(256)
            signal.alarm(0)

            if not answer.endswith("\n") or not validate(puzzle, answer):
                print(f"""
{LINE}

[Your interpretation was incorrect.]

The truth you have uncovered
does not belong to this story.

[Main Scenario has failed.]

[You have been expelled from the scenario.]""")
                sys.exit()

            print("Correct!")

            print(r"""
[You have successfully deciphered the fragment.]

[Several constellations are impressed by your insight.]
""")

        print(f"""{LINE}

[All fragments have been deciphered.]

You have uncovered the meaning behind
a language that should have been forgotten.

[Main Scenario has been cleared.]

The reward has been recalculated in
recognition of an outstanding achievement.

[Your ■■■■ has been revealed.]

■■■■ : {FLAG}""")
        break

    elif choice == "2":
        print("\n[Your access to the forgotten truth has been revoked.]")
        break

    else:
        print("\n[That choice does not exist.]")