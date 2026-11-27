# ROOT OF TRUST

> *"When the system trusts the wrong root, everything can be harvested."*

**Agrihack 2026 · Final Technical Challenge**

ROOT OF TRUST is the central greenhouse management system of **Verdant Dynamics**, a company building autonomous agricultural technology. It manages cultivation plots, environmental probes, soil moisture, soil pH, nutrient monitoring, telemetry synchronisation, harvest decisions and the **Secure Harvest Vault**.

You have been issued a night-shift operator account. Explore the platform, work out how its internal components talk to each other, and unlock the Secure Harvest Vault.

This is a **whitebox** challenge: the complete source of the deployed application is in this archive.

---

## Operator credentials

| Field    | Value              |
|----------|--------------------|
| Username | `operator.kestrel` |
| Password | `Greenhouse#2026`  |

Each sign-in gets its own **private workspace**, so other participants cannot see or affect your progress. Use **Reset workspace** (top bar) or `POST /api/workspace/reset` to return to the facility baseline. Signing out throws the workspace away.

## Objective

Unlock the **Secure Harvest Vault** (`/vault`). Once open, it shows a secret in the format `agrihack{...}`. Submit that secret to CTFd.

The archive comes with a placeholder flag. The real flag exists only on the competition server.

---

## Running locally

Requirements: **Node.js ≥ 22.13** (uses the built-in `node:sqlite` module, so nothing needs native compilation).

```bash
cp .env.example .env
npm install
npm start
# → http://localhost:3000
```

Rebuild the database from scratch:

```bash
npm run reset
```

### Docker

```bash
docker build -t root-of-trust .
docker run --rm -p 3000:3000 -e FLAG='agrihack{local_test}' -e SESSION_SECRET=dev root-of-trust
```

---

## Project layout

```
root-of-trust/
├── public/                     Frontend (HTML, CSS, vanilla JS)
│   ├── login.html  dashboard.html  plots.html  telemetry.html
│   ├── manifests.html  harvest.html  docs.html  vault.html
│   ├── css/style.css
│   └── js/app.js, js/login.js, js/pages/*.js
├── src/
│   ├── app.js                  Express bootstrap + routing
│   ├── database.js             SQLite access, workspace provisioning
│   ├── middleware.js           Sessions, auth guards, headers
│   ├── routes/                 auth, plots, telemetry, harvest (+ vault, system)
│   └── services/
│       ├── manifest-validator.js
│       ├── telemetry-processor.js
│       └── harvest-service.js
├── database/init.sql           Schema + facility template data
├── docs/API.md                 Internal API reference
├── examples/                   Sample manifests
├── Dockerfile
├── .env.example
└── package.json
```

## Documentation

* **In-app:** *System Documentation* page (`/docs`)
* **API reference:** [`docs/API.md`](docs/API.md)
* **Sample manifests:** [`examples/`](examples/)

## Rules of engagement

* Only the challenge application is in scope. Do not attack the CTFd platform, the hosting infrastructure or other participants.
* Automated brute force is neither necessary nor allowed. Login and import endpoints are rate limited.
* Everything you need is in the source code.

Good luck, operator.
