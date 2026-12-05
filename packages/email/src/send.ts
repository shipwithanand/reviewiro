/**
 * Sending email. Resend in production; while developing, emails are written
 * to a folder and the links printed, so nothing is ever sent by accident.
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const EMAIL_FROM_DOMAIN = "mail.reviewiro.com";
export const DEFAULT_FROM = `Reviewiro <alerts@${EMAIL_FROM_DOMAIN}>`;

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface EmailMessage extends RenderedEmail {
  to: string;
  /** Groups related emails in Resend's logs, e.g. "approval". */
  tag?: string;
}

export type EmailSender = (message: EmailMessage) => Promise<{ id: string }>;

type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  text(): Promise<string>;
}>;

export function createResendSender(options: { apiKey: string; from?: string; fetch?: Fetch }): EmailSender {
  const doFetch: Fetch = options.fetch ?? (globalThis.fetch as unknown as Fetch);
  return async (message) => {
    const response = await doFetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${options.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: options.from ?? DEFAULT_FROM,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        ...(message.tag ? { tags: [{ name: "kind", value: message.tag }] } : {}),
      }),
    });
    if (!response.ok) {
      throw new Error(`Resend refused the email (${response.status}): ${await response.text()}`);
    }
    const data = (await response.json()) as { id?: string };
    return { id: data.id ?? "" };
  };
}

/** Development only: writes each email to `dir` as .html and logs where. */
export function createFolderSender(options: { dir: string; log?: (line: string) => void }): EmailSender {
  const log = options.log ?? ((line: string) => console.log(line));
  return async (message) => {
    await mkdir(options.dir, { recursive: true });
    const id = `${new Date().toISOString().replace(/[:.]/g, "-")}-${(message.tag ?? "email").replace(/\W/g, "")}`;
    const file = join(options.dir, `${id}.html`);
    await writeFile(file, message.html, "utf8");
    await writeFile(join(options.dir, `${id}.txt`), `To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}`, "utf8");
    log(`\n  Email to ${message.to}: ${message.subject}\n  Saved to ${file}\n${linksIn(message.text)}`);
    return { id };
  };
}

function linksIn(text: string): string {
  return text
    .split("\n")
    .filter((line) => /https?:\/\//.test(line))
    .map((line) => `  ${line}\n`)
    .join("");
}

/**
 * Outside production, EMAIL_OUTBOX_DIR always wins: emails go to that folder
 * and are never sent, even if a Resend key is also set. Otherwise Resend when
 * RESEND_API_KEY is set, else (outside production) the ".emails" folder. In
 * production with no key, sending throws, so a missing key is loud.
 */
export function emailSenderFromEnv(env: Record<string, string | undefined> = process.env): EmailSender {
  if (env.EMAIL_OUTBOX_DIR && env.NODE_ENV !== "production") return createFolderSender({ dir: env.EMAIL_OUTBOX_DIR });
  if (env.RESEND_API_KEY) return createResendSender({ apiKey: env.RESEND_API_KEY, from: env.EMAIL_FROM || undefined });
  if (env.NODE_ENV === "production") {
    return async () => {
      throw new Error("RESEND_API_KEY is not set, so Reviewiro can't send email.");
    };
  }
  return createFolderSender({ dir: env.EMAIL_OUTBOX_DIR || ".emails" });
}
