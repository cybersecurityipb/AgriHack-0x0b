#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ -z "${PYTHON:-}" ]; then
    if [ ! -x src/.venv/bin/python ]; then
        if command -v uv >/dev/null 2>&1; then
            uv venv --python 3.11 src/.venv
        elif command -v python3.11 >/dev/null 2>&1; then
            python3.11 -m venv src/.venv
        else
            echo "Butuh uv atau Python 3.11 untuk membuat environment build." >&2
            exit 1
        fi
    fi
    PYTHON=src/.venv/bin/python
fi
"$PYTHON" -c 'import sys; assert sys.version_info[:2] == (3, 11), "Gunakan Python 3.11"'
if command -v uv >/dev/null 2>&1; then
    uv pip install --python "$PYTHON" -r src/requirements.txt
else
    "$PYTHON" -m pip install -r src/requirements.txt
fi
"$PYTHON" src/generate.py
"$PYTHON" -m PyInstaller --noconfirm --clean --onefile --noupx \
    --name ulaaaaaaar --distpath player --workpath src/build --specpath src \
    --exclude-module numpy src/game.py
