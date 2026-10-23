#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p player
gcc -std=c11 -O1 -fno-inline -Wall -Wextra -Werror \
    -o player/duar src/identity_checker.c
strip --strip-all player/duar
