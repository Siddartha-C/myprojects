# RIDDLEOTP AI — Full-Stack Hackathon Project

**Tagline:** Your fingers create the rhythm. Your rhythm unlocks the secret.

A responsive React + TypeScript frontend and Node.js + Express backend implementing the three Dumbathon constraints:

- **Element:** Resend OTP button
- **Input:** Rhythm tapping — more taps produce higher progress
- **Annoyance:** System-generated status and error messages are phrased as riddles

This is a runnable educational demo. It is not a production authentication service.

## Included

- Cinematic responsive landing page and cyberpunk dashboard
- Authentication session creation and demo OTP verification
- Four-tap rhythm interaction with 25% progress per tap
- One-time, server-issued rhythm challenge bound to a session
- Server-side challenge expiry, replay checks, timing checks, cooldown and resend limits
- Intentionally disabled conventional Resend OTP button (no handler, no API request)
- Riddle communication layer
- Event-derived analytics and activity timeline
- Rhythm lab, innovation page, success screen
- 8-slide PowerPoint presentation
- Windows and macOS/Linux startup scripts

## Requirements

- Node.js 18 or newer
- npm 9 or newer
- VS Code (recommended)

## Quick start — two terminals

### 1. Backend

```bash
cd server
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```

API runs at `http://localhost:4000`. Check `http://localhost:4000/api/health`.

### 2. Frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to the backend.

### One-command startup

- Windows: double-click `start-windows.bat` (starts both services in separate terminal windows).
- macOS/Linux: run `chmod +x start-macos-linux.sh && ./start-macos-linux.sh`.

## Judge demo walkthrough

1. Open the landing page and enter the Authentication page.
2. Enter any 10-digit demo phone number, for example `9876543210`.
3. Select **Send Initial Demo OTP**. No SMS is sent.
4. The demo panel displays the simulated OTP: **246810** (configurable in `server/.env`).
5. Click the conventional **Resend OTP** control. It is disabled and intentionally has no click handler.
6. Select **Arm Rhythm Engine** and tap the central core four times.
7. Watch progress increase by 25%, 50%, 75%, and 100%. The server validates the challenge before approving the simulated resend.
8. Enter `246810` and select Verify.
9. Open Live Analytics to see backend event-derived counts.

## Project structure

```text
RIDDLEOTP_AI_Project/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── .env.example
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       └── styles.css
├── server/
│   ├── package.json
│   ├── .env.example
│   └── src/index.js
├── docs/ARCHITECTURE.md
├── RIDDLEOTP_AI_8_Slide_Presentation.pptx
├── start-windows.bat
├── start-macos-linux.sh
└── README.md
```

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Service health and demo mode |
| POST | `/api/auth/start` | Create a demo session and issue initial simulated OTP |
| POST | `/api/rhythm/challenge` | Issue a one-time challenge for a session |
| POST | `/api/rhythm/resend` | Validate rhythm and simulate OTP resend |
| POST | `/api/auth/verify` | Verify the submitted demo OTP |
| GET | `/api/analytics` | Return metrics calculated from backend events |

## Environment settings

See `server/.env.example`. `DEMO_OTP` defaults to `246810`; `OTP_TTL_SECONDS`, `RHYTHM_CHALLENGE_TTL_SECONDS`, and `RESEND_COOLDOWN_SECONDS` control demo expiry and cooldown.

## Important limitations and production checklist

- Demo OTP is fixed and intentionally visible in the UI. Do not use this mode for real users.
- Sessions, challenges and analytics are stored in process memory and reset when the server restarts. Add a persistent database for deployment.
- For production, integrate an SMS provider or provider-managed OTP verification, use secure HTTP-only cookies, HTTPS, CSRF protection, per-phone and per-IP abuse limits, persistent audit storage, monitoring and privacy controls.
- Use a cryptographically secure OTP lifecycle and avoid exposing OTP values to clients.
- Rhythm timing is an interaction challenge, not a biometric factor and not proof of human identity.
- Riddle text is presentation only; it never determines authentication decisions.
- The app currently supports a demo flow; SMS delivery, real user accounts and production database persistence are not configured.

## Build check

```bash
cd client && npm install && npm run build
```

## License

Hackathon/educational starter. Add your team's preferred license before public redistribution.
