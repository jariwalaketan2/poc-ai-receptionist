"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type Vapi from "@vapi-ai/web";
import type { BusinessConfig } from "@/lib/businesses";

type Status = "idle" | "loading" | "connecting" | "active" | "error";

// Public key + assistant ID are browser-safe by design (NEXT_PUBLIC_* vars
// are inlined at build time). No backend involved.
const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY!;
const ASSISTANT_ID = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID!;

/**
 * Floating voice-only call button (bottom-right).
 *
 * Click -> dynamic-import @vapi-ai/web -> vapi.start(assistantId,
 * { variableValues }) with the business's calendar/branding values, which
 * Vapi substitutes into the assistant's {{templates}} (e.g.
 * {{businessCalendarId}}). The SDK is imported lazily because it touches
 * browser APIs and would otherwise bloat the initial bundle.
 */
export default function VapiWidget({ business }: { business: BusinessConfig }) {
  const vapiRef = useRef<Vapi | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      vapiRef.current?.stop();
      vapiRef.current = null;
    };
  }, []);

  const startCall = useCallback(async () => {
    setStatus("loading");
    setErrorMsg(null);
    try {
      if (!PUBLIC_KEY || !ASSISTANT_ID) {
        throw new Error(
          "Missing NEXT_PUBLIC_VAPI_PUBLIC_KEY / NEXT_PUBLIC_VAPI_ASSISTANT_ID",
        );
      }
      if (!business.calendarId) {
        throw new Error(
          "No booking calendar configured (NEXT_PUBLIC_DEFAULT_CALENDAR_ID)",
        );
      }

      const { default: VapiSdk } = await import("@vapi-ai/web");
      const vapi = new VapiSdk(PUBLIC_KEY);
      vapiRef.current = vapi;

      vapi.on("call-start", () => setStatus("active"));
      vapi.on("call-end", () => setStatus("idle"));
      vapi.on("error", (e: unknown) => {
        console.error("vapi error", e);
        setErrorMsg("Call failed. Please try again.");
        setStatus("error");
      });

      setStatus("connecting");
      await vapi.start(ASSISTANT_ID, {
        variableValues: {
          businessCalendarId: business.calendarId,
          businessName: business.displayName,
          businessTimezone: business.timezone,
          defaultDurationMinutes: String(business.defaultDurationMinutes),
        },
      });
    } catch (err) {
      console.error("startCall failed", err);
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
      setStatus("error");
    }
  }, [business]);

  const endCall = useCallback(() => {
    vapiRef.current?.stop();
    setStatus("idle");
  }, []);

  const busy = status === "loading" || status === "connecting";

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
      {errorMsg && (
        <div className="max-w-xs rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 shadow">
          {errorMsg}
        </div>
      )}
      {status === "active" && (
        <div className="rounded-lg bg-white px-3 py-2 text-sm text-gray-700 shadow">
          Listening — speak naturally. Snakk gjerne norsk!
        </div>
      )}
      <button
        onClick={status === "active" ? endCall : startCall}
        disabled={busy}
        aria-label={status === "active" ? "End call" : "Start voice call"}
        className={`flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition
          ${status === "active" ? "animate-pulse bg-red-500 hover:bg-red-600" : "bg-emerald-600 hover:bg-emerald-700"}
          ${busy ? "cursor-wait opacity-70" : ""}`}
      >
        {busy ? (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
        ) : status === "active" ? (
          // stop icon
          <span className="block h-5 w-5 rounded-sm bg-white" />
        ) : (
          // microphone icon
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7">
            <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Z" />
            <path d="M19 11a1 1 0 1 0-2 0 5 5 0 0 1-10 0 1 1 0 1 0-2 0 7 7 0 0 0 6 6.93V20H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-2.07A7 7 0 0 0 19 11Z" />
          </svg>
        )}
      </button>
    </div>
  );
}
