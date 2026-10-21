# mau's blog

**Category:** Web Exploitation · **Flag format:** `agrihack{...}`

## Description (players)

blog temen. keliatannya biasa aja sih.

## Solve

Full walkthrough: [solve.md](solve.md)

1. `GET /api/project?file=../private/archivist-note.txt`
2. Read what the note names. Go there.
3. `POST /api/archive/unlock` with what you found there.
4. Open what that unseals and follow it in.
5. Finish what it opens. The server times you.

## Run

```bash
docker build -t mausblog .
docker run -d --name mausblog -p 32001:3200 \
  -e FLAG='agrihack{...}' -e PUBLIC_ORIGIN='http://<host>:32001' mausblog
```

`npm test` runs the suite.
