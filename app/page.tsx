import VapiWidget from "@/components/VapiWidget";
import { getBusiness, DEFAULT_SLUG } from "@/lib/businesses";

/**
 * Landing page. The tenant is chosen via ?business=<slug> so one deployment
 * can demo multiple businesses (e.g. /?business=bella-vista).
 */
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ business?: string }>;
}) {
  const { business: slug = DEFAULT_SLUG } = await searchParams;
  const business = getBusiness(slug) ?? getBusiness(DEFAULT_SLUG)!;

  return (
    <main className="min-h-screen bg-gradient-to-b from-emerald-50 to-white text-gray-900">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-6">
        {/* Branding placeholder: swap for the client's logo */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 font-bold text-white">
            {business.displayName.charAt(0)}
          </div>
          <span className="text-lg font-semibold">{business.displayName}</span>
        </div>
        <span className="text-sm text-gray-500">AI-resepsjonist · AI receptionist</span>
      </header>

      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          {business.displayName}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-gray-600">{business.tagline}</p>
        <p className="mx-auto mt-8 max-w-md rounded-xl bg-white p-4 text-sm text-gray-500 shadow-sm">
          Tap the microphone in the corner and ask to book — in Norwegian or
          English. <span className="whitespace-nowrap">Trykk på mikrofonen og si f.eks.
          «Jeg vil bestille time i morgen».</span>
        </p>
      </section>

      <footer className="mx-auto max-w-4xl px-6 py-10 text-center text-xs text-gray-400">
        {/* Branding placeholder: client address, org number, privacy link */}
        Powered by your AI receptionist · Open hours, address and contact info here
      </footer>

      <VapiWidget business={business} />
    </main>
  );
}
