# Kuis 2

## Author

Elgory

## Category

Crypto

## Description

lahhh ada kuis lagi? inimah namanya fenomena mau UAS kuis mulu

nc chall.agrihack.my.id 33005 

Flag format: `agrihack{...}`

## Deployment

Soal ini berantai: service `nc`, lalu Instagram (OSINT), Google Drive, dan dekripsi Vigenere. Hanya tahap pertama yang membutuhkan container. Flag yang ditampilkan service adalah umpan (`FAKE_FLAG` di `server.py`), jadi tidak perlu environment variable `FLAG`.

```
docker compose up --build -d
```

Port default adalah 33003 (range CRYPTO), diteruskan ke 1337 di dalam container. Cek dulu bahwa port bebas dengan `docker ps` dan `ss -tlnp | grep 330`. `connection_info` di `challenge.yml` sudah berisi `nc chall.agrihack.my.id 33003`.

Aset OSINT harus sudah aktif sebelum soal dibuka:

- Akun Instagram `@elgoryyy` bersifat publik dan memiliki satu postingan dengan caption panjang. Caption itu memuat 14 potongan base64 dan satu hashtag base64 yang menyimpan key Vigenere.
- Folder Google Drive dibagikan dengan akses "Anyone with the link: Viewer", dimiliki akun Google khusus CTF, dan hanya berisi satu file `.txt` bernama netral. File dibuat langsung berisi ciphertext, jangan upload plaintext dulu karena version history bisa membocorkannya.
- Caption dan postingan lain tidak boleh memuat key dalam bentuk plaintext, maupun kata dari flag (misalnya `ipbm` atau `ijo`), supaya tidak menjadi crib untuk memecahkan Vigenere tanpa OSINT.
- Saat menguji, salin caption dari Instagram versi web. Salin dari teks yang tampil, bukan dari URL hashtag, karena URL hashtag diubah menjadi huruf kecil dan itu merusak base64.

## Proof of Concept

1. Hubungkan ke service dan pilih opsi 1. Opsi 2 langsung mengakhiri sesi dengan `NILAI AKHIR ANDA E!`.

   ```
   nc chall.agrihack.my.id 33003
   ```

   ```
   aduhh... mau uas pak EPG malah ngasih kuis mulu shibal
   eh tapi kok soalnya aneh gini sih
   hmm kerjain ga ya?

   1. kerjain ah
   2. mager
   > 1
   ```

2. Selesaikan tiga soal Caesar. Tiap soal menampilkan satu ciphertext dan tiga kandidat key (`key: 3; key: 13; key: 23`). Hanya satu key yang menghasilkan kata bermakna, dan key yang benar diacak per soal dan per koneksi. Hanya huruf yang digeser, angka tidak berubah. Kesempatan hanya satu kali per soal, jawaban salah mengakhiri sesi.

   | Soal | Plaintext |
   |---|---|
   | 1 | `alprogokil` |
   | 2 | `alinkomerz` |
   | 3 | `gemastik2027` |

3. Setelah soal ketiga benar, service menampilkan flag umpan `agrihack{}`, lalu alert bahwa flag dicuri oleh stalker `@elgoryyy`. Ini menjadi petunjuk menuju tahap OSINT.

4. Buka akun Instagram publik `@elgoryyy`. Satu postingan memiliki caption panjang bertema pendakian gunung. Di sela kalimat terdapat 14 string aneh (potongan base64) yang muncul berurutan:

   ```
   aHR0c HM6Ly9k cml2ZS5nb 29nbGUuY2 9tL2RyaXZl L2Zvb GRlcnM
   vMWVWT1Zr a3FhYUJVe m42Vm1PTW RNSlpfZV pnam5GX0R 4P3VzcD1z aGFyaW5n
   ```

5. Gabungkan potongan dari atas ke bawah lalu Base64 decode:

   ```
   aHR0cHM6Ly9kcml2ZS5nb29nbGUuY29tL2RyaXZlL2ZvbGRlcnMvMWVWT1Zra3FhYUJVem42Vm1PTWRNSlpfZVpnam5GX0R4P3VzcD1zaGFyaW5n
   ```

   Hasilnya adalah link folder Google Drive:

   ```
   https://drive.google.com/drive/folders/1eVOVkkqaaBUzn6VmOMdMJZ_eZgjnF_Dx?usp=sharing
   ```

6. Buka folder. Isinya satu file teks:

   ```
   Nilai akhir sudah dicuri. Ini sisa yang tertinggal:

   agrihack{ejgix0_b0l_0s1vd_u1z_axqfha_vsnsq_btsn_kqdc_kmfyr_jjw}

   (yang asli ada di dalam kurung)
   ```

   Hanya teks di dalam kurung kurawal yang dienkripsi dengan Vigenere. Prefix `agrihack{` dibiarkan terbaca sehingga tidak menjadi known-plaintext gratis.

7. Cari key Vigenere di postingan yang sama. Di antara hashtag biasa (`#Mountain`, `#Sunset`, `#Nature`, `#Hiking`, `#Adventure`) ada satu hashtag yang janggal:

   ```
   #SyA9IGNzaXRlcmJhaWs
   ```

   Base64 decode (CyberChef: From Base64) menghasilkan `K = csiterbaik`, sehingga key Vigenere-nya adalah `csiterbaik` (10 huruf, a-z). Padding `=` pada akhir string sengaja dibuang oleh hashtag, dan CyberChef tetap bisa mendekodenya.

8. Dekripsi hanya bagian di dalam kurung. Jangan tempel seluruh `agrihack{...}` ke decoder, karena 8 huruf `agrihack` akan memajukan key dan hasilnya menjadi sampah. Angka dan `_` tidak memajukan key (perilaku sama dengan Vigenere Decode di CyberChef).

   Hasilnya `crypt0_k0k_0s1nt_s1h_semoga_nilai_ipbm_kita_semua_ijo`, dibungkus dengan `agrihack{...}`.

## Flag

agrihack{crypt0_k0k_0s1nt_s1h_semoga_nilai_ipbm_kita_semua_ijo}