"use server";

import { redirect } from "next/navigation";
import type { ReplyIssue } from "@reviewiro/core";
import { requireSession } from "@/lib/auth/session";
import { inboxDeps } from "@/lib/inbox/deps";
import { type Actor, approveDraft, keepExistingReply, safeVersionFor, saveReply, skipReview } from "@/lib/inbox/service";
import { currentStep, homePath } from "@/lib/onboarding/steps";

async function actor(): Promise<Actor> {
  const { user, state } = await requireSession();
  if (!state || currentStep(state) !== "done") redirect(homePath(state));
  return { userId: user.id, orgId: state.orgId, role: state.role };
}

const str = (form: FormData, key: string) => String(form.get(key) ?? "");

function back(tab: string, done: string, next?: string): never {
  const params = new URLSearchParams({ tab, done });
  if (next) params.set("r", next);
  redirect(`/inbox?${params}`);
}

const TABS = new Set(["needs_reply", "needs_fix", "replied"]);
const tabOf = (form: FormData) => (TABS.has(str(form, "tab")) ? str(form, "tab") : "needs_reply");

/** "Approve and post" (and "Resubmit fixed reply", "Replace reply") for a saved draft. */
export async function approveAction(form: FormData) {
  const who = await actor();
  const result = await approveDraft(inboxDeps(), who, str(form, "reviewId"), str(form, "draftId"));
  const tab = tabOf(form);
  if (result.ok) back(tab, "approved", str(form, "next") || undefined);
  back(tab, result.reason, str(form, "reviewId"));
}

/** "Approve all 5★ drafts". Each one is checked and approved on its own. */
export async function approveAllAction(form: FormData) {
  const who = await actor();
  const deps = inboxDeps();
  const pairs = form.getAll("pair").map(String);
  let approved = 0;
  for (const pair of pairs) {
    const [reviewId, draftId] = pair.split(":");
    if (!reviewId || !draftId) continue;
    const result = await approveDraft(deps, who, reviewId, draftId);
    if (result.ok) approved += 1;
  }
  back("needs_reply", `approved_${approved}`);
}

export async function skipAction(form: FormData) {
  const who = await actor();
  const result = await skipReview(inboxDeps(), who, str(form, "reviewId"));
  back("needs_reply", result.ok ? "skipped" : result.reason, str(form, "next") || undefined);
}

export async function keepAction(form: FormData) {
  const who = await actor();
  const result = await keepExistingReply(inboxDeps(), who, str(form, "reviewId"));
  back("needs_fix", result.ok ? "kept" : result.reason);
}

export interface SaveState {
  message?: string;
  issues?: ReplyIssue[];
}

/** Posting from the editor: the owner's own words or the safe version. */
export async function saveReplyAction(_prev: SaveState, form: FormData): Promise<SaveState> {
  const who = await actor();
  const source = str(form, "source") === "safe_rewrite" ? "safe_rewrite" : "human";
  let result;
  try {
    result = await saveReply(inboxDeps(), who, { reviewId: str(form, "reviewId"), text: str(form, "text"), source });
  } catch (error) {
    console.error(error);
    return { message: "We couldn't save that just now. Please try again." };
  }
  if (result.ok) back(str(form, "tab") === "needs_fix" ? "needs_fix" : "needs_reply", result.outcome === "sent_for_approval" ? "sent" : "approved");
  if (result.reason === "blocked") return { message: "This reply can't be posted yet.", issues: result.check?.issues };
  if (result.reason === "already_done") back("replied", "already_done");
  return { message: "We couldn't find that review. It may have been handled already." };
}

/** A safe version of the editor's text. Called while the owner types, when the text is blocked. */
export async function safeVersionAction(reviewId: string, text: string): Promise<string | null> {
  const who = await actor();
  if (text.length > 5000) return null;
  try {
    return (await safeVersionFor(inboxDeps(), who, reviewId, text))?.text ?? null;
  } catch (error) {
    console.error(error);
    return null;
  }
}
