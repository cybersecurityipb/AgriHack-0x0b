#!/bin/sh
set -eu

if [ -n "${FLAG_FILE:-}" ]; then
    if [ ! -r "$FLAG_FILE" ]; then
        echo "error: FLAG_FILE is not readable" >&2
        exit 1
    fi
elif [ -n "${GZCTF_FLAG:-}" ] || [ -n "${FLAG:-}" ]; then
    flag_value="${GZCTF_FLAG:-${FLAG:-}}"
    if [ "${#flag_value}" -gt 127 ]; then
        echo "error: injected flag exceeds 127 characters" >&2
        exit 1
    fi

    FLAG_FILE="/tmp/.krs-siakad-flag"
    umask 077
    printf '%s' "$flag_value" > "$FLAG_FILE"
    export FLAG_FILE
    unset flag_value
else
    echo "error: configure FLAG_FILE, GZCTF_FLAG, or FLAG" >&2
    exit 1
fi

# The application consumes FLAG_FILE only, keeping directly injected values out
# of the Node process environment and accidental diagnostic output.
unset GZCTF_FLAG FLAG

export JWT_SECRET="$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"

exec "$@"
