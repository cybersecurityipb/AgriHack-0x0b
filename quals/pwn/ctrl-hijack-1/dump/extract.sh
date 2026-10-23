#!/usr/bin/env bash
set -euo pipefail

CHALL_NAME=$(basename "$PWD")
BUILDER_TAG="${CHALL_NAME}-builder"

echo "[*] Building the local compiler stage using Dockerfile.build..."
# Explicitly uses the separate build configuration
docker build -f Dockerfile.build -t "$BUILDER_TAG" .

echo "[*] Creating temporary container..."
CONTAINER_ID=$(docker create "$BUILDER_TAG")

mkdir -p dist
rm -rf dist

echo "[*] Extracting compiled binary to ./dist/ ..."
docker cp "${CONTAINER_ID}:/build/dist/." ./dist/

# Uncomment if need to hand libc
# echo "[*] Extracting library dependencies (libc and linker) for players..."
# docker cp "${CONTAINER_ID}:/lib/x86_64-linux-gnu/libc.so.6" ./dist/libc.so.6
# docker cp "${CONTAINER_ID}:/lib64/ld-linux-x86-64.so.2" ./dist/ld-linux.so.2

echo "[*] Cleaning up temporary Docker container..."
docker rm -v "$CONTAINER_ID"

echo -e "\n[+] Success! Handout files extracted perfectly into './dist/':"
ls -la dist/

