# Circuit Breaker — Challenge Write-up

## 1. Truth Table

Diberikan array `TRUTH_TABLE` yang menyimpan 16 output untuk empat variabel Boolean, yaitu `A`, `B`, `C`, dan `D`.

```python
TRUTH_TABLE = [
    0, 1, 0, 1,
    0, 1, 1, 0,
    1, 0, 1, 0,
    1, 0, 0, 1,
]
```

Empat variabel Boolean menghasilkan 16 kombinasi input karena:

```text
Jumlah kombinasi = 2^4 = 16
```

Indeks array merepresentasikan input biner `ABCD`, mulai dari `0000` sampai `1111`.

Contoh:
- `TRUTH_TABLE[0] = 0` untuk input `0000`.
- `TRUTH_TABLE[1] = 1` untuk input `0001`.
- `TRUTH_TABLE[6] = 1` untuk input `0110`.
- `TRUTH_TABLE[15] = 1` untuk input `1111`.

## 2. Menyusun K-Map

Susun output truth table ke dalam K-Map empat variabel. Baris menggunakan `AB`, sedangkan kolom menggunakan `CD`. Keduanya menggunakan urutan Gray code `00, 01, 11, 10`.

| AB \ CD | 00 | 01 | 11 | 10 |
|:---:|---:|---:|---:|---:|
| **00** | 0 | 1 | 1 | 0 |
| **01** | 0 | 1 | 0 | 1 |
| **11** | 1 | 0 | 1 | 0 |
| **10** | 1 | 0 | 0 | 1 |

### Pengelompokan angka 1

Kelompokkan sel bernilai 1 yang bersebelahan. Kelompok dapat saling tumpang tindih jika diperlukan.

| Kelompok | Sel yang dikelompokkan | Hasil |
|---|---|---|
| 1 | Baris `AB = 00`, kolom `CD = 01` dan `11` | `A'B'D` |
| 2 | Kolom `CD = 01`, baris `AB = 00` dan `01` | `A'C'D` |
| 3 | Baris `AB = 10`, kolom `CD = 00` dan `10` | `AB'D'` |
| 4 | Kolom `CD = 00`, baris `AB = 10` dan `11` | `AC'D'` |
| 5 | Sel tunggal `AB = 01`, `CD = 10` | `A'BCD'` |
| 6 | Sel tunggal `AB = 11`, `CD = 11` | `ABCD` |

Variabel yang nilainya berubah di antara sel dalam satu kelompok dihilangkan.

Hasil penyederhanaan K-Map dalam bentuk Sum of Products (SOP):

```text
F = A'B'D + A'C'D + AB'D' + AC'D' + A'BCD' + ABCD
```

## 3. Menyederhanakan SOP menjadi XOR

Tujuan berikutnya adalah mengubah bentuk SOP menjadi fungsi Boolean yang lebih ringkas.

### Langkah 1 — Faktorkan suku yang serupa

Mulai dengan persamaan SOP:

```text
F = A'B'D + A'C'D + AB'D' + AC'D' + A'BCD' + ABCD
```

Kelompokkan suku-suku yang memiliki pola serupa:

```text
F = (A'B'D + A'C'D)
  + (AB'D' + AC'D')
  + (A'BCD' + ABCD)
```

Faktorkan setiap kelompok:

```text
F = A'D(B' + C')
  + AD'(B' + C')
  + BC(A'D' + AD)
```

Gabungkan dua suku pertama:

```text
F = (B' + C')(A'D + AD')
  + BC(A'D' + AD)
```

### Langkah 2 — Gunakan hukum De Morgan

Hukum De Morgan menyatakan:

```text
B' + C' = (BC)'
```

Substitusikan ke persamaan sebelumnya:

```text
F = (BC)'(A'D + AD')
  + BC(A'D' + AD)
```

### Langkah 3 — Kenali pola XOR dan XNOR

Identitas XOR:

```text
X XOR Y = X'Y + XY'
```

Identitas XNOR:

