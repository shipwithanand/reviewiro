/**
 * A safe version of a reply that can't be posted: an owner's edit with
 * blocked words, or a reply Google held.
 *
 * With a model, it asks for a rewrite that keeps the owner's feeling and
 * drops the problems, and checks the result like any draft. Without one
 * (no API key yet, or the model gave up), it falls back to a plain reply
 * written from templates. Either way the result always passes checkReply().
 */

import { type CheckReplyResult, checkReply } from "./check-reply";
import {
  type BusinessInput,
  type DraftModel,
  type DraftRequest,
  type ReviewInput,
  buildDraftPrompt,
  businessDetails,
  isUnhappy,
  runDraftLoop,
} from "./drafting";
import { ruleGroupsFor } from "./industries";

export interface SafeVersionOptions {
  /** The reply that can't be posted. */
  text: string;
  review: ReviewInput;
  business: BusinessInput;
  /** Leave out to use the template reply only. */
  model?: DraftModel;
  maxAttempts?: number;
}

export interface SafeVersion {
  text: string;
  check: CheckReplyResult;
  /** "model" when the AI rewrote it, "template" for the fallback. */
  from: "model" | "template";
}

export async function suggestSafeVersion(options: SafeVersionOptions): Promise<SafeVersion> {
  const { review, business, model } = options;

  if (model) {
    try {
      const outcome = await runDraftLoop(buildSafeVersionPrompt(options), business, model, options.maxAttempts);
      if (outcome.status === "ready") return { text: outcome.text, check: outcome.check, from: "model" };
    } catch (error) {
      // The template below still gives the owner something safe to post.
      console.error("Safe version from the model failed; using the template.", error);
    }
  }

  const text = templateReply(review, business);
  return { text, check: checkReply(text, { industry: business.industry, business: businessDetails(business) }), from: "template" };
}

/** The drafting prompt, plus the owner's reply and what was wrong with it. */
export function buildSafeVersionPrompt(options: Pick<SafeVersionOptions, "text" | "review" | "business">): DraftRequest {
  const base = buildDraftPrompt(options.review, options.business);
  const check = checkReply(options.text, {
    industry: options.business.industry,
    business: businessDetails(options.business),
  });
  const problems = check.issues
    .filter((issue) => issue.severity === "block")
    .map((issue) => (issue.match.trim() ? `- "${issue.match.trim()}": ${issue.message}` : `- ${issue.message}`));

  const first = base.messages[0]!;
  return {
    system: base.system,
    messages: [
      {
        role: "user",
        content: [
          first.content,
          "",
          "The owner wrote this reply, but it can't be posted:",
          "<owner_reply>",
          options.text.trim(),
          "</owner_reply>",
          ...(problems.length ? ["", "Problems:", ...problems] : []),
          "",
          "Rewrite it so it keeps the owner's feeling and anything safe they said, with none of the problems. Follow every rule. Write only the new reply.",
        ].join("\n"),
      },
    ],
  };
}

/**
 * A plain, general reply that passes the checker for every business type.
 * It never repeats anything from the review.
 */
export function templateReply(review: ReviewInput, business: BusinessInput): string {
  const strict = ruleGroupsFor(business.industry).length > 1;
  const firstName = strict ? null : (review.reviewerName?.trim().split(/\s+/)[0] ?? null);
  const greeting = firstName && /^[\p{L}'-]+$/u.test(firstName) ? `, ${firstName}` : "";
  const phone = business.phone?.trim();
  const brief = business.tone === "brief";

  let body: string;
  if (isUnhappy(review) && review.comment?.trim()) {
    const call = phone ? `please call us at ${phone}` : "please give our office a call";
    body = brief
      ? `Thank you for the feedback${greeting}. We're sorry it fell short, and ${call} so we can talk it through.`
      : `Thank you for sharing this${greeting}. We're sorry to hear it fell short of what you expected. We'd like to talk it through, so ${call}.`;
  } else if (business.tone === "professional") {
    body = `Thank you for taking the time to share this${greeting}. We truly appreciate your kind words.`;
  } else if (brief) {
    body = `Thank you so much${greeting}! We really appreciate it.`;
  } else {
    body = `Thank you so much${greeting}! We really appreciate you taking the time to share this. It means a lot to our whole team.`;
  }

  const signOff = business.signOff?.trim();
  return signOff ? `${body}\n\n${signOff}` : body;
}
