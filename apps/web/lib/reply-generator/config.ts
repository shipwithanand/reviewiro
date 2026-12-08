import "server-only";
import type { DraftModel } from "@reviewiro/core";
import { createClaudeDraftModel } from "@reviewiro/core/server";
import { fakeReplyModel } from "./fake-model";

/**
 * The model for the free reply generator, or null when ANTHROPIC_API_KEY
 * isn't set. REPLY_TOOL_MODEL picks another Claude model (defaults to the
 * product's drafting model). In development, REPLY_TOOL_FAKE_AI=1 uses
 * canned replies instead.
 */
export function replyModelFromEnv(): DraftModel | null {
  if (process.env.REPLY_TOOL_FAKE_AI === "1" && process.env.NODE_ENV !== "production") return fakeReplyModel;
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const model = process.env.REPLY_TOOL_MODEL?.trim();
  return createClaudeDraftModel(model ? { model } : {});
}
