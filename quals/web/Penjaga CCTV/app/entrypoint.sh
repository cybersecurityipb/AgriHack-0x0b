#!/bin/sh
set -e

mkdir -p /app/secrets
# CTFd validates the static flag defined in ../challenge.yml.  This service
# uses the same fixed value; stock CTFd does not inject per-team flags into a
# challenge container.
echo "${FLAG:-agrihack{1n1_pul4_w01_l4h_m4l4h_r3us3_f1n4l_h3kt0d_j1r_wkwkwk_t4p1_g4p4p4_l4h_s0rry_y4_4uth0r_ny4_g1_f0kus_U4S_b14r_IP_ny4_n41k_m3l4ng1t}}" > /app/secrets/final.key
chown root:root /app/secrets/final.key
chmod 600 /app/secrets/final.key

exec su-exec appuser node /app/server.js
