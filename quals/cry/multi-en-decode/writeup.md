# Write-up: multi-en-decode

**Author:** ji4xuu  
**Lampiran:** `output.txt`  
**Kategori:** Crypto  
**Flag:** `agrihack{w3lc0m3_t0_crypt0gr4phy}`

## Ide soal

Peserta mendapat satu file teks yang menyimpan pesan dalam delapan lapisan encoding. Buka lapisan terluar terlebih dahulu, lalu periksa bentuk hasilnya untuk menentukan langkah berikutnya.

Empat istilah yang perlu dibedakan:

- **Encode:** mengubah data ke representasi tertentu, seperti Base64 atau hex.
- **Decode:** membalik encoding untuk mendapatkan data sebelumnya.
- **Encrypt:** mengubah plaintext menjadi ciphertext menggunakan algoritma dan kunci untuk menjaga kerahasiaan.
- **Decrypt:** mengembalikan ciphertext menjadi plaintext menggunakan kunci yang sesuai.

Pada soal ini, semua lapisan adalah encoding. Tidak ada key enkripsi yang perlu ditebak. Bentuk karakter, pengelompokan angka, dan pembatas format membantu mengenali setiap lapisan. Ciri-ciri tersebut merupakan petunjuk; keberhasilan decode dan bentuk hasil berikutnya yang mengonfirmasi pilihan kita.

Contoh data di bawah dipotong agar mudah dibaca. Saat menyelesaikan soal, selalu proses seluruh isi data.

## 1. URL percent-decoding

Periksa bagian akhir `output.txt`:

```text
...M3bmxUVDduJFRcNlZVYF03bm0sUzdubFE8fj4%3D
```

**Ciri:** ada `%` diikuti dua digit heksadesimal. Bentuk `%XX` merepresentasikan satu byte. Pada kasus ini, `%3D` adalah karakter `=` karena nilai heksadesimal `3D` sama dengan kode ASCII 61.

Lakukan URL percent-decoding. Karakter lainnya tetap, sedangkan `%3D` berubah menjadi `=`. Hasilnya berukuran 13.060 byte dan berakhir dengan:

```text
...duJFRcNlZVYF03bm0sUzdubFE8fj4=
```

## 2. Base64

Awal hasil langkah sebelumnya berbentuk:

```text
PH43bm0sUzdubDxMN24kVFw2VlVgXTdubSxj...
```

**Ciri:** karakter berada dalam alfabet `A-Z`, `a-z`, `0-9`, `+`, dan `/`, dengan `=` sebagai padding jika diperlukan. Panjang Base64 standar yang memakai padding merupakan kelipatan empat. Tidak semua karakter alfabet tersebut harus muncul pada setiap pesan.

Lakukan Base64 decoding. Hasilnya berukuran 9.794 byte, berupa teks dengan pembatas berikut:

```text
<~7nm,S7nl<L7n$T...~>
```

## 3. ASCII85

**Ciri:** hasil sebelumnya diawali `<~` dan diakhiri `~>`. Keduanya adalah pembatas Adobe untuk ASCII85. Bagian di dalamnya berisi campuran huruf, angka, dan banyak tanda baca.

Gunakan decoder **ASCII85/Ascii85**, dengan pembatas Adobe. Pada Python, gunakan `base64.a85decode(data, adobe=True)`. Decoder Base85 varian lain tidak selalu memakai alfabet atau aturan yang sama.

Hasilnya berukuran 7.832 byte dan dimulai dengan:

```text
GMYDGMBTGEZTCMZQGMYTGMBTGAZDAMZQ...
```

## 4. Base32

**Ciri:** hasil sebelumnya hanya memakai huruf kapital `A-Z`, digit `2-7`, serta `=` untuk padding. Ini cocok dengan alfabet Base32 standar. Pada instance ini juga terdapat padding `=` di bagian akhir.

Lakukan Base32 decoding. Hasilnya berukuran 4.894 byte:

```text
303031313031303020303031313130303120303031303030303020...
```

## 5. Hex

**Ciri:** hasilnya berupa rangkaian digit heksadesimal dengan panjang genap. Setiap dua digit mewakili satu byte. Alfabet heksadesimal adalah `0-9` dan `a-f` atau `A-F`; suatu pesan bisa saja hanya menggunakan digit angka.

