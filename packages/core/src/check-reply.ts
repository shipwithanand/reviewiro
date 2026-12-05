/**
 * checkReply() is the guarantee that nothing unsafe gets posted.
 * Every reply, from the AI or a person, must pass it before posting.
 *
 * This is a starter version. Industry rule packs (strict for dental,
 * medical, vet, law and accounting; friendly for everyone else) come next.
 */

export type RulePack = "strict" | "friendly";

export interface CheckReplyOptions {
  pack: RulePack;
}

export interface ReplyIssue {
  rule: string;
  severity: "block" | "warn";
  message: string;
}

export interface CheckReplyResult {
  ok: boolean;
  issues: ReplyIssue[];
}

const LINK = /\bhttps?:\/\/|\bwww\.|\b[a-z0-9-]+\.(com|net|org|io|co)\b/i;

export function checkReply(text: string, _options: CheckReplyOptions): CheckReplyResult {
  const issues: ReplyIssue[] = [];

  if (text.trim().length === 0) {
    issues.push({ rule: "empty", severity: "block", message: "The reply is empty." });
  }

  if (LINK.test(text)) {
    issues.push({ rule: "no-links", severity: "block", message: "Replies can't include links." });
  }

  return { ok: !issues.some((issue) => issue.severity === "block"), issues };
}
