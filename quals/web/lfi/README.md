# lfi

**Author:** ardhani

## Deskripsi

Situs dokumentasi kecil yang memuat halaman berdasarkan parameter `page`. Parameter itu langsung dimasukkan ke `include`.

## Flag

`agrihack{easy_local_file_inclusion}`

## Hint

`pageview.php?page=header.php` memuat file dari disk. Coba arahkan ke file yang ada di luar direktori web.

## Deploy

```bash
docker compose up -d --build
```

Port: `32003`.
