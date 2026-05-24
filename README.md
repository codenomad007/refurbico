# Refurbico

India’s trusted marketplace for refurbished and pre-owned goods, with two ways to transact:
- Direct buyer/seller chat (classifieds-style)
- Refurbico Assured (inspection, payment protection, delivery) — Pune-first (MVP)

## Dev setup

1) Copy env

```bash
cp .env.example .env
```

2) Install deps

```bash
npm install
```

3) Create DB + run migrations

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

4) Start dev server (Next + API on same port)

```bash
npm run dev
```

Open `http://localhost:3000`.

## Scripts
- `npm run dev`: runs Node server + Next on one port
- `npm run build`: builds Next and bundles server to `dist/`
- `npm run start`: runs production server from `dist/`

# refurbico
