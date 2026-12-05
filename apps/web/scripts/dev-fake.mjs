#!/usr/bin/env node
// Runs the app against scripts/fake-supabase.mjs, so sign-in and onboarding
// can be tried with no Supabase project. Development only.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const port = process.env.FAKE_SUPABASE_PORT ?? "54321";
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${port}`,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fake-publishable-key",
  SUPABASE_SECRET_KEY: "fake-secret-key",
  APP_URL: process.env.APP_URL ?? "http://localhost:3000",
  NO_PROXY: `localhost,127.0.0.1${process.env.NO_PROXY ? `,${process.env.NO_PROXY}` : ""}`,
};

const fake = spawn(process.execPath, [fileURLToPath(new URL("./fake-supabase.mjs", import.meta.url))], { env, stdio: "inherit" });
const next = spawn("npx", ["next", "dev"], { env, stdio: "inherit" });
const stop = () => { fake.kill(); next.kill(); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
next.on("exit", (code) => { fake.kill(); process.exit(code ?? 0); });
