/**
 * checkReply() is the guarantee that nothing unsafe gets posted.
 * Every reply, from the AI or a person, must pass it before posting.
 *
 * The business type picks the rules: every business gets the basic rules,
 * and health (dental, medical, vet) or professional (law, accounting)
 * businesses get stricter ones on top. See rules.ts.
 */

import { type Industry, ruleGroupsFor } from "./industries";
import { type Severity, WORD_RULES } from "./rules";

/**
 * Saved with every draft (drafts.checker_version). Bump it when the rules
 * change in a way that could change a result, so old checks can be told apart.
 */
export const CHECKER_VERSION = "1";

/** Google's limit for a review reply. */
export const MAX_REPLY_LENGTH = 4096;

export interface BusinessDetails {
  /** The business's own phone numbers. These are the only numbers a reply may include. */
  phones?: string[];
  /** Team member names. In health businesses, naming them gets a warning. */
  staffNames?: string[];
}

export interface CheckReplyOptions {
  industry: Industry;
  business?: BusinessDetails;
}

export interface ReplyIssue {
  /** Which rule found it, e.g. "health-billing". */
  rule: string;
  /** "block" stops the reply from posting. "warn" lets it post but tells the owner. */
  severity: Severity;
  /** A plain-words reason, written for the owner. */
  message: string;
  /** The words that tripped the rule, as written in the reply. */
  match: string;
  /** Where the match is in the reply, for highlighting: text.slice(start, end) === match. */
  start: number;
  end: number;
}

export interface CheckReplyResult {
  /** True when nothing blocks the reply. Warnings don't stop it. */
  ok: boolean;
  /** Every issue found, in the order it appears in the reply. */
  issues: ReplyIssue[];
}

export function checkReply(text: string, options: CheckReplyOptions): CheckReplyResult {
  const issues: ReplyIssue[] = [];
  const add = (rule: string, severity: Severity, message: string, start: number, end: number) =>
    issues.push({ rule, severity, message, match: text.slice(start, end), start, end });

  if (text.trim().length === 0) {
    add("empty", "block", "Write a reply before posting.", 0, text.length);
    return result(issues);
  }

  if (text.length > MAX_REPLY_LENGTH) {
    add(
      "too-long",
      "block",
      `This reply is too long for Google. Keep it under ${MAX_REPLY_LENGTH.toLocaleString("en-US")} characters.`,
      MAX_REPLY_LENGTH,
      text.length,
    );
  }

  // Same length as text, so positions line up. Straightens curly quotes and odd spaces.
  const plain = normalize(text);

  for (const { start, end } of findAll(LINKS, plain)) {
    add("links", "block", "Leave out links and email addresses. Google may hold replies that include them.", start, end);
  }

  const ownPhones = (options.business?.phones ?? []).map(digitsOf);
  for (const { start, end } of findAll(PHONES, plain)) {
    if (!isOwnPhone(digitsOf(plain.slice(start, end)), ownPhones)) {
      add("phone-numbers", "block", "Leave out this phone number. Only your business's own number can go in a reply.", start, end);
    }
  }

  const groups = ruleGroupsFor(options.industry);
  for (const rule of WORD_RULES) {
    if (!groups.includes(rule.group)) continue;
    for (const { start, end } of findAll(rule.patterns, plain)) {
      add(rule.id, rule.severity, rule.message, start, end);
    }
  }

  if (groups.includes("health")) {
    const names = (options.business?.staffNames ?? []).map((n) => n.trim()).filter(Boolean);
    if (names.length > 0) {
      const pattern = new RegExp(`\\b(?:${names.map(escapeRegExp).join("|")})\\b`, "gi");
      const alreadyFlagged = issues.filter((i) => i.rule === "staff-names");
      for (const { start, end } of findAll([pattern], plain)) {
        if (!alreadyFlagged.some((i) => start < i.end && end > i.start)) {
          add("staff-names", "warn", STAFF_NAMES_MESSAGE, start, end);
        }
      }
    }
  }

  return result(issues);
}

const STAFF_NAMES_MESSAGE =
  WORD_RULES.find((rule) => rule.id === "staff-names")?.message ?? "Think about leaving names out.";

function result(issues: ReplyIssue[]): CheckReplyResult {
  issues.sort((a, b) => a.start - b.start || a.end - b.end);
  return { ok: !issues.some((issue) => issue.severity === "block"), issues };
}

// ---------------------------------------------------------------- matching

const LINKS: RegExp[] = [
  // email addresses
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
  // full links
  /\b(?:https?:\/\/|www\.)[^\s]*[^\s.,!?;:)'"]/g,
  // bare domains like example.com or book.example.co/page
  /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|io|co|us|biz|info|app|dev|me|ly|gl|gg|link|site|online|store|shop|health|dental|law|vet)\b(?:\/[^\s]*[^\s.,!?;:)'"])?/gi,
];

// US-style numbers: (555) 123-4567, 555.123.4567, +1 555 123 4567, 5551234567, and 7-digit 123-4567.
const PHONES: RegExp[] = [
  /(?<![\w])(?:\+?1[\s.-]?)?(?:\(\d{3}\)\s?|\d{3}[\s.-]?)\d{3}[\s.-]?\d{4}(?!\d)/g,
  /(?<![\w-])\d{3}[\s.-]\d{4}(?!\d)/g,
];

interface Span {
  start: number;
  end: number;
}

/**
 * Every match of any pattern, earliest first. When matches overlap, the
 * earlier (then longer) one wins, so one phrase is reported once per rule.
 */
function findAll(patterns: RegExp[], text: string): Span[] {
  const spans: Span[] = [];
  for (const pattern of patterns) {
    for (const m of text.matchAll(new RegExp(pattern.source, withGlobal(pattern.flags)))) {
      if (m[0].length > 0) spans.push({ start: m.index, end: m.index + m[0].length });
    }
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end);

  const kept: Span[] = [];
  for (const span of spans) {
    const last = kept[kept.length - 1];
    if (last && span.start < last.end) continue;
    kept.push(span);
  }
  return kept;
}

function withGlobal(flags: string): string {
  return flags.includes("g") ? flags : `${flags}g`;
}

/** Replaces look-alike characters one for one, so the length never changes. */
function normalize(text: string): string {
  return text
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”‟″]/g, '"')
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/[   ]/g, " ");
}

function digitsOf(value: string): string {
  return value.replace(/\D/g, "");
}

/** Compares the last 10 digits (or 7 for a local number), so "+1" and formatting don't matter. */
function isOwnPhone(found: string, own: string[]): boolean {
  const size = found.length >= 10 ? 10 : 7;
  const tail = found.slice(-size);
  return own.some((phone) => phone.length >= size && phone.slice(-size) === tail);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
}
