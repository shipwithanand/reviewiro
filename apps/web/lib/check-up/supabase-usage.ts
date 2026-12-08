import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@reviewiro/db";
import type { UsageStore } from "./usage";

/** The real store: the check_up_usage table, with the secret key. */
export function supabaseUsageStore(admin: SupabaseClient<Database>): UsageStore {
  return {
    async countSince(kind, since, ipHash, limit) {
      // A head count, so a month of rows isn't cut off at the API's row limit.
      let query = admin.from("check_up_usage").select("id", { count: "exact", head: true }).eq("kind", kind).gte("created_at", since.toISOString());
      if (ipHash) query = query.eq("ip_hash", ipHash);
      const { count, error } = await query;
      if (error) throw new Error(`Couldn't count check-ups: ${error.message}`);
      return Math.min(count ?? 0, limit);
    },
    async record(kind, ipHash) {
      const { error } = await admin.from("check_up_usage").insert({ kind, ip_hash: ipHash });
      if (error) throw new Error(`Couldn't count the check-up: ${error.message}`);
    },
  };
}
