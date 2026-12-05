"use server";

import { redirect } from "next/navigation";
import { inboxDeps } from "@/lib/inbox/deps";
import { approveFromLink } from "@/lib/inbox/service";

/** Tapping Approve. The token comes from the page's own form, and is checked and used up here. */
export async function approveLinkAction(form: FormData) {
  const token = String(form.get("token") ?? "");
  let reason = "invalid";
  try {
    const result = await approveFromLink(inboxDeps(), token);
    reason = result.ok ? "approved" : result.reason;
  } catch (error) {
    console.error(error);
    reason = "error";
  }
  redirect(`/approve/${encodeURIComponent(token)}?result=${reason}`);
}