```text
NOT(X XOR Y) = X'Y' + XY
```

Dengan identitas tersebut:

```text
A'D + AD' = A XOR D
```

Sedangkan:

```text
A'D' + AD = NOT(A XOR D)
```

Substitusikan keduanya:

```text
F = (BC)'(A XOR D)
  + BC * NOT(A XOR D)
```

Pola tersebut sesuai dengan identitas XOR, dengan:

```text
X = A XOR D
Y = B AND C
```

Sehingga:

```text
F = (A XOR D) XOR (B AND C)
```

Dengan sifat komutatif dan asosiatif XOR, diperoleh fungsi Boolean akhir:

```text
F(A, B, C, D) = A XOR (B AND C) XOR D
```

Fungsi ini menerima empat bit input dan menghasilkan satu bit output.

## 4. Menghasilkan Keystream

Ciphertext dibuat menggunakan nilai awal state `K = 9`. Nilai `K` merupakan parameter awal yang terpisah dari proses penyusunan K-Map.

State ke-i dihitung menggunakan:

```text
S_i = (K + i) MOD 16
```

Setiap state merupakan bilangan 4-bit yang dipetakan ke input `ABCD`. Output fungsi Boolean menjadi bit keystream:

```text
Z_i = F(S_i)
```

### Contoh perhitungan

| i | State | Biner `ABCD` | Perhitungan | Output |
|---:|---:|:---:|---|---:|
| 0 | 9 | `1001` | `1 XOR (0 AND 0) XOR 1` | 0 |
| 1 | 10 | `1010` | `1 XOR (0 AND 1) XOR 0` | 1 |
| 2 | 11 | `1011` | `1 XOR (0 AND 1) XOR 1` | 0 |
| 3 | 12 | `1100` | `1 XOR (1 AND 0) XOR 0` | 1 |

Contoh untuk state 9:

```text
State = 9
Biner = 1001

A = 1
B = 0
C = 0
D = 1

F = 1 XOR (0 AND 0) XOR 1
F = 1 XOR 0 XOR 1
F = 0
```

State awalnya bergerak sebagai berikut:

```text
9 → 10 → 11 → 12 → 13 → 14 → 15
  → 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8
  → 9 → ...
```

State berulang setiap 16 langkah karena operasi modulo 16.

Untuk 16 state pertama, output fungsi adalah:

```text
State  : 9  10 11 12 13 14 15 0  1  2  3  4  5  6  7  8
Output : 0   1  0  1  0  0  1  0  1  0  1  0  1  1  0  1
```

Hasil keystream 16 bit pertama:

```text
01010010 10101101
```

Kelompokkan menjadi byte:

```text
01010010 = 0x52
10101101 = 0xAD
```

Dengan demikian, keystream byte berulang sebagai berikut:

```text
52 AD 52 AD 52 AD 52 AD ...
```

Ciphertext memiliki panjang 58 byte, atau 464 bit. Oleh karena itu, fungsi Boolean dievaluasi sebanyak 464 kali untuk menghasilkan keystream yang panjangnya sama.

```text
Jumlah bit keystream = 58 * 8 = 464 bit
Jumlah siklus state  = 464 / 16 = 29 siklus
```

## 5. Mendekripsi Ciphertext

Ciphertext yang diberikan:

```text
33ca20c43acc31c629cc2bc20dc93bc43cca37d90dc43cca37d90dc133ca3bf220cc36c435c32bcc0dd833de3cd433f221d821cc3af230d925d0
```

Dekripsi menggunakan operasi XOR antara ciphertext dan keystream.

```text
P_i = C_i XOR KS_i
```

Keterangan:
- `P_i` adalah byte plaintext.
- `C_i` adalah byte ciphertext.
- `KS_i` adalah byte keystream.

XOR dapat digunakan untuk dekripsi karena melakukan XOR dua kali dengan nilai yang sama akan mengembalikan nilai awal:

```text
(P XOR KS) XOR KS = P
```

### Contoh dekripsi

