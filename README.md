<p align="center"><img src="public/icon.svg" width="96" alt="Travora"/></p>

# Travora

Travel discovery, trip planning and provider bookings. Next.js + TypeScript + Tailwind, SQLite, self-hosted auth, OpenStreetMap, optional local AI (Ollama). English and Arabic (RTL).

- Discovery: 12 destinations with attractions, culture, best season, map, filters, reviews.
- Trip planner: pick destination, dates, interests, add and reorder attractions per day, map route, straight-line distance estimates, save and share (read-only link).
- Booking: registered providers publish listings and set availability; travelers send booking requests (availability checked transactionally); provider confirms; cancellation policy and refund workflow; payments are cash on arrival or manual bank transfer verified by an admin. Gateway adapter interface for your own merchant account.
- Dashboards: traveler account, provider (listings, availability, bookings, reviews), admin (providers, listings, payments, users, reports, reviews, audit log, site notice).
- AI assistant on a local open model. If no model runs it says so instead of faking answers.
- Honest data: prices and availability are provider-entered and labelled as not verified; seeded listings are marked DEMO.

See [LOCAL_SETUP.md](LOCAL_SETUP.md), [FREE_SERVICES.md](FREE_SERVICES.md), [docs/API.md](docs/API.md). License: MIT.
