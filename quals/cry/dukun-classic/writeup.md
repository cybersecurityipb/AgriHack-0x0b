# Write-up: dukun-classic

**Author:** ji4xuu  
**Kategori:** Crypto  
**Lampiran peserta:** `output.txt`  
**Flag:** `agrihack{classical_ciphers_are_not_secure}`

## Gagasan dan format

Peserta mendapat satu file ASCII sepanjang 295 byte, berisi satu baris tanpa newline. Tidak ada pembungkus Base64. Bentuknya:

```text
cipher_name-information-ciphertext
```

Pisahkan pada **dua tanda `-` pertama saja**, misalnya `text.split("-", 2)` di Python. Ciphertext sendiri boleh mengandung tanda `-`, spasi, atau tanda baca lain. Jangan menggunakan `split("-")` tanpa batas, memotong spasi, atau melakukan word wrapping di tengah proses.

Nama cipher dan informasi tahap saat ini tidak ikut didekripsi. Dekripsi hanya bagian ciphertext; hasilnya adalah seluruh baris instruksi tahap berikutnya. Pesan baru dianggap selesai ketika hasil dekripsi sudah berupa kalimat akhir.

Caesar, Affine, serta jumlah rail tidak dibocorkan. Peserta mencarinya dalam ruang kemungkinan yang kecil, lalu mengenali kandidat melalui header berikutnya yang terbaca. Atbash tidak memerlukan key. Key Vigenere, Beaufort, serta urutan kolom diberikan pada informasi tahap masing-masing. Pada substitution, pemetaan alfabet tidak diberikan.

Ini soal tentang kelemahan cipher klasik dan pemanfaatan struktur plaintext, bukan jaminan bahwa parameter yang dirahasiakan mustahil dipulihkan.

## 1. Caesar

File diawali:

```text
caesar-none-tmutla-ghgx-...
```

**Ciri:** header menyebut `caesar`; huruf mengalami pergeseran yang sama, sedangkan spasi, digit, dan tanda baca tetap. `none` berarti shift tidak diberikan.

Coba seluruh shift 0-25 pada bagian ciphertext. Dengan indeks A=0 sampai Z=25, dekripsi adalah `P = (C - shift) mod 26`.

Kandidat **shift 19** menghasilkan header yang masuk akal:

```text
atbash-none-...
```

Struktur header adalah alat untuk memeriksa hasil; tidak perlu menebak plaintext panjang seluruhnya.

## 2. Atbash

**Ciri:** header menyebut `atbash`. Atbash membalik alfabet: A bertukar dengan Z, B dengan Y, dan seterusnya. Transformasi yang sama digunakan untuk enkripsi serta dekripsi.

Gunakan `P = 25 - C` untuk setiap huruf. Tidak ada parameter tambahan yang perlu dicari.

Hasilnya:

```text
affine-none-...
```

## 3. Affine

**Ciri:** cipher memakai transformasi linear pada indeks huruf modulo 26:

```text
C = (a * P + b) mod 26
P = inverse(a, 26) * (C - b) mod 26
```

Parameter `a` harus relatif prima dengan 26 agar inversnya ada. Ada 12 pilihan `a` dan 26 pilihan `b`, sehingga cukup mencoba 312 pasangan.

Pasangan **a=17, b=11** menghasilkan:

```text
vigenere-key=LXCQGSUOFXYLDJLKTTIDBYTRQKSJNOEUUDFQTBYHNMYFOCTF-...
```

Pilih berdasarkan header yang valid, bukan sekadar kemunculan satu kata yang kebetulan terbaca.

## 4. Vigenere

**Ciri:** header menyebut `vigenere`, dengan key 48 huruf yang diberikan pada `information`:

```text
LXCQGSUOFXYLDJLKTTIDBYTRQKSJNOEUUDFQTBYHNMYFOCTF
```

