# AI-Resepsjonisten — Voice AI Receptionist (POC)

Frontend-only Next.js app with a floating voice receptionist button.
Visitors talk to a bilingual (Norwegian Bokmål + English) Vapi assistant
that books appointments directly into Google Calendar.

## What this POC delivers

- Voice widget embedded on a landing page (browser mic, no phone number needed)
- Bilingual conversation — Norwegian Bokmål and English, switches automatically
- Collects: date, time, service/type, name, phone, email (optional)
- Books into Google Calendar via Vapi's native tool
- Sends a calendar email invite to the customer (when email is provided)
- Per-business calendar routing — one deployment, multiple businesses via `?business=<slug>`
- No backend, no webhook server

## How it works

```
Browser (this app)                                     Vapi cloud
──────────────────                                     ──────────
Landing page (?business=slug)
  └─ Mic button
       └─ vapi.start(ASSISTANT_ID, { variableValues:
            { businessCalendarId, businessName, ... } }) ──► WebRTC call
                                                              ├─ STT → GPT-4o → TTS
                                                              └─ native google.calendar.event.create
                                                                   └──► Google Calendar event
                                                                         + email invite to customer
```

## Run locally

```bash
cp .env.example .env.local   # fill in the three values
npm install
npm run dev                  # http://localhost:3000
```

### Environment variables

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_VAPI_ASSISTANT_ID` | The Vapi assistant ID |
| `NEXT_PUBLIC_VAPI_PUBLIC_KEY` | Vapi public key |
| `NEXT_PUBLIC_DEFAULT_CALENDAR_ID` | Google Calendar email for bookings |

All three are browser-safe and baked into the bundle at build time —
changing them requires a rebuild.

## Deploy (Vercel)

```bash
vercel link
vercel env add NEXT_PUBLIC_VAPI_ASSISTANT_ID
vercel env add NEXT_PUBLIC_VAPI_PUBLIC_KEY
vercel env add NEXT_PUBLIC_DEFAULT_CALENDAR_ID
vercel deploy --prod
```

## Onboarding a new business

1. Add an entry in `lib/businesses.ts` (slug, name, tagline, calendarId, timezone, duration).
2. Share that Google Calendar with the Vapi integration.
3. Give the client their URL: `https://yourapp.no/?business=<slug>`.

## Project structure

```
app/page.tsx              landing page
components/VapiWidget.tsx floating voice button
lib/businesses.ts         per-business config
.env.example              env variable template
```

## Vapi assistant setup (required once)

1. Connect Google Calendar: Vapi Dashboard → Integrations → Google Calendar
2. Attach only one tool — `google.calendar.event.create` (function name: `book_google_calendar`)
3. In the system prompt, use these exact field names:

```
calendarId MUST be exactly: {{businessCalendarId}}
start and end: ISO-8601 with Europe/Oslo offset — e.g. 2026-06-11T18:30:00+02:00
summary: "Booking: {serviceType} – {customerName}"
description: phone number, email if provided, notes
```

> Do not use `startDateTime`, `endDateTime`, `notes`, or `timeZone` — the native
> tool only accepts `start`, `end`, `summary`, `description`, `calendarId`.

## Security notes

- The Vapi **private key** is not used in this app — never commit it.
- Restrict the public key's allowed origins in the Vapi dashboard before going live.

## Future options (not in this POC)

- Inbound phone calls via a real +47 number (Twilio/Telnyx → Vapi)
- Availability checking before booking (prevents double-bookings)
- CRM sync after booking (HubSpot, Pipedrive, etc.)
- SMS/email notifications to the business owner
- Self-service onboarding UI for new clients
