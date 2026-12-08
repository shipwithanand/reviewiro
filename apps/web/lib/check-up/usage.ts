/**
 * Limits on the free check-up. Every lookup and check-up costs money (Google
 * bills per call), so we cap one visitor per hour and the whole site per day.
 */

export type UsageKind = "lookup" | "check";

export const LIMITS: Record<UsageKind, { perVisitorPerHour: number; sitePerDay: number }> = {
  lookup: { perVisitorPerHour: 30, sitePerDay: 600 },
  check: { perVisitorPerHour: 8, sitePerDay: 150 },
};

export interface UsageStore {
  countSince(kind: UsageKind, since: Date, ipHash: string | null, limit: number): Promise<number>;
  record(kind: UsageKind, ipHash: string | null): Promise<void>;
}

export type UsageResult = { ok: true } | { ok: false; reason: "visitor" | "site" };

/** Checks both limits and, if there's room, counts this call. */
export async function takeUsage(
  store: UsageStore,
  kind: UsageKind,
  ipHash: string | null,
  options: { now?: Date; sitePerDay?: number } = {},
): Promise<UsageResult> {
  const now = options.now ?? new Date();
  const limits = LIMITS[kind];
  if (ipHash) {
    const recent = await store.countSince(kind, new Date(now.getTime() - 3_600_000), ipHash, limits.perVisitorPerHour);
    if (recent >= limits.perVisitorPerHour) return { ok: false, reason: "visitor" };
  }
  const sitePerDay = options.sitePerDay ?? limits.sitePerDay;
  const today = await store.countSince(kind, new Date(now.getTime() - 86_400_000), null, sitePerDay);
  if (today >= sitePerDay) return { ok: false, reason: "site" };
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
