import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { CheckUpStart } from "@/components/check-up/CheckUpStart";
import { CheckUpResults } from "@/components/check-up/CheckUpResults";
import { Checking } from "@/components/check-up/Checking";
import { CheckUpProblem } from "@/components/check-up/CheckUpProblem";
import { Reveal } from "@/components/check-up/Reveal";
import { placesFromEnv, siteLimitsFromEnv } from "@/lib/check-up/config";
import { cleanQuery, runCheckUp } from "@/lib/check-up/service";
import { takeUsage } from "@/lib/check-up/usage";
import { usageStore } from "@/lib/check-up/usage-store";
import { readWebsite } from "@/lib/check-up/website";
import { STRONG_ID } from "@/lib/check-up/fake-places";
import { readSupabaseSecretKey } from "@/lib/supabase/env";
import { clientIp, hashIp } from "@/lib/waitlist/ip";
import "@/components/check-up/check-up.css";

type Params = Promise<Record<string, string | string[] | undefined>>;

function readParams(params: Record<string, string | string[] | undefined>) {
  const place = typeof params.place === "string" ? params.place : null;
  const phrase = cleanQuery(params.q, 60);
  return { place, phrase };
}

export async function generateMetadata({ searchParams }: { searchParams: Params }): Promise<Metadata> {
  const { place } = readParams(await searchParams);
  const base = {
    title: "Free Google profile check-up",
    description:
      "See how your Google Business Profile looks to new customers, how you compare with the top businesses near you, and what to fix first. Free, no sign-up.",
  };
  // Results are about one business and fetched live, so they stay out of search engines.
  return place ? { ...base, title: "Your Google profile check-up", robots: { index: false, follow: false } } : base;
}

export default async function CheckUpPage({ searchParams }: { searchParams: Params }) {
  const { place, phrase } = readParams(await searchParams);
  const enabled = placesFromEnv() !== null;

  if (!place || !phrase) {
    return (
      <main className="cu">
        <CheckUpStart enabled={enabled} />
      </main>
    );
  }

  return (
    <main className="cu">
      <Suspense key={`${place}:${phrase}`} fallback={<Checking phrase={phrase} />}>
        <Results placeId={place} phrase={phrase} />
      </Suspense>
    </main>
  );
}

async function Results({ placeId, phrase }: { placeId: string; phrase: string }) {
  const places = placesFromEnv();
  if (!places) return <CheckUpProblem kind="off" />;

  try {
    const ipHash = hashIp(clientIp(await headers()), readSupabaseSecretKey() ?? "check-up");
    const usage = await takeUsage(usageStore(), "check", ipHash, siteLimitsFromEnv().check);
    if (!usage.ok) {
      const kind = (
        { visitor: "visitor-limit", "visitor-day": "visitor-day-limit", month: "month-limit", site: "site-limit" } as const
      )[usage.reason];
      return <CheckUpProblem kind={kind} placeId={placeId} />;
    }

    const fake = process.env.CHECK_UP_FAKE_PLACES === "1" && process.env.NODE_ENV !== "production";
    const view = await runCheckUp({ places, readSite: fake ? async () => (placeId === STRONG_ID ? "match" : "mismatch") : readWebsite }, placeId, phrase);
    if (!view) return <CheckUpProblem kind="not-found" />;
    return (
      <Reveal phrase={phrase}>
        <CheckUpResults view={view} />
      </Reveal>
    );
  } catch (error) {
    console.error("Check-up failed:", error);
    return <CheckUpProblem kind="error" />;
  }
}
