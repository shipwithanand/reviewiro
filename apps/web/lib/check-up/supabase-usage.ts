import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@reviewiro/db";
import type { UsageStore } from "./usage";

/** The real store: the check_up_usage table, with the secret key. */
export function supabaseUsageStore(admin: SupabaseClient<Database>): UsageStore {
  return {
    async countSince(kind, since, ipHash, limit) {
      let query = admin.from("check_up_usage").select("id").eq("kind", kind).gte("created_at", since.toISOString());
      if (ipHash) query = query.eq("ip_hash", ipHash);
      const { data, error } = await query.limit(limit);
      if (error) throw new Error(`Couldn't count check-ups: ${error.message}`);
      return data.length;
    },
    async record(kind, ipHash) {
      const { error } = await admin.from("check_up_usage").insert({ kind, ip_hash: ipHash });
      if (error) throw new Error(`Couldn't count the check-up: ${error.message}`);
    },
  };
}
