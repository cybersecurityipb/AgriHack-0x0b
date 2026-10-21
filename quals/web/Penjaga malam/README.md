# Nama Soal

Penjaga Malam

## Deskripsi Soal

Kamu lagi jaga malam di ruang kontrol sebuah fasilitas keamanan tinggi.
Semua kelihatan normal - kamera nyala, pintu terkunci, sistem stabil.
Tapi kalau kamu jeli meriksa gimana sistem ini ngobrol sama server-nya,
bakal ketemu sesuatu yang harusnya gak ada di sana.

Cari flag-nya.

Akses:

```
Operator ID:  operator
Access Code:  N1ghtShift#2026
```

## Author

Karyzrus

## Flag

```
agrihack{1n1_pul4_w01_l4h_m4l4h_r3us3_f1n4l_h3kt0d_j1r_wkwkwk_t4p1_g4p4p4_l4h_s0rry_y4_4uth0r_ny4_g1_f0kus_U4S_b14r_IP_ny4_n41k_m3l4ng1t}
```

## Hint

1. Cek tab Network pas buka halaman Cameras — ada koneksi WebSocket, liat format pesan JSON-nya.
2. `/api/cameras` cuma nampilin id 1-6. Coba kirim id lain lewat WebSocket, gak cuma dari yang ada di UI.
3. Command di maintenance console dieksekusi lewat shell tanpa filter — coba selipin `;` atau `&&`.
4. Cari file yang permission-nya ketat, terus cari binary yang punya SUID bit buat baca file itu.