Pada data ini banyak pasangan `30`, `31`, dan `20`. Dalam ASCII, ketiganya berarti karakter `0`, `1`, dan spasi.

Lakukan hex decoding, misalnya dengan `bytes.fromhex(...)`. Hasilnya berukuran 2.447 byte:

```text
00110100 00111001 00100000 00110101 00110100 00100000 ...
```

## 6. Biner

**Ciri:** hanya ada digit `0` dan `1`, dikelompokkan menjadi delapan bit dengan spasi antar-kelompok. Setiap kelompok adalah satu byte.

Baca setiap kelompok dalam basis dua, lalu ubah nilainya menjadi byte. Contoh:

```text
00110100 -> 52 -> karakter '4'
00111001 -> 57 -> karakter '9'
00100000 -> 32 -> karakter spasi
```

Hasilnya berukuran 272 byte:

```text
49 54 55 32 48 54 51 32 49 53 52 32 ...
```

## 7. Desimal ASCII

**Ciri:** data sekarang berupa bilangan desimal dipisahkan spasi. Setiap bilangan adalah nilai satu byte, sehingga nilainya harus berada dalam rentang 0-255. Jangan membaca seluruh baris sebagai satu bilangan besar.

Baca setiap token dalam basis sepuluh, lalu ubah menjadi byte. Contoh:

```text
49 -> karakter '1'
54 -> karakter '6'
55 -> karakter '7'
32 -> karakter spasi
```

Hasilnya berukuran 91 byte:

```text
167 063 154 143 060 155 063 137 164 060 137 ...
```

## 8. Oktal

**Ciri:** data terdiri dari kelompok tiga digit, hanya memakai angka `0-7`. Ini cocok dengan representasi byte dalam basis delapan. Bentuk tersebut juga bisa tampak seperti desimal; pilih interpretasi yang menghasilkan teks masuk akal.

Baca setiap token sebagai bilangan oktal, kemudian ubah menjadi byte. Contoh:

```text
167 (basis 8) -> 119 -> karakter 'w'
063 (basis 8) ->  51 -> karakter '3'
154 (basis 8) -> 108 -> karakter 'l'
143 (basis 8) ->  99 -> karakter 'c'
```

Pesan akhirnya adalah:

```text
w3lc0m3_t0_crypt0gr4phy
```

Pesan ini merupakan bentuk leet dari `welcome_to_cryptography`, dengan `e` menjadi `3`, `o` menjadi `0`, dan `a` menjadi `4`.

Sesuai format submit, bungkus hasil akhir tersebut **tanpa mengubah leet kembali menjadi huruf biasa**:

```text
agrihack{w3lc0m3_t0_crypt0gr4phy}
```

## Ringkasan urutan decode

```text
output.txt
  -> URL percent-decoding
  -> Base64
  -> ASCII85
  -> Base32
  -> Hex
  -> Biner
  -> Desimal ASCII
  -> Oktal
  -> w3lc0m3_t0_crypt0gr4phy
  -> agrihack{w3lc0m3_t0_crypt0gr4phy}
```

## Penyelesaian lengkap dengan Python

Jalankan dari folder yang berisi `output.txt`. Hanya Python standard library yang digunakan.

```python
import base64
from pathlib import Path
from urllib.parse import unquote_to_bytes

data = Path("output.txt").read_bytes().strip()

# 1. URL percent-encoding -> Base64 text
data = unquote_to_bytes(data)

# 2. Base64 -> ASCII85 text
data = base64.b64decode(data, validate=True)

# 3. ASCII85 dengan pembatas Adobe -> Base32 text
data = base64.a85decode(data, adobe=True)

# 4. Base32 -> hex text
data = base64.b32decode(data)

# 5. Hex -> kelompok delapan bit
data = bytes.fromhex(data.decode("ascii"))

# 6. Kelompok biner -> daftar nilai desimal
data = bytes(int(token, 2) for token in data.split())

# 7. Nilai desimal -> daftar nilai oktal
data = bytes(int(token, 10) for token in data.split())

# 8. Nilai oktal -> pesan asli
data = bytes(int(token, 8) for token in data.split())

payload = data.decode("ascii")
print("agrihack{" + payload + "}")
```

Output:

```text
agrihack{w3lc0m3_t0_crypt0gr4phy}
```
