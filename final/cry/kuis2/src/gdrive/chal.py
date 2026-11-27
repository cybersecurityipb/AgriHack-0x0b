PREFIX = "agrihack{"
SUFFIX = "}"
INNER = "crypt0_k0k_0s1nt_s1h_semoga_nilai_ipbm_kita_semua_ijo"
KEY = "csiterbaik" 


def vigenere(text, key, decrypt=False):
    out, i = [], 0
    for c in text:
        if c.isascii() and c.isalpha():
            base = 65 if c.isupper() else 97
            k = ord(key[i % len(key)].lower()) - 97
            if decrypt:
                k = -k
            out.append(chr((ord(c) - base + k) % 26 + base))
            i += 1  # key hanya maju kalau karakternya huruf
        else:
            out.append(c)  # angka, _ tetap
    return "".join(out)


ct = vigenere(INNER, KEY)
assert vigenere(ct, KEY, decrypt=True) == INNER

print("Isi file di GDrive:")
print(PREFIX + ct + SUFFIX)

# cek kebocoran key di ciphertext
k = KEY.upper()
for r in range(len(k)):
    rot = (k[r:] + k[:r])[:min(len(k), 5)]
    if rot in ct:
        print(f"\n[!] WARNING: key bocor di ciphertext ({rot}). Ubah ekor flag.")
        break
