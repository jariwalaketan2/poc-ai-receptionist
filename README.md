# AI-Resepsjonisten — Voice AI Receptionist (POC)

Frontend-only Next.js app with a floating voice receptionist button.
Visitors talk to a bilingual (Norwegian Bokmål + English) Vapi assistant
that answers questions and books appointments directly into Google
Calendar — using Vapi's **native** calendar tool. No backend.

## How it works

```
Browser (this app)                                     Vapi cloud
──────────────────                                     ──────────
Landing page (?business=slug)
  └─ Mic button (components/VapiWidget.tsx)
       └─ vapi.start(ASSISTANT_ID, { variableValues:
            { businessCalendarId, businessName, ... } }) ──► WebRTC call
                                                              ├─ STT → GPT-4o → TTS
                                                              └─ native google.calendar.event.create
                                                                   └──► Google Calendar event
```

- The Vapi assistant's system prompt uses `{{businessCalendarId}}` (and can
  use `{{businessName}}`, `{{businessTimezone}}`, `{{defaultDurationMinutes}}`);
  `variableValues` fill these at call start, so one assistant serves many
  businesses with different calendars.
- Per-business config lives in `lib/businesses.ts`; the tenant is selected
  with `?business=<slug>` (try `/?business=bella-vista`).
- Everything shipped to the browser is non-secret: the Vapi **public** key is
  designed for client-side use, and calendar IDs are just email addresses.

## Prerequisites (Vapi side)

1. A Vapi assistant with a booking prompt that says
   `calendarId MUST be exactly: {{businessCalendarId}}`.
2. The Google Calendar integration connected in the Vapi dashboard, with the
   target calendar shared to it.
3. Your Vapi **public** key (Dashboard → Settings → API Keys).

## Run locally

```bash
cp .env.example .env.local   # fill in the three values
npm install
npm run dev                  # http://localhost:3000
```

### Environment variables (all browser-safe, inlined at build time)

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_VAPI_ASSISTANT_ID` | The Vapi assistant to call |
| `NEXT_PUBLIC_VAPI_PUBLIC_KEY` | Vapi public key (client-side by design) |
| `NEXT_PUBLIC_DEFAULT_CALENDAR_ID` | Calendar receiving bookings (businesses can override in `lib/businesses.ts`) |

Changing any of these requires a rebuild — `NEXT_PUBLIC_*` values are baked
into the bundle.

## Deploy (Vercel)

```bash
npx vercel link
npx vercel env add NEXT_PUBLIC_VAPI_ASSISTANT_ID
npx vercel env add NEXT_PUBLIC_VAPI_PUBLIC_KEY
npx vercel env add NEXT_PUBLIC_DEFAULT_CALENDAR_ID
npx vercel deploy --prod
```

## Onboarding a new business

1. Add an entry in `lib/businesses.ts` (slug, name, tagline, calendarId,
   timezone, default duration).
2. Share that Google Calendar with the Vapi Google Calendar integration.
3. Send the client their link: `https://yourapp.no/?business=<slug>`.

## Project structure

```
app/page.tsx              landing page (tenant via ?business=)
app/layout.tsx            fonts + metadata
components/VapiWidget.tsx floating voice-only call button
lib/businesses.ts         tenant registry
```

## Security notes

- The Vapi **private key** is not used anywhere in this app. Keep it out of
  the repo and rotate it if it has ever been shared in plaintext.
- For production, restrict the public key's allowed origins in the Vapi
  dashboard.

## Roadmap (post-POC)

- Custom tools backend for availability checks (prevents double-booking),
  Calendly/CRM integrations, and notifications — a working skeleton exists
  in git history (`/api/config`, `/api/token`, `/api/vapi/tools`).
- Real phone number (import a +47 number via Twilio/Telnyx into Vapi).
- Norwegian-tuned voice (e.g. ElevenLabs multilingual) and transcriber.
