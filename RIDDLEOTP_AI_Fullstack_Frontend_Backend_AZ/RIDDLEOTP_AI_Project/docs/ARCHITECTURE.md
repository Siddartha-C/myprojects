# RIDDLEOTP AI — Architecture

## Components

- **Client:** React, TypeScript, Vite, Framer Motion, Recharts, Lucide icons.
- **API:** Node.js, Express, Zod validation, Helmet security headers, express-rate-limit.
- **Demo state:** In-memory Maps and event list. Restarting the server clears all demo state.

## Authentication and rhythm sequence

1. Client submits a 10-digit demo phone number to `POST /api/auth/start`.
2. Server creates a random session ID, stores an OTP hash, expiry, counters and verification state.
3. Client requests a one-time challenge from `POST /api/rhythm/challenge`. The challenge is bound to the session.
4. Client captures four tap timestamps and sends elapsed offsets to `POST /api/rhythm/resend`.
5. Server checks session/challenge ownership, challenge expiry, replay state, tap count/order/timing, resend cooldown, verification state and resend limit.
6. Only after server validation does the server simulate a resend and log an event.
7. Client submits the demo OTP to `POST /api/auth/verify`; the server compares hashes and enforces expiry and failed-attempt limits.
8. Analytics are calculated from backend events, not randomly generated.

## Security boundary

The browser is untrusted. A displayed progress ring is only a user experience element; the backend independently validates the challenge. The conventional resend button is disabled and has no handler. The rhythm route is the only resend route used by the UI.

## Known demo limitations

- In-memory storage is volatile and unsuitable for multi-instance deployment.
- Demo OTP is fixed/configurable and visible to the browser by design.
- CORS is permissive for local development. Restrict origins before deployment.
- Rate limiting is a simple process-local API limit, not a distributed abuse-control system.
- Timing-based rhythm is not a biometric or authentication factor.

## Production hardening

Use a real OTP provider, persistent database/Redis, provider-managed verification or secure OTP hashing, session cookies, CSRF protection, strict CORS, distributed rate limits, per-account throttling, audit retention, observability, HTTPS and privacy review.
