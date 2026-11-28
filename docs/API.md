# Travora API

All endpoints are JSON, same-origin, cookie-authenticated (`travora_session`, HTTP-only). Writes from another origin are rejected. Inputs are validated with zod; errors are `{ "error": "...", "issues": [...] }`.

| Method + path | Who | Purpose |
|---|---|---|
| POST /api/auth/register | public | Create traveler or provider account (password 10+ chars, bcrypt). Emails in `ADMIN_EMAILS` become admins. |
| POST /api/auth/login, /logout | public / signed in | Session. Login is rate limited. |
| POST /api/lang | public | Set language cookie (`en`/`ar`). |
| GET, POST /api/bookings | traveler | List mine / request a booking. Availability is checked and decremented in one DB transaction. |
| PATCH /api/bookings/:id | owner or provider | `cancel`, `confirm`, `reject`. |
| POST /api/payments/:bookingId | traveler | Submit a bank-transfer reference. Does not mark paid. |
| POST /api/listings | provider (approved) | Create listing (goes to admin review). |
| PATCH /api/listings/:id | provider | Update price / close. |
| POST /api/listings/:id/availability | provider | Set capacity for a date range. |
| POST /api/listings/:id/image | provider | Upload PNG/JPEG/WebP (<= 2 MB, content sniffed). |
| POST /api/reviews, PATCH /api/reviews/:id | traveler / provider | Review (listing reviews need a confirmed booking) / public response. |
| POST /api/favorites | signed in | Toggle saved destination/listing. |
| GET, POST /api/itineraries, PATCH, DELETE /api/itineraries/:id | owner | Save, share (read-only link), delete. |
| POST /api/assistant, GET /api/assistant/status | signed in / public | Local-model assistant. Returns 503 with the reason when no model is running. |
| POST /api/reports | signed in | Report a review. |
| GET, POST /api/notifications | signed in | List / mark read. |
| POST /api/admin | admin | Providers, listings, users, reviews, reports, payment verification, site notice. |

Every state-changing action writes a row to `audit_logs` (visible in the admin dashboard).
