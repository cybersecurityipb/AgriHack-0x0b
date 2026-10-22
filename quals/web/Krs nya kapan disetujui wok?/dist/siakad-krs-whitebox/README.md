# SIAKAD KRS — White-box source

Arsip ini berisi source aplikasi challenge untuk dianalisis secara lokal.

## Menjalankan aplikasi

Butuh Node.js 22 atau Docker. Jangan gunakan flag event; buat flag pengujian
sendiri melalui environment variable.

Contoh dengan Docker Compose:

```sh
FLAG='agrihack{local_test_flag}' docker compose up --build
```

Lalu buka `http://127.0.0.1:18080`.

Kredensial akun uji tercantum di `credentials.txt`.

File ini sengaja tidak memuat flag kompetisi. Flag pada instance event dapat
berbeda dari flag pengujian lokal.