Untuk setiap huruf, dekripsi adalah `P_i = (C_i - K_i) mod 26`. Key diulang sepanjang huruf yang diproses. Spasi, digit, tanda baca, dan tanda `-` tidak berubah serta tidak menghabiskan posisi key. Kapitalisasi dipertahankan.

Hasilnya:

```text
beaufort-key=XIJAIEFOSJGQVHYZUHKUSQQUKXEHDQUTCZFOSPVOZDJGHMTUXEZGPMFEGUBQXVMS-...
```

Key diberikan agar tahap ini berfokus pada penggunaan cipher; tidak diperlukan pencarian kata kunci atau tebakan panjang key.

## 5. Beaufort

**Ciri:** header menyebut `beaufort`. Gunakan Beaufort standar, dengan persamaan `C = K - P mod 26`. Jangan tertukar dengan variant Beaufort.

Key 64 hurufnya:

```text
XIJAIEFOSJGQVHYZUHKUSQQUKXEHDQUTCZFOSPVOZDJGHMTUXEZGPMFEGUBQXVMS
```

Dekripsinya memakai operasi yang sama: `P = K - C mod 26`. Aturan kemajuan key dan kapitalisasi sama dengan tahap Vigenere.

Hasilnya:

```text
railfence-none-...
```

## 6. Rail Fence

**Ciri:** cipher transposisi mengubah posisi karakter, bukan nilai karakter. Rail Fence menulis pesan mengikuti lintasan zigzag, kemudian membaca tiap rail dari atas ke bawah. Jumlah rail belum diberikan.

Pada instance ini, semua karakter dipindahkan, termasuk spasi, digit, koma, tanda `=`, dan tanda `-`. Jangan menggunakan alat yang otomatis membuang spasi atau tanda baca.

Untuk ciphertext sepanjang n, coba rail 2 sampai n-1. Bentuk lintasan zigzag, hitung jumlah karakter pada setiap rail, isikan ciphertext per rail, lalu baca kembali mengikuti lintasan.

Kandidat **7 rail** menghasilkan:

```text
columnar-order=13,15,16,6,12,3,9,5,7,14,8,2,10,4,1,11-...
```

Nilai rail yang setidaknya sepanjang pesan membuat lintasan ini tidak benar-benar berbelok dan tidak diperlukan untuk instance tersebut.

## 7. Columnar Transposition

**Ciri:** informasi tahap ini memberikan urutan pembacaan 16 kolom saat enkripsi:

```text
13,15,16,6,12,3,9,5,7,14,8,2,10,4,1,11
```

Angka dihitung dari 1. Saat enkripsi, plaintext ditulis per baris dari kiri ke kanan; kolom dibaca mengikuti urutan tersebut. Tidak ada padding, sehingga baris terakhir boleh tidak penuh.

Untuk dekripsi:

1. Tentukan panjang setiap kolom dari panjang ciphertext dan jumlah kolom.
2. Kolom paling kiri memperoleh karakter ekstra jika baris terakhir belum penuh.
3. Potong ciphertext mengikuti urutan pembacaan kolom yang diberikan.
4. Letakkan setiap potongan ke kolom asalnya, lalu baca per baris.

Hasilnya tepat:

```text
substitution-none-hrdjjlhdr hlubywj dwy fes jyhpwy
```

Jangan menghapus tanda `-` di awal atau spasi di bagian ciphertext sebelum dekripsi. Dalam file lapisan Columnar, ciphertext memang dimulai dengan tanda `-`, sehingga terlihat dua tanda `-` berturut-turut setelah metadata. Pemisahan pada dua separator pertama tetap benar.

## 8. Monoalphabetic substitution

**Ciri:** setiap huruf dipetakan secara konsisten ke satu huruf lain. Spasi dan panjang kata dipertahankan. Huruf plaintext yang sama menghasilkan huruf ciphertext yang sama.

Ambil hanya ciphertext berikut, tanpa header:

```text
hrdjjlhdr hlubywj dwy fes jyhpwy
```

