#!/usr/bin/env node
// Runs the app against scripts/fake-supabase.mjs, so sign-in, onboarding and
// the inbox can be tried with no Supabase project. Development only.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const port = process.env.FAKE_SUPABASE_PORT ?? "54321";
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${port}`,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fake-publishable-key",
  SUPABASE_SECRET_KEY: "fake-secret-key",
  APP_URL: process.env.APP_URL ?? "http://localhost:3000",
  // Development only: signs approval links, fills the inbox with sample
  // reviews, and writes emails to apps/web/.emails instead of sending them.
  APPROVAL_LINK_SECRET: process.env.APPROVAL_LINK_SECRET ?? "dev-only-approval-secret-not-for-production-use",
  REVIEWIRO_SAMPLE_REVIEWS: "1",
  EMAIL_OUTBOX_DIR: process.env.EMAIL_OUTBOX_DIR || ".emails",
  // New waitlist sign-ups are noted in the outbox folder, like other emails.
  WAITLIST_NOTIFY_EMAIL: process.env.WAITLIST_NOTIFY_EMAIL ?? "hello@reviewiro.com",
  // Never send real email from the fake setup, even if .env.local has a
  // Resend key. A value set here wins over .env.local.
  RESEND_API_KEY: "",
  NO_PROXY: `localhost,127.0.0.1${process.env.NO_PROXY ? `,${process.env.NO_PROXY}` : ""}`,
};

const fake = spawn(process.execPath, [fileURLToPath(new URL("./fake-supabase.mjs", import.meta.url))], { env, stdio: "inherit" });
const next = spawn("npx", ["next", "dev"], { env, stdio: "inherit" });
const stop = () => { fake.kill(); next.kill(); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
next.on("exit", (code) => { fake.kill(); process.exit(code ?? 0); });