Dua byte pertama ciphertext:

```text
Ciphertext = 33 CA
Keystream  = 52 AD
```

Byte pertama:

```text
0x33 XOR 0x52 = 0x61
```

Byte kedua:

```text
0xCA XOR 0xAD = 0x67
```

Dalam ASCII:

```text
0x61 = a
0x67 = g
```

Jadi, dua byte pertama plaintext adalah `ag`.

Empat byte pertama dapat diverifikasi sebagai berikut:

| Byte | Ciphertext | Keystream | Hasil XOR | ASCII |
|---:|---:|---:|---:|:---:|
| 1 | `33` | `52` | `61` | `a` |
| 2 | `CA` | `AD` | `67` | `g` |
| 3 | `20` | `52` | `72` | `r` |
| 4 | `C4` | `AD` | `69` | `i` |

Proses yang sama dilanjutkan hingga seluruh ciphertext selesai didekripsi.

## 6. Implementasi Python

```python
TRUTH_TABLE = [
    0, 1, 0, 1,
    0, 1, 1, 0,
    1, 0, 1, 0,
    1, 0, 0, 1,
]

ciphertext_hex = (
    "33ca20c43acc31c629cc2bc20dc93bc4"
    "3cca37d90dc43cca37d90dc133ca3bf2"
    "20cc36c435c32bcc0dd833de3cd433f2"
    "21d821cc3af230d925d0"
)

ciphertext = bytes.fromhex(ciphertext_hex)


def F(state):
    # Represent state as four bits: ABCD
    A = (state >> 3) & 1
    B = (state >> 2) & 1
    C = (state >> 1) & 1
    D = state & 1

    return A ^ (B & C) ^ D


def generate_keystream(k, length):
    # Generate one keystream bit per ciphertext bit
    bits = [
        F((k + i) % 16)
        for i in range(length * 8)
    ]

    # Pack every 8 bits into one byte, most-significant bit first
    return bytes(
        int("".join(map(str, bits[i:i + 8])), 2)
        for i in range(0, len(bits), 8)
    )


# Try all possible initial states from 0 to 15
for k in range(16):
    keystream = generate_keystream(k, len(ciphertext))

    # Decrypt ciphertext using XOR
    plaintext = bytes(
        c ^ key for c, key in zip(ciphertext, keystream)
    )

    if plaintext.startswith(b"agrihack{") and plaintext.endswith(b"}"):
        print("K =", k)
        print("Flag =", plaintext.decode())
        break
```

Baris yang benar-benar melakukan dekripsi adalah:

```python
plaintext = bytes(
    c ^ key for c, key in zip(ciphertext, keystream)
)
```

Prosesnya:
1. `bytes.fromhex()` mengubah ciphertext hexadecimal menjadi bytes.
2. `F()` menghitung output fungsi Boolean berdasarkan state.
3. `generate_keystream()` menyusun output menjadi bytes keystream.
4. Setiap byte ciphertext di-XOR dengan byte keystream yang sesuai.
5. Hasilnya diperiksa untuk menemukan plaintext yang memenuhi format flag.

Jika `K` tidak diketahui, kode mencoba seluruh kemungkinan nilai dari 0 sampai 15.

## 7. Hasil Akhir

Nilai awal state yang menghasilkan plaintext sesuai format flag adalah:

```text
K = 9
```

Flag yang diperoleh:

```text
agrihack{ayo_diinget_inget_lagi_radignya_uasnya_susah_btw}
```

## Kesimpulan

Urutan penyelesaian challenge:

1. Membaca 16 output pada `TRUTH_TABLE`.
2. Menyusun K-Map empat variabel.
3. Mengelompokkan angka 1 untuk memperoleh bentuk SOP.
4. Menyederhanakan SOP menjadi fungsi XOR.
5. Mengevaluasi fungsi untuk menghasilkan keystream.
6. Melakukan XOR antara keystream dan ciphertext.
7. Memeriksa plaintext untuk menemukan flag.
