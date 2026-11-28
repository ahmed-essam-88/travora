# Run Travora locally, with no paid service

Requirements: Node.js 20+ and npm. (Optional: Ollama for the AI assistant.)

```bash
git clone https://github.com/ahmed-essam-88/travora.git && cd travora
npm install
cp .env.example .env.local     # edit values; never commit this file
npm run migrate                # creates data/travora.db
ADMIN_EMAIL=you@example.com npm run seed   # destinations + attractions + clearly labelled DEMO listings
npm run build && npm start     # http://localhost:3000
```

`npm run seed` prints a one-time random admin password if `ADMIN_PASSWORD` is not set. Set `SEED_DEMO=0` to skip the sample DEMO listings.

## Admin accounts
- Put emails in `ADMIN_EMAILS` (comma separated, server environment only). Anyone who registers or signs in with such an email becomes an administrator, so only list addresses you control, and register them yourself first.
- Or use `ADMIN_EMAIL` + `npm run seed` to create one directly.

## AI assistant (optional, local)
1. Install Ollama from https://ollama.com (Windows, macOS, Linux).
2. `ollama pull llama3.2:3b` (about 2 GB download, about 4 GB RAM; CPU works, a GPU is used automatically when available).
3. Keep Ollama running. The `/assistant` page shows the live status. To use another model set `OLLAMA_MODEL`.

## Payments (owner-controlled)
Set `OWNER_BUSINESS_NAME`, `OWNER_BANK_INSTRUCTIONS` and `OWNER_CURRENCY` in `.env.local`. Travelers who choose bank transfer see exactly these instructions, so money goes to your account. In the admin dashboard you mark a payment "verified" only after you see it in your bank.

## Tests and audit
```bash
npm test                 # unit/integration tests (auth, bookings, availability, refunds, schema)
npm run typecheck
./scripts/audit.sh       # fails on paid SDKs, lists every external host the code can contact
```

## Switching to PostgreSQL
The migrations are plain SQL. For PostgreSQL, replace `lib/db.ts` with a `pg` pool, change `INTEGER PRIMARY KEY AUTOINCREMENT` to `GENERATED ALWAYS AS IDENTITY`, `datetime('now')` to `now()`, and run the files in `migrations/` in order.

## Backup and restore
```bash
# backup (safe while running, SQLite WAL)
sqlite3 data/travora.db ".backup 'backup-$(date +%F).db'"   # or copy the whole data/ folder while stopped
cp -r uploads uploads-backup-$(date +%F)
# restore: stop the app, copy the backup over data/travora.db, restore uploads/, start the app
```

## Deployment
Any VPS or PC that runs Node: `npm run build && npm start` behind HTTPS (Caddy or nginx), set `COOKIE_SECURE=1`, keep `data/` and `uploads/` on persistent disk and back them up. Do not use a serverless host for real bookings (ephemeral disk).

## What is real and what is demo
- Real: accounts, roles, bookings with transactional availability, payments workflow, reviews, itineraries, admin tools, audit log, uploads.
- Demo: the seeded provider and listings (flagged DEMO). Prices and availability on them are placeholders. Real prices and availability only come from providers who register and enter them; Travora does not verify them and never shows them as verified.
- Not included: live flight/hotel inventory from commercial booking APIs (they need paid or approved partner accounts), online card payments, email delivery, real-time weather.
