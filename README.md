# AI-Resepsjonisten — Voice AI Receptionist (POC)

Frontend-only Next.js app with a floating voice receptionist button.
Visitors talk to a bilingual (Norwegian Bokmål + English) Vapi assistant
that answers questions and books appointments directly into Google
Calendar — using Vapi's **native** `google.calendar.event.create` tool.
No backend, no webhook server.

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
                                                                         + email invite to customer
```

- `variableValues` are injected at call start and fill `{{template}}` slots
  in the assistant's system prompt (e.g. `{{businessCalendarId}}`), so one
  assistant serves many businesses with different calendars.
- Per-business config lives in `lib/businesses.ts`; the tenant is selected
  with `?business=<slug>` (try `/?business=bella-vista`).
- Everything shipped to the browser is non-secret: the Vapi **public** key is
  designed for client-side use, and calendar IDs are just email addresses.

## Vapi assistant configuration

### Tool

Only one tool is attached to the assistant:

| Field | Value |
|---|---|
| Type | `google.calendar.event.create` |
| Function name | `book_google_calendar` |

No webhook tools. Any previously attached webhook tools (e.g. pointing at
`https://example.com/vapi/tools`) must be removed — they cause 405 errors
since there is no backend to receive them.

### Tool schema fields

The native tool expects these exact field names:

| Field | Example |
|---|---|
| `calendarId` | `{{businessCalendarId}}` |
| `start` | `2026-06-11T18:30:00+02:00` (ISO-8601, Oslo offset) |
| `end` | start + duration, same format |
| `summary` | `Booking: Klipp – Ketan Jariwala` |
| `description` | customer phone, email, notes |

> **Important:** the prompt must use `start`/`end`/`description` — **not**
> `startDateTime`/`endDateTime`/`notes`/`timeZone`. Wrong field names cause
> silent booking failures.

### Required prompt lines

```
calendarId MUST be exactly: {{businessCalendarId}}
Default timezone: Europe/Oslo
Default booking duration: {{defaultDurationMinutes}} minutes
start and end MUST be ISO-8601 with timezone offset, e.g. 2026-06-11T18:30:00+02:00
summary format: "Booking: {serviceType} – {customerName}"
description: include phone number, email if provided, and any notes
```

### Booking flow (what the assistant collects)

1. Date
2. Time
3. Service / type (and party size for restaurants)
4. Name
5. Phone number
6. Email *(optional — included in calendar invite so customer receives confirmation)*
7. Confirm all details → call `book_google_calendar`
8. Read back confirmation with date and time

### Calendar integration

Connect Google Calendar under Vapi Dashboard → Integrations → Google Calendar.
The target calendar must be shared with that connection, or bookings will fail
silently.

## Prerequisites checklist

- [ ] Google Calendar integration connected in Vapi dashboard
- [ ] Target calendar shared with the Vapi integration
- [ ] Assistant prompt uses `start`/`end`/`description` (not `startDateTime` etc.)
- [ ] Only the native `book_google_calendar` tool attached (no webhook tools)
- [ ] `calendarId MUST be exactly: {{businessCalendarId}}` in the prompt

## Run locally

```bash
cp .env.example .env.local   # fill in the three values
npm install
npm run dev                  # http://localhost:3000
```

### Environment variables

All three are browser-safe and baked into the bundle at build time —
changing them requires a rebuild/redeploy.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_VAPI_ASSISTANT_ID` | The Vapi assistant to call |
| `NEXT_PUBLIC_VAPI_PUBLIC_KEY` | Vapi public key (client-side by design) |
| `NEXT_PUBLIC_DEFAULT_CALENDAR_ID` | Default calendar email for bookings |

## Deploy (Vercel)

```bash
vercel link
vercel env add NEXT_PUBLIC_VAPI_ASSISTANT_ID
vercel env add NEXT_PUBLIC_VAPI_PUBLIC_KEY
vercel env add NEXT_PUBLIC_DEFAULT_CALENDAR_ID
vercel deploy --prod
```

## Onboarding a new business

1. Add an entry in `lib/businesses.ts` (slug, name, tagline, calendarId,
   timezone, default duration).
2. Share that Google Calendar with the Vapi integration.
3. Send the client their URL: `https://yourapp.no/?business=<slug>`.

No code deploy needed — a new calendar per business is just a new env var or
a new entry in `lib/businesses.ts`.

## Project structure

```
app/page.tsx              landing page (tenant via ?business=)
app/layout.tsx            fonts + metadata
components/VapiWidget.tsx floating voice-only call button
lib/businesses.ts         tenant registry
.env.example              env variable template
```

## Security notes

- The Vapi **private key** is not used anywhere in this app — keep it out of
  the repo. Rotate it if it was ever shared in plaintext.
- For production, restrict the public key's allowed origins in the Vapi
  dashboard (Settings → API Keys).

## Roadmap (post-POC)

- **Availability checks** — custom tools backend to query the calendar before
  booking, preventing double-bookings. A skeleton exists in git history
  (`/api/config`, `/api/token`, `/api/vapi/tools`).
- **Real Norwegian phone number** — import a +47 number via Twilio/Telnyx
  into Vapi for inbound phone calls.
- **Norwegian-tuned voice** — ElevenLabs multilingual or similar for more
  natural Bokmål pronunciation.
- **CRM sync** — post-booking webhook to write customer data into HubSpot,
  Pipedrive, etc.
- **Multi-tenant admin UI** — self-service onboarding so businesses configure
  themselves without a code change.
