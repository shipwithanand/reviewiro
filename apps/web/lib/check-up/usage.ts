/**
 * Limits on the free check-up. One visitor (hashed IP): 8 check-ups an hour,
 * 10 a day. Google bills every call past its free monthly
 * allowance, so we cap one visitor per hour, the whole site per day, and the
 * whole site per month, all below Google's free caps (checked 2026-12-07):
 *
 *   lookup = 1 Text Search Pro call            → 5,000 free a month
 *   check  = 1 Place Details Enterprise + Atmosphere call
 *          + 1 Text Search Enterprise call     → 1,000 free a month each
 *
 * Defaults: 30 check-ups a day and 900 a month (Google suggests a daily cap of
 * free monthly ÷ 31, so 32), lookups 5 times that (150 a day, 4,500 a month).
 */

export type UsageKind = "lookup" | "check" | "reviews" | "reply";

/*
 * The free reply generator adds two kinds:
 *
 *   reviews = 1 Place Details Enterprise + Atmosphere call (the reviews)
 *   reply   = 1 Claude call that drafts every reply for one business
 *
 * A "reviews" call is the same Google charge as a check-up's details call,
 * so the two share one site-wide budget (see SHARED_SITE_BUDGET): check-ups
 * and review pulls together stay under CHECK_UP_MONTHLY_LIMIT and
 * CHECK_UP_DAILY_LIMIT. Business lookups are shared the same way, simply
 * by both tools using the "lookup" kind.
 */
export const LIMITS: Record<UsageKind, { perVisitorPerHour: number; perVisitorPerDay: number; sitePerDay: number; sitePerMonth: number }> = {
  lookup: { perVisitorPerHour: 30, perVisitorPerDay: 60, sitePerDay: 150, sitePerMonth: 4500 },
  check: { perVisitorPerHour: 8, perVisitorPerDay: 10, sitePerDay: 30, sitePerMonth: 900 },
  reviews: { perVisitorPerHour: 8, perVisitorPerDay: 10, sitePerDay: 30, sitePerMonth: 900 },
  reply: { perVisitorPerHour: 10, perVisitorPerDay: 10, sitePerDay: 200, sitePerMonth: 2000 },
};

/** Kinds whose site-wide day and month counts add up, because Google bills them the same. */
export const SHARED_SITE_BUDGET: Partial<Record<UsageKind, UsageKind[]>> = {
  check: ["check", "reviews"],
  reviews: ["check", "reviews"],
};

export interface UsageStore {
  countSince(kind: UsageKind, since: Date, ipHash: string | null, limit: number): Promise<number>;
  record(kind: UsageKind, ipHash: string | null): Promise<void>;
}

export type UsageResult = { ok: true } | { ok: false; reason: "visitor" | "visitor-day" | "site" | "month" };

export interface SiteLimits {
  sitePerDay?: number;
  sitePerMonth?: number;
}

/** The first moment of this calendar month, UTC. */
export function monthStart(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

/** Checks both limits and, if there's room, counts this call. */
export async function takeUsage(
  store: UsageStore,
  kind: UsageKind,
  ipHash: string | null,
  options: SiteLimits & { now?: Date } = {},
): Promise<UsageResult> {
  const now = options.now ?? new Date();
  const limits = LIMITS[kind];
  if (ipHash) {
    const recent = await store.countSince(kind, new Date(now.getTime() - 3_600_000), ipHash, limits.perVisitorPerHour);
    if (recent >= limits.perVisitorPerHour) return { ok: false, reason: "visitor" };
    const today = await store.countSince(kind, new Date(now.getTime() - 86_400_000), ipHash, limits.perVisitorPerDay);
    if (today >= limits.perVisitorPerDay) return { ok: false, reason: "visitor-day" };
  }
  const siteKinds = SHARED_SITE_BUDGET[kind] ?? [kind];
  const siteCount = async (since: Date, limit: number) => {
    const counts = await Promise.all(siteKinds.map((k) => store.countSince(k, since, null, limit)));
    return counts.reduce((a, b) => a + b, 0);
  };
  const sitePerMonth = options.sitePerMonth ?? limits.sitePerMonth;
  const thisMonth = await siteCount(monthStart(now), sitePerMonth);
  if (thisMonth >= sitePerMonth) return { ok: false, reason: "month" };
  const sitePerDay = options.sitePerDay ?? limits.sitePerDay;
  const siteToday = await siteCount(new Date(now.getTime() - 86_400_000), sitePerDay);
  if (siteToday >= sitePerDay) return { ok: false, reason: "site" };
  await store.record(kind, ipHash);
  return { ok: true };
}

/** For tests and the no-database setup. */
export function memoryUsageStore(): UsageStore & { rows: Array<{ kind: UsageKind; ipHash: string | null; at: Date }> } {
  const rows: Array<{ kind: UsageKind; ipHash: string | null; at: Date }> = [];
  return {
    rows,
    async countSince(kind, since, ipHash, limit) {
      return Math.min(limit, rows.filter((r) => r.kind === kind && r.at >= since && (ipHash === null || r.ipHash === ipHash)).length);
    },
    async record(kind, ipHash) {
      rows.push({ kind, ipHash, at: new Date() });
    },
  };
}
