# Architecture and demo logic

## Flow
1. Browser sends phone number to `POST /api/auth/start`.
2. Server creates a short-lived demo session and stores a hash of the demo OTP.
3. Browser asks for a one-time rhythm challenge.
4. Server issues a challenge ID bound to the session.
5. User taps four times. The client submits elapsed tap offsets, not a frontend progress claim.
6. Server validates challenge ownership, expiry, replay state, tap count, ordering, session status and cooldown.
7. Server simulates resend and updates event telemetry.
8. User verifies the demo OTP through the backend.

## Trust boundaries
- Frontend is untrusted.
- OTP comparison occurs on the server.
- Rhythm challenge ownership and one-time use are checked on the server.
- Analytics are derived from backend events.
- The demo uses in-memory maps; restarting the server clears sessions and events.

## Production hardening
Use persistent storage, provider-managed OTP, secure session cookies, HTTPS, CSRF protection, per-phone and per-IP limits, audit retention policies, abuse monitoring, secrets management, and privacy/legal review. Do not treat rhythm timing as proof of human identity.
