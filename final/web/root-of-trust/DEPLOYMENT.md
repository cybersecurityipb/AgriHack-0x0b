# ROOT OF TRUST — deployment package

Semua source challenge, konfigurasi deployment, panduan organizer, dan solver tersedia di folder ini.

- Challenge URL: https://chall.agrihack.my.id:32407
- Challenge CTFd: flag statis, case-sensitive; progres vault bersifat per-session.
- Operator login: `operator.kestrel` / `Greenhouse#2026`

## Deploy

Jalankan dari folder ini:

```sh
cp .env.example .env
docker compose up --build -d
```

`SESSION_SECRET` boleh dibiarkan kosong; aplikasi membuat kunci acak saat boot. Setiap login mendapat cookie session acak dan workspace SQLite tersendiri, termasuk status vault. Peserta yang menggunakan akun sama tidak berbagi state. Port host default `32407`; sesuaikan proxy agar URL challenge mengarah ke service ini.

## Solver organizer

```sh
python solver.py
# atau URL lain:
python solver.py https://chall.agrihack.my.id:32407
```

Solver mengautentikasi, mengambil sequence probe, mengirim manifest dengan duplicate keys untuk mengeksploitasi perbedaan parser validator/processor, meminta harvest GH-07, lalu mengambil flag dari vault.

## Isi

`src/`, `public/`, `database/`, `docs/`, dan `examples/` adalah aplikasi peserta. `organizer/` menyimpan regression checks internal. `dist/root-of-trust.zip` adalah lampiran source untuk CTFd; zip tidak menyertakan `.env`, database runtime, atau `node_modules`.
