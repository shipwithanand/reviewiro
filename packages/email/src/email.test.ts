import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { renderApprovalEmail } from "./approval-email";
import { renderHeldEmail } from "./held-email";
import { escapeHtml, excerpt } from "./html";
import { createFolderSender, createResendSender, emailSenderFromEnv } from "./send";

const approval = {
  recipientFirstName: "Priya",
  businessName: "Maple Grove Dental",
  locationTitle: "Oak St",
  reviewerName: "Sarah M.",
  starRating: 5,
  reviewText: "Dr. Patel was so gentle with my crown replacement.",
  reply: "Thank you so much for taking the time to share this!\n\nThe Maple Grove Dental team",
  approveUrl: "https://app.test/approve/abc.def",
  editUrl: "https://app.test/inbox?r=1",
  settingsUrl: "https://app.test/onboarding/replies",
};

describe("approval email", () => {
  const email = renderApprovalEmail(approval);

  it("says what came in and where", () => {
    expect(email.subject).toBe("New 5★ review at Oak St. Reply ready");
  });
  it("has the approve link, the edit link and the reply", () => {
    expect(email.html).toContain('href="https://app.test/approve/abc.def"');
    expect(email.html).toContain("Approve and post ✓");
    expect(email.html).toContain("Edit in Reviewiro");
    expect(email.html).toContain("The Maple Grove Dental team");
    expect(email.text).toContain("Approve and post: https://app.test/approve/abc.def");
  });
  it("escapes what reviewers wrote", () => {
    const html = renderApprovalEmail({ ...approval, reviewerName: "<script>x</script>", reviewText: 'a "b" <img>' }).html;
    expect(html).not.toContain("<script>x");
    expect(html).not.toContain("<img>");
    expect(html).toContain("&lt;script&gt;");
  });
  it("handles a rating-only review", () => {
    expect(renderApprovalEmail({ ...approval, reviewText: null }).html).toContain("Rating only");
  });
});

describe("held email", () => {
  it("explains and offers the fix", () => {
    const email = renderHeldEmail({
      recipientFirstName: "Priya",
      businessName: "Maple Grove Dental",
      reviewerName: "Tom W.",
      reason: "It mentioned a discount, which Google treats as an ad.",
      suggestedFix: "Thanks so much, Tom!",
      fixUrl: "https://app.test/inbox?tab=needs_fix",
      settingsUrl: "https://app.test/settings",
    });
    expect(email.subject).toBe("1 reply needs a small change");
    expect(email.html).toContain("<strong>Tom W.</strong>");
    expect(email.html).toContain("Thanks so much, Tom!");
  });
});

describe("helpers", () => {
  it("escapes HTML", () => expect(escapeHtml(`<a href="x">'&`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;"));
  it("cuts long text at a word", () => {
    expect(excerpt("one two three four five", 12)).toBe("one two…");
    expect(excerpt("short", 12)).toBe("short");
  });
});

describe("senders", () => {
  it("sends through Resend's API", async () => {
    const fetch = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ id: "em_1" }), text: async () => "" }));
    const send = createResendSender({ apiKey: "re_test", fetch });
    const result = await send({ to: "p@example.test", subject: "S", html: "<p>h</p>", text: "t", tag: "approval" });
    expect(result.id).toBe("em_1");
    const [url, init] = fetch.mock.calls[0] as unknown as [string, { headers: Record<string, string>; body: string }];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.authorization).toBe("Bearer re_test");
    expect(JSON.parse(init.body)).toMatchObject({ to: ["p@example.test"], subject: "S", from: "Reviewiro <alerts@mail.reviewiro.com>" });
  });

  it("throws when Resend refuses", async () => {
    const fetch = async () => ({ ok: false, status: 422, json: async () => ({}), text: async () => "bad from" });
    await expect(createResendSender({ apiKey: "k", fetch })({ to: "a", subject: "", html: "", text: "" })).rejects.toThrow(
      /422/,
    );
  });

  it("writes emails to a folder while developing", async () => {
    const dir = await mkdtemp(join(tmpdir(), "outbox-"));
    const lines: string[] = [];
    await createFolderSender({ dir, log: (l) => lines.push(l) })({
      to: "p@example.test",
      subject: "Hello",
      html: "<p>hi</p>",
      text: "Approve: http://localhost:3000/approve/x",
      tag: "approval",
    });
    const files = await readdir(dir);
    expect(files.some((f) => f.endsWith(".html"))).toBe(true);
    expect(await readFile(join(dir, files.find((f) => f.endsWith(".html"))!), "utf8")).toBe("<p>hi</p>");
    expect(lines.join("")).toContain("http://localhost:3000/approve/x");
  });

  it("never sends while developing with an outbox folder, even with a Resend key", async () => {
    const dir = await mkdtemp(join(tmpdir(), "outbox-"));
    const realFetch = globalThis.fetch;
    const fetch = vi.fn();
    globalThis.fetch = fetch as unknown as typeof globalThis.fetch;
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      await emailSenderFromEnv({ RESEND_API_KEY: "re_live", EMAIL_OUTBOX_DIR: dir, NODE_ENV: "development" })({
        to: "a@example.test",
        subject: "S",
        html: "<p>x</p>",
        text: "t",
      });
    } finally {
      globalThis.fetch = realFetch;
      spy.mockRestore();
    }
    expect(fetch).not.toHaveBeenCalled();
    expect((await readdir(dir)).length).toBeGreaterThan(0);
  });

  it("never falls back to the folder in production", async () => {
    await expect(emailSenderFromEnv({ NODE_ENV: "production" })({ to: "a", subject: "", html: "", text: "" })).rejects.toThrow(
      /RESEND_API_KEY/,
    );
  });
});