Masukkan ke kolom Puzzle di [Quipqiup](https://quipqiup.com/) dan pilih Solve. Karena key substitution tidak diberikan, pola pengulangan huruf dan struktur kata menjadi petunjuk utamanya. Pada kata pertama, misalnya, pola hurufnya adalah `ABCDDEACB`.

Pengujian langsung di Quipqiup tanpa mengisi Clues menempatkan kalimat berikut sebagai kandidat pertama:

```text
classical ciphers are not secure
```

Periksa konsistensi pemetaan huruf di semua kata. Contoh: `h` selalu menjadi `c`, `r` menjadi `l`, `d` menjadi `a`, dan `j` menjadi `s`.

Sebagai catatan panitia, alfabet pembuat instance adalah:

```text
plaintext : abcdefghijklmnopqrstuvwxyz
ciphertext: dahvytmblzkrifeugwjspncqox
```

Pemetaan ini hanya dokumentasi solusi dan tidak diberikan kepada peserta. Substitution untuk pesan pendek dapat memiliki beberapa kandidat; kecocokan pola, kalimat bahasa Inggris, dan konteks soal dipakai untuk memilih hasil.

## Flag

Ganti spasi kalimat akhir dengan underscore dan bungkus sesuai format:

```text
agrihack{classical_ciphers_are_not_secure}
```

## Kode penyelesaian

Kode berikut membaca `output.txt` dan memulihkan parameter Caesar, Affine, serta Rail Fence dari kandidat header, tanpa membaca generator atau `urutan.txt`. Key tahap lain dibaca dari baris hasil dekripsi. Kalimat pada bagian terakhir merupakan hasil analisis substitution/Quipqiup yang dijelaskan di atas, bukan hasil pemecahan substitution otomatis oleh kode ini.

Jalankan dari folder yang berisi `output.txt`, menggunakan Python 3 standard library.

```python
from collections import Counter, deque
from math import gcd
from pathlib import Path

NAMES = {
    "caesar", "atbash", "affine", "vigenere", "beaufort",
    "railfence", "columnar", "substitution",
}

def letters(text, transform):
    result = []
    index = 0
    for char in text:
        if "A" <= char <= "Z" or "a" <= char <= "z":
            base = ord("A") if char.isupper() else ord("a")
            result.append(chr(base + transform(ord(char) - base, index) % 26))
            index += 1
        else:
            result.append(char)
    return "".join(result)

def valid_header(text):
    parts = text.split("-", 2)
    if len(parts) != 3 or parts[0] not in NAMES:
        return False
    name, info, ciphertext = parts
    if not ciphertext:
        return False
    if name in {"vigenere", "beaufort"}:
        return info.startswith("key=") and info[4:].isalpha() and info[4:].isascii()
    if name == "columnar":
        if not info.startswith("order="):
            return False
        try:
            order = [int(x) for x in info[6:].split(",")]
        except ValueError:
            return False
        return sorted(order) == list(range(1, len(order) + 1))
    return info == "none"

def unique(candidates):
    matches = [(parameter, text) for parameter, text in candidates if valid_header(text)]
    if len(matches) != 1:
        raise ValueError(f"Expected one valid header, found {len(matches)}")
    parameter, text = matches[0]
    print("Recovered parameter:", parameter)
    return text

def rail_decrypt(text, rails):
    cycle = 2 * (rails - 1)
    path = [min(i % cycle, cycle - i % cycle) for i in range(len(text))]
    counts = Counter(path)
    buckets = []
    offset = 0
    for rail in range(rails):
        size = counts[rail]
        buckets.append(deque(text[offset:offset + size]))
        offset += size
    return "".join(buckets[rail].popleft() for rail in path)

def column_decrypt(text, order):
    width = len(order)
    full_rows, remainder = divmod(len(text), width)
    sizes = [full_rows + (column < remainder) for column in range(width)]
    columns = [""] * width
    offset = 0
    for column in order:
        columns[column] = text[offset:offset + sizes[column]]
        offset += sizes[column]
    return "".join(
        columns[column][row]
        for row in range(full_rows + bool(remainder))
        for column in range(width)
        if row < len(columns[column])
    )

text = Path("output.txt").read_text(encoding="ascii")
if "\n" in text or "\r" in text:
    raise ValueError("Expected the unmodified one-line attachment")
seen = []

while True:
    name, info, ciphertext = text.split("-", 2)
    print("Opening:", name)
    seen.append(name)

    if name == "caesar":
        text = unique((shift, letters(ciphertext, lambda x, i, s=shift: x - s))
                      for shift in range(26))
    elif name == "atbash":
        text = letters(ciphertext, lambda x, i: 25 - x)
    elif name == "affine":
        candidates = []
        for a in range(1, 26):
            if gcd(a, 26) != 1:
                continue
            inverse = pow(a, -1, 26)
            for b in range(26):
                result = letters(ciphertext, lambda x, i, inv=inverse, b=b: inv * (x - b))
                candidates.append(((a, b), result))
        text = unique(candidates)
    elif name in {"vigenere", "beaufort"}:
        key = [ord(char.upper()) - ord("A") for char in info.split("=", 1)[1]]
        if name == "vigenere":
            text = letters(ciphertext, lambda x, i: x - key[i % len(key)])
        else:
            text = letters(ciphertext, lambda x, i: key[i % len(key)] - x)
    elif name == "railfence":
        text = unique((rails, rail_decrypt(ciphertext, rails))
                      for rails in range(2, len(ciphertext)))
    elif name == "columnar":
        order = [int(value) - 1 for value in info.split("=", 1)[1].split(",")]
        text = column_decrypt(ciphertext, order)
    elif name == "substitution":
        print("Puzzle for Quipqiup:", ciphertext)
        # Hasil analisis substitution / Quipqiup, bukan key dari generator.
        plaintext = "classical ciphers are not secure"
        if len(ciphertext) != len(plaintext):
            raise ValueError("Substitution candidate has the wrong length")
        mapping = {}
        reverse = {}
        for encrypted, clear in zip(ciphertext, plaintext):
            if encrypted == " ":
                if clear != " ":
                    raise ValueError("Word boundaries do not match")
                continue
            if not ("a" <= encrypted <= "z" and "a" <= clear <= "z"):
                raise ValueError("Invalid character in substitution candidate")
            if mapping.get(encrypted, clear) != clear or reverse.get(clear, encrypted) != encrypted:
                raise ValueError("Substitution candidate is inconsistent")
            mapping[encrypted] = clear
            reverse[clear] = encrypted
        decoded = "".join(mapping.get(char, char) for char in ciphertext)
        assert decoded == plaintext
        assert len(seen) == len(set(seen)) == 8
        print("agrihack{" + decoded.replace(" ", "_") + "}")
        break
    else:
        raise ValueError("Unknown cipher: " + name)
```

## Hasil validasi panitia

- `output.txt` terdiri dari satu baris ASCII sepanjang 295 byte, tanpa newline.
- Kode pada write-up diuji langsung terhadap lampiran peserta, tanpa membaca generator atau parameter pada `urutan.txt`.
- Pencarian Caesar menghasilkan satu header valid, dengan shift 19.
- Pencarian Affine menghasilkan satu header valid, dengan a=17 dan b=11.
- Pencarian Rail Fence menghasilkan satu header valid, dengan 7 rail.
- Seluruh delapan cipher berhasil dibuka berurutan.
- Ciphertext substitution diuji langsung di Quipqiup tanpa Clues; `classical ciphers are not secure` muncul pada kandidat pertama.
- Kandidat substitution tersebut lolos pemeriksaan pemetaan satu-ke-satu di semua huruf yang muncul dan menghasilkan flag yang sesuai dengan `challenge.yml`.
