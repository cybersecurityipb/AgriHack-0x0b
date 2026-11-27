# old-but-gold

## Author

`ji4xuu`

## Category

Crypto

## Description

ji4xuu, the crypto player and the problem setter behind this challenge, is now
exploring web exploitation. With zimrion carrying DFIR and Yajan focused on
pwn/rev, there is no dedicated web player left on the team.

Flag format: `agrihack{...}`

## Deployment

Set `ORACLE_SEED` to a secret of at least 32 characters and set `FLAG` to the
same value declared in `challenge.yml`.

```sh
cp .env.example .env
docker compose up --build -d
```

The default port is `8080`. Update `connection_info` in `challenge.yml` with
the public challenge URL before importing it into CTFd.

# Proof of Concept

Replace `CHALLENGE_HOST:PORT` below with the host and port in the challenge's
published `connection_info`.

1. Start at the public page. It discloses the public endpoints `/params`,
   `/flag`, and `/api/status`.

   ```http
   GET / HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   ```

2. Inspect the public parameters and encrypted flag before attempting any
   protected route.

   ```http
   GET /params HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   ```

   ```http
   GET /flag HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   ```

   `/params` returns `g`, `p_bits`, and `b_bits`; `/flag` returns the encrypted
   flag blob.

3. Continue recon with the remaining public endpoint.

   ```http
   GET /api/status HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   ```

   This reaches the backend and returns `400 Bad Request` with `Missing
   required header: X-Original-URL`. Supplying the
   endpoint itself as the header value produces the expected API response:

   ```http
   GET /api/status HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   X-Original-URL: /api/status
   ```

   This returns `200 OK` and the status JSON. This demonstrates that the
   header is interpreted only after an `/api/` request has passed through the
   proxy.

4. Check the standard reconnaissance file. It discloses an admin path.

   ```http
   GET /robots.txt HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   ```

   The response contains `Disallow: /admin`. A direct request is rejected:

   ```http
   GET /admin HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   ```

   It returns `403 Forbidden`. Adding the header discovered during API recon
   still does not help:

   ```http
   GET /admin HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   X-Original-URL: /admin/panel
   ```

   This also returns `403 Forbidden`: Nginx rejects `/admin` before proxying
   it to the backend, so the header cannot bypass the block on its own.

5. Keep the outer request on the allowed API path, but change the routing hint
   discovered during API recon to the admin panel.

   ```http
   GET /api/status HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   X-Original-URL: /admin/panel
   ```

   The response is the admin panel, which points to `/admin/oracle`. Replacing
   the header value with `/admin/oracle` reaches that route, but returns `500`
   because its required `A` parameter is missing. Its error page links to
   `/debug/source/services.py`.

6. Retrieve the reference implementation and call the oracle with `A` in the
   outer request's query string.

   ```http
   GET /debug/source/services.py HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   ```

   ```http
   GET /api/status?A=2 HTTP/1.1
   Host: CHALLENGE_HOST:PORT
   X-Original-URL: /admin/oracle
   ```

   The latter response is `2^b mod p`. Do not append `?A=2` to
   `X-Original-URL`: the middleware rejects a header value with a query
   string. The reference source, the public parameters, encrypted flag, and
   chosen oracle values provide the data required by the solver.

7. Read the crypto construction in
   `src/backend/reference/services.py`: `generate()` creates the group,
   `oracle()` defines the exponentiation oracle, and `encrypt_flag()` defines
   the flag encryption. The public `/params` response gives `g = 2`, a
   256-bit modulus size, and a 128-bit private exponent size. The reference
   source adds the following details:

   - `p` is a 256-bit prime and `g` generates the multiplicative group modulo
     `p`;
   - `p - 1` is a square-free product of primes smaller than `2^16`;
   - the private value is `b`, a 128-bit integer; and
   - `/flag` is `IV || AES-CBC(key, flag)`, where `IV` is the first 16 bytes,
     `key = SHA-256(str(b))`, and the plaintext uses PKCS#7 padding.

   The oracle is therefore `O(A) = A^b mod p`. The goal is to recover `b`;
   that recovers the AES key and permits decryption of the blob already
   collected from `/flag`.

8. Recover the unknown modulus `p` from chosen oracle queries. Let
   `R_A = O(A)`. For any valid `A`:

   ```text
   R_A^2 = (A^b)^2 = A^(2b) = O(A^2) (mod p)
   ```

   Thus, `p` divides `R_A^2 - O(A^2)`. Query several small bases and compute:

   ```text
   p = gcd(|O(A)^2 - O(A^2)| for several A)
   ```

   The unrelated cofactors disappear in the GCD, leaving the 256-bit value
   `p` advertised by `/params`.

9. Recover `b` with Pohlig-Hellman. Factor `p - 1` by trial division through
   `2^16`; the source guarantees this completely factors the group order. For
   every prime factor `q`, calculate:

   ```text
   u = g^((p - 1) / q) mod p
   O(u) = u^b mod p
   ```

   `u` has order `q`, so a brute-force discrete logarithm in this subgroup
   yields `b mod q`. Combine every residue with the Chinese Remainder Theorem
   to recover `b mod (p - 1)`. Because `b` is 128-bit while `p - 1` is about
   256-bit, this residue is `b` itself.

10. Decrypt the flag. Convert the hexadecimal `/flag` response to bytes, split
    the first 16 bytes as the CBC IV, derive `SHA-256(str(b))`, and decrypt the
    remaining bytes with AES-CBC and PKCS#7 unpadding.

11. The provided `src/solve.py` implements steps 8–10 in `recover_p()`,
    `recover_b()`, and `decrypt()`. The root `solve.py` starts it against the
    challenge URL.

   ```sh
   python3 solve.py http://CHALLENGE_HOST:PORT
   ```

   For a local instance at the default address, `python3 solve.py` remains
   supported.


## Flag

## Flag
```text
agrihack{4mpun_b4ng_j4g0_7e017aaa7af1bd8b}
```
