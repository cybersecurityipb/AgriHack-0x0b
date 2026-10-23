#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p player
python3 src/generate.py
gcc -std=c11 -O0 -fno-inline -fno-pie -no-pie -Wall -Wextra -Werror \
    -o player/gabisa src/gate.c
strip --strip-all player/gabisa
