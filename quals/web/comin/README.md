# comin

**Author:** ardhani

## Deskripsi

Layanan ping menerima input `ip` dari pengguna. Input tersebut langsung dimasukkan ke `shell_exec` tanpa validasi.

## Flag

`agrihack{c0mm4nd_1nj3ct10n_1s_34sy_d3kkk}`

## Hint

Coba kirim `8.8.8.8; id`. Perintah setelah `;` akan ikut dijalankan. Flag ada di `/flag`.

## Deploy

```bash
docker compose up -d --build
```

Port: `32004`.
