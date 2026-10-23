#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ -z "${MINGW_CC:-}" ]; then
    if command -v x86_64-w64-mingw32-gcc >/dev/null 2>&1; then
        MINGW_CC=x86_64-w64-mingw32-gcc
    elif command -v x86_64-w64-mingw32-gcc-posix >/dev/null 2>&1; then
        MINGW_CC=x86_64-w64-mingw32-gcc-posix
    else
        MINGW_CC="${XDG_DATA_HOME:-$HOME/.local/share}/mingw-w64/usr/bin/x86_64-w64-mingw32-gcc-posix"
    fi
fi
if ! command -v "$MINGW_CC" >/dev/null 2>&1; then
    echo "Compiler MinGW-w64 belum tersedia." >&2
    echo "Pasang dengan: sudo apt install gcc-mingw-w64-x86-64" >&2
    echo "Atau tentukan compiler lewat MINGW_CC=/path/ke/compiler ./build.sh" >&2
    exit 127
fi
mkdir -p player
python3 src/generate.py
"$MINGW_CC" -std=c11 -O0 -Wall -Wextra -Werror \
    -mwindows -static -s -o player/cetgipitipro.exe src/trial.c src/license.c \
    -luser32 -lgdi32
