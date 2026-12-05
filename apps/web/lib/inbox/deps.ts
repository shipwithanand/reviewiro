import "server-only";
import { approvalSecretFromEnv, createClaudeDraftModel } from "@reviewiro/core/server";
import { emailSenderFromEnv } from "@reviewiro/email";
import { notConnectedPublisher } from "@reviewiro/google";
import { appUrl } from "@/lib/supabase/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { InboxDeps } from "./service";
import { supabaseInboxStore } from "./supabase-store";

/**
 * The real wiring: Supabase with the secret key, email from env (Resend, or
 * a folder while developing), Claude for safe versions when a key is set,
 * and no Google posting yet.
 */
export function inboxDeps(): InboxDeps {
  let approvalSecret: string | undefined;
  try {
    approvalSecret = approvalSecretFromEnv();
  } catch {
    approvalSecret = undefined; // approval emails are skipped until it's set
  }
  return {
    store: supabaseInboxStore(createSupabaseAdminClient()),
    publisher: notConnectedPublisher,
    approvalSecret,
    sendEmail: emailSenderFromEnv(),
    appUrl: appUrl(),
    model: process.env.ANTHROPIC_API_KEY ? createClaudeDraftModel() : undefined,
  };
}
