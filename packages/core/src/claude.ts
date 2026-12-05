/**
 * The real DraftModel: asks Claude for a reply. Server only.
 *
 * The API key comes from ANTHROPIC_API_KEY (the SDK reads it). Tests pass a
 * fake client instead, so they never need a key or the network.
 */

import Anthropic from "@anthropic-ai/sdk";
import type { DraftModel } from "./drafting";

export const DEFAULT_DRAFT_MODEL = "claude-opus-5-5";

/** The one method we use, so tests can pass a small fake. */
export interface ClaudeMessagesClient {
  beta: { messages: { create: Anthropic["beta"]["messages"]["create"] } };
}

export interface ClaudeDraftModelOptions {
  /** Defaults to a client that reads ANTHROPIC_API_KEY. */
  client?: ClaudeMessagesClient;
  /** Defaults to DEFAULT_DRAFT_MODEL. */
  model?: string;
}

export function createClaudeDraftModel(options: ClaudeDraftModelOptions = {}): DraftModel {
  const client = options.client ?? new Anthropic();
  const model = options.model ?? DEFAULT_DRAFT_MODEL;

  return async ({ system, messages }) => {
    const response = await client.beta.messages.create({
      model,
      max_tokens: 8000,
      system,
      messages,
      output_config: { effort: "medium" },
      // If the main model declines, Anthropic retries on a fallback model in
      // the same call. A decline from every model comes back as "refusal".
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    if (response.stop_reason === "refusal") return null;

    const text = response.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("")
      .trim();
    return text;
  };
}
