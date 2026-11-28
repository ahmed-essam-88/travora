# Free services and dependencies

Nothing in Travora needs a paid service, a credit card, or an API key to run.

| Dependency | Used for | Cost / card | Limits and risks | Replacement |
|---|---|---|---|---|
| Next.js, React, Tailwind CSS, Lucide-style inline icons | UI | Free, MIT | none | none needed |
| SQLite via better-sqlite3 | Database (default) | Free, MIT | Single server; on serverless hosts the disk is ephemeral | PostgreSQL: the schema in `migrations/` is plain SQL; see LOCAL_SETUP.md |
| bcryptjs, zod | Password hashing, validation | Free, MIT | none | Argon2id (`argon2` package) |
| Leaflet + OpenStreetMap tiles | Maps | Free, no key, no card | OSM's public tile servers have a [usage policy](https://operations.osmfoundation.org/policies/tiles/): fine for small sites, not heavy commercial traffic | Self-host tiles, or any tile server via `MapView.tsx` |
| Wikipedia REST API (Wikimedia Commons images) | Destination photos | Free, no key | Network call at render time; images have their own free licences (credit is shown and linked). Rate limits apply. Falls back to a gradient when offline | Upload your own photos |
| Ollama + open models (e.g. llama3.2:3b) | AI assistant | Free (runs on your own machine) | Needs RAM (about 4 GB for the 3B model) and CPU/GPU. If it is not running, the assistant says so and does not fake answers | Any model Ollama supports (`OLLAMA_MODEL`) |
| Vercel Hobby (optional demo hosting) | Public demo only | Free, no card | **Hobby plan is for non-commercial, personal use only.** Serverless disk is ephemeral, so the demo database resets. Not suitable for real bookings or revenue | Self-host (any VPS or your own PC), or a host that allows commercial use |
| GitHub (source hosting) | Code | Free | none | any Git host |

## Payments and fees
- Cash on arrival and manual bank transfer cost nothing. An admin verifies each payment by hand.
- A real online gateway is **not bundled**. Every gateway charges per-transaction processing fees (not a subscription) and needs your own merchant account. Add one through the `GatewayAdapter` interface in `lib/payments.ts`. Never mark a payment paid without the gateway's signed confirmation.
- The app never stores card numbers or CVV.

## Email
Notifications are in-app. Email is not enabled by default because free email providers need an account. Email verification is therefore optional (off).

## Persistent live data: Turso (free tier, no card)
The Vercel demo stores data in a free Turso database (SQLite over HTTPS) when `TURSO_URL` and `TURSO_TOKEN` are set. Without them the app uses a local SQLite file, which is what you want for real self-hosting. Load the schema and sample data once with `TURSO_URL=... TURSO_TOKEN=... DEMO_AUTOSEED=1 npx tsx scripts/remote-setup.ts`.
Limits: the remote adapter runs each statement as its own HTTPS call, so multi-statement transactions are not atomic there (the overbooking check still runs, but two simultaneous bookings could race). Turso's free tier has storage and row-read quotas; check turso.tech/pricing. This is a demo database with sample data: do not store real personal data in it.
