#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p player
gcc -std=c11 -O0 -Wall -Wextra -Werror -o player/blunder src/blunder.c
