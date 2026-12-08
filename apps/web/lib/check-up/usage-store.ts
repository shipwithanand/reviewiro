import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { readSupabasePublicEnv, readSupabaseSecretKey } from "@/lib/supabase/env";
import { supabaseUsageStore } from "./supabase-usage";
import { memoryUsageStore, type UsageStore } from "./usage";

const memory = memoryUsageStore();

/** The database when it's set up; otherwise (local development) an in-memory count. */
export function usageStore(): UsageStore {
  if (readSupabasePublicEnv() && readSupabaseSecretKey()) return supabaseUsageStore(createSupabaseAdminClient());
  return memory;
}
