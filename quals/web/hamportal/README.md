# HamPORTAL

**Category:** Web Exploitation · **Flag format:** `agrihack{...}`

## Description (players)

HamPORTAL, portal kampus buat ngurus KRS, biodata, sama lapor-lapor ke admin.
Katanya aman. Coba aja buktiin.

Login demo:

```text
Username: curiousjalvin
Password: aduhenakbanget!
```

## Solve

Full walkthrough: [solve.md](solve.md)

1. Sign in. Find where input comes back on the page unescaped.
2. The admin opens same-origin `/search` links sent through the report form.
3. Have the admin's session read the admin-only endpoint and send it to you.
4. Watch the audit panel. Decode what lands there.

## Run

```bash
docker build -t hamportal .
docker run -d --name hamportal --cap-add=SYS_ADMIN -p 32000:3000 \
  -e FLAG='agrihack{...}' -e PUBLIC_ORIGIN='http://<host>:32000' hamportal
```

`npm test` runs the suite (needs a local Chrome/Chromium).
