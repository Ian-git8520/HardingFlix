# HardingFlix

HardingFlix is a full-stack streaming platform with:

- Animated landing/auth/dashboard/movie pages
- Auth with hashed passwords
- TMDB-powered movie discovery (large catalog, genre filters, search, pagination)
- Real payment provider wiring for M-Pesa Daraja, Stripe, and PayPal
- Automatic demo fallback payments when provider keys are missing (`ALLOW_DEMO_PAYMENTS=true`)

## Legal

- This is an original product and not a direct copy of Netflix brand/assets/code.

## Setup

1. Install Node.js 18+.
2. Copy env template:

```bash
copy .env.example .env
```

3. Fill real credentials in `.env`.
   - Or keep `ALLOW_DEMO_PAYMENTS=true` for a fully working demo checkout without live keys.
4. Run:

```bash
npm install
npm run dev
```

5. Open `http://localhost:5050` (or your configured `PORT`).

## Real Integrations

### TMDB

- Add `TMDB_API_KEY`.
- Dashboard and landing then consume TMDB endpoints (search/discover + genres + details).

### Stripe (Card + Apple Pay)

- Add `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY`.
- Checkout uses Stripe Payment Element via PaymentIntent API.
- Apple Pay appears automatically on supported browsers/devices and verified domain setup.

### PayPal

- Add `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`.
- Uses create-order and capture flow.

### M-Pesa Daraja

- Add `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`, `MPESA_CALLBACK_URL`.
- STK push endpoint: `/api/payments/mpesa/stk-push`
- Callback endpoint: `/api/payments/mpesa/callback`

## Receiver Note

- M-Pesa receipts are processed using your configured Daraja shortcode/paybill setup.
- `RECEIVER_MPESA=+254700455058` is stored in app metadata/records.
- For non-M-Pesa rails (Stripe/PayPal), settlement follows your Stripe/PayPal merchant account, not direct M-Pesa payout.

## API Endpoints

- `GET /api/health`
- `GET /api/movies?page=1&genre=28&query=batman`
- `GET /api/movies/genres`
- `GET /api/movies/:id`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/me`
- `GET /api/payments/config`
- `POST /api/payments/stripe/intent`
- `POST /api/payments/stripe/confirm`
- `POST /api/payments/paypal/create-order`
- `POST /api/payments/paypal/capture`
- `POST /api/payments/mpesa/stk-push`
- `POST /api/payments/mpesa/callback`

## Security Baseline Included

- PBKDF2 password hashing + per-user salt
- Signed bearer token auth
- Request validation
- Path traversal protection for static serving

## Production Hardening (Recommended)

- Move users/transactions to PostgreSQL
- Add webhook signature verification for Stripe/PayPal
- Add idempotency keys + retry-safe transaction state machine
- Add rate limits and bot detection
- Use HTTPS and secure cookie sessions
- Add audit logs/alerts
