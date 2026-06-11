/**
 * Per-business (tenant) configuration — fully client-side.
 *
 * Onboarding a new business = adding one entry here. Calendar IDs are just
 * email addresses (not secrets), so they are safe to ship in the bundle.
 */
export interface BusinessConfig {
  slug: string;
  displayName: string;
  /** Short blurb shown on the landing page. */
  tagline: string;
  /** Google Calendar that receives this business's bookings. */
  calendarId: string;
  /** IANA timezone used for bookings. */
  timezone: string;
  defaultDurationMinutes: number;
}

// Set in .env.local / Vercel env. NEXT_PUBLIC_* is inlined at build time,
// so changing the calendar requires a rebuild. Individual businesses can
// still override `calendarId` per entry below.
const POC_CALENDAR = process.env.NEXT_PUBLIC_DEFAULT_CALENDAR_ID ?? "";

export const DEFAULT_SLUG = "demo";

const BUSINESSES: Record<string, BusinessConfig> = {
  demo: {
    slug: "demo",
    displayName: "AI-Resepsjonisten",
    tagline:
      "Din digitale resepsjonist — døgnåpen booking på norsk og engelsk. Your 24/7 voice receptionist.",
    calendarId: POC_CALENDAR,
    timezone: "Europe/Oslo",
    defaultDurationMinutes: 30,
  },
  "bella-vista": {
    slug: "bella-vista",
    displayName: "Bella Vista Ristorante",
    tagline: "Table reservations, opening hours and more — just ask.",
    calendarId: POC_CALENDAR,
    timezone: "Europe/Oslo",
    defaultDurationMinutes: 90,
  },
  "oslo-hair": {
    slug: "oslo-hair",
    displayName: "Oslo Hair Studio",
    tagline: "Book a cut, colour or treatment by voice.",
    calendarId: POC_CALENDAR,
    timezone: "Europe/Oslo",
    defaultDurationMinutes: 30,
  },
};

export function getBusiness(slug: string): BusinessConfig | undefined {
  return BUSINESSES[slug];
}
