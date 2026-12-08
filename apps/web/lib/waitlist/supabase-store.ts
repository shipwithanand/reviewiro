import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@reviewiro/db";
import type { WaitlistStore } from "./service";

/** The real store: the waitlist table, with the secret key (the browser has no access). */
export function supabaseWaitlistStore(admin: SupabaseClient<Database>): WaitlistStore {
  return {
    async countRecent(ipHash, since, limit) {
      const { data, error } = await admin
        .from("waitlist")
        .select("id")
        .eq("ip_hash", ipHash)
        .gte("created_at", since.toISOString())
        .limit(limit);
      if (error) throw new Error(`Couldn't check recent sign-ups: ${error.message}`);
      return data.length;
    },

    async add(entry) {
      const { data, error } = await admin
        .from("waitlist")
        .upsert(
          {
            email: entry.email,
            business_name: entry.businessName,
            business_type: entry.businessType,
            source: entry.source,
            ip_hash: entry.ipHash,
            place_id: entry.placeId ?? null,
            recheck_requested: entry.recheckRequested ?? false,
          },
          { onConflict: "email", ignoreDuplicates: true },
        )
        .select("id");
      if (error) throw new Error(`Couldn't join the waitlist: ${error.message}`);
      return data.length > 0;
    },
  };
}
