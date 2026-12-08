import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { readSupabasePublicEnv, readSupabaseSecretKey } from "@/lib/supabase/env";
import { supabaseUsageStore } from "./supabase-usage";
import { memoryUsageStore, type UsageStore } from "./usage";

const memory = memoryUsageStore();

/**
 * The database when it's set up; otherwise (local development) an in-memory
 * count. If the database can't be reached (or the check_up_usage migration
 * isn't applied yet), it falls back to the in-memory count for this server
 * instance rather than turning the check-up off. Google's own daily quota cap
 * still limits spending.
 */
export function usageStore(): UsageStore {
  if (!readSupabasePublicEnv() || !readSupabaseSecretKey()) return memory;
  const db = supabaseUsageStore(createSupabaseAdminClient());
  return {
    async countSince(kind, since, ipHash, limit) {
      try {
        return await db.countSince(kind, since, ipHash, limit);
      } catch (error) {
        console.error("Check-up usage: database unavailable, counting in memory.", error);
        return memory.countSince(kind, since, ipHash, limit);
      }
    },
    async record(kind, ipHash) {
      await memory.record(kind, ipHash);
      await db.record(kind, ipHash).catch((error) => console.error("Check-up usage not saved:", error));
    },
  };
}
