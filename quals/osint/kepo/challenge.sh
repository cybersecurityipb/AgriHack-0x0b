#!/bin/sh
set -eu

FLAG='agrihack{34si3st_c4l1_0n1y_n3ed_nc}'
PASSWORD='h4h4p44nn1ch???!'

printf '%s\n' '=== AGRIHACK0XOB - kepo ==='
printf '%s\n' 'Enter the password to get the flag:'
printf 'Password: '

if ! IFS= read -r input; then
    printf '\nConnection closed.\n'
    exit 0
fi

if [ "$input" = "$PASSWORD" ]; then
    printf '\nCorrect password!\n'
    printf 'Flag: %s\n' "$FLAG"
else
    printf '\nWrong password!\n'
fi
