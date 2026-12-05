#!/usr/bin/env node
/**
 * A tiny stand-in for Supabase, for clicking through sign-in and onboarding
 * before a real Supabase project exists. Development only: it keeps
 * everything in memory, signs nothing, and accepts any key.
 *
 *   npm run dev:fake -w @reviewiro/web
 *
 * That starts this on http://localhost:54321 and the app on
 * http://localhost:3000 pointed at it. Email sign-in links are printed here
 * instead of being emailed. "Continue with Google" signs in a sample owner.
 *
 * It answers only the requests the app makes today. When the app starts
 * reading something new, add it here or use a real Supabase project.
 */

import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";

const PORT = Number(process.env.FAKE_SUPABASE_PORT ?? 54321);
const GOOGLE_USER = { email: "priya@maplegrovedental.com", full_name: "Priya Shah" };

/** @type {Map<string, any>} */ const users = new Map(); // by id
/** @type {Map<string, string>} */ const pending = new Map(); // token_hash or code → user id
const lastLinks = new Map(); // email → link
const organizations = new Map();
const members = [];
const auditLog = [];

const now = () => new Date().toISOString();
const b64url = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

function userByEmail(email, metadata = {}) {
  for (const user of users.values()) if (user.email === email) return user;
  const user = {
    id: randomUUID(),
    aud: "authenticated",
    role: "authenticated",
    email,
    email_confirmed_at: now(),
    app_metadata: { provider: "email" },
    user_metadata: metadata,
    created_at: now(),
    updated_at: now(),
  };
  users.set(user.id, user);
  return user;
}

function session(user) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const accessToken = `${b64url({ alg: "none", typ: "JWT" })}.${b64url({ sub: user.id, email: user.email, role: "authenticated", aud: "authenticated", exp })}.fake`;
  return {
    access_token: accessToken,
    refresh_token: `refresh-${user.id}`,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: exp,
    user,
  };
}

function userFromRequest(req) {
  const token = (req.headers.authorization ?? "").replace(/^Bearer /, "");
  try {
    const { sub } = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString());
    return users.get(sub) ?? null;
  } catch {
    return null;
  }
}

async function body(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

function send(res, status, data, headers = {}) {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(data === undefined ? "" : JSON.stringify(data));
}

/** PostgREST filters: ?col=eq.value */
function filters(url) {
  const out = {};
  for (const [key, value] of url.searchParams) {
    if (value.startsWith("eq.")) out[key] = value.slice(3);
  }
  return out;
}

const matches = (row, where) => Object.entries(where).every(([key, value]) => String(row[key]) === value);

function memberRow(member) {
  const org = organizations.get(member.org_id);
  return { ...member, organizations: org ? { ...org } : null };
}

function reply(req, res, rows) {
  const wantsOne = (req.headers.accept ?? "").includes("vnd.pgrst.object");
  if (!wantsOne) return send(res, 200, rows);
  if (rows.length !== 1) return send(res, 406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" });
  return send(res, 200, rows[0]);
}

async function handleAuth(req, res, url) {
  const path = url.pathname.replace("/auth/v1", "");

  if (path === "/otp" && req.method === "POST") {
    const { email, data } = await body(req);
    const user = userByEmail(String(email).toLowerCase(), data ?? {});
    const tokenHash = randomBytes(16).toString("hex");
    pending.set(tokenHash, user.id);
    const redirect = new URL(url.searchParams.get("redirect_to") ?? "http://localhost:3000/auth/callback?next=/onboarding");
    redirect.searchParams.set("token_hash", tokenHash);
    redirect.searchParams.set("type", "email");
    lastLinks.set(user.email, redirect.toString());
    console.log(`\n  Sign-in link for ${user.email}:\n  ${redirect}\n`);
    return send(res, 200, {});
  }

  if (path === "/verify" && req.method === "POST") {
    const { token_hash: tokenHash } = await body(req);
    const userId = pending.get(tokenHash);
    pending.delete(tokenHash);
    if (!userId) return send(res, 403, { code: "otp_expired", message: "Email link is invalid or has expired" });
    return send(res, 200, session(users.get(userId)));
  }

  if (path === "/authorize" && req.method === "GET") {
    const user = userByEmail(GOOGLE_USER.email, { full_name: GOOGLE_USER.full_name });
    user.app_metadata = { provider: "google" };
    const code = randomBytes(16).toString("hex");
    pending.set(code, user.id);
    const redirect = new URL(url.searchParams.get("redirect_to"));
    redirect.searchParams.set("code", code);
    res.writeHead(302, { location: redirect.toString() });
    return res.end();
  }

  if (path === "/token" && req.method === "POST") {
    const grant = url.searchParams.get("grant_type");
    const input = await body(req);
    if (grant === "pkce") {
      const userId = pending.get(input.auth_code);
      pending.delete(input.auth_code);
      if (!userId) return send(res, 400, { code: "flow_state_not_found", message: "invalid flow state" });
      return send(res, 200, session(users.get(userId)));
    }
    if (grant === "refresh_token") {
      const user = users.get(String(input.refresh_token).replace("refresh-", ""));
      return user ? send(res, 200, session(user)) : send(res, 400, { code: "refresh_token_not_found" });
    }
  }

  if (path === "/user" && req.method === "GET") {
    const user = userFromRequest(req);
    return user ? send(res, 200, user) : send(res, 401, { code: "bad_jwt", message: "invalid JWT" });
  }

  if (path === "/logout") return send(res, 204);

  return send(res, 404, { message: `fake-supabase: no auth route for ${req.method} ${path}` });
}

async function handleRest(req, res, url) {
  const path = url.pathname.replace("/rest/v1", "");
  const where = filters(url);

  if (path === "/rpc/create_organization" && req.method === "POST") {
    const input = await body(req);
    const existing = members.find((m) => m.user_id === input.p_user_id);
    if (existing) return send(res, 200, existing.org_id);
    const org = {
      id: randomUUID(),
      name: input.p_name.trim(),
      business_type: input.p_business_type,
      tone: "warm",
      sign_off: null,
      phone: null,
      onboarding_completed_at: null,
      created_at: now(),
    };
    organizations.set(org.id, org);
    members.push({
      id: randomUUID(),
      org_id: org.id,
      user_id: input.p_user_id,
      role: "owner",
      display_name: input.p_display_name || null,
      email: input.p_email.trim().toLowerCase(),
      email_alerts: true,
      created_at: now(),
    });
    auditLog.push({ org_id: org.id, action: "organization.created" });
    return send(res, 200, org.id);
  }

  if (path === "/members") {
    const rows = members.filter((m) => matches(m, where));
    if (req.method === "GET") return reply(req, res, rows.map(memberRow));
    if (req.method === "PATCH") {
      const patch = await body(req);
      for (const row of rows) Object.assign(row, patch);
      return send(res, 204);
    }
  }

  if (path === "/organizations") {
    const rows = [...organizations.values()].filter((o) => matches(o, where));
    if (req.method === "GET") return reply(req, res, rows);
    if (req.method === "PATCH") {
      const patch = await body(req);
      for (const row of rows) Object.assign(row, patch);
      return send(res, 204);
    }
  }

  if (path === "/audit_log" && req.method === "POST") {
    auditLog.push(await body(req));
    return send(res, 201);
  }

  return send(res, 404, { message: `fake-supabase: no rest route for ${req.method} ${path}` });
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  try {
    if (url.pathname === "/__last-link") return send(res, 200, { link: lastLinks.get(url.searchParams.get("email")) ?? null });
    if (url.pathname === "/__state") return send(res, 200, { organizations: [...organizations.values()], members, auditLog });
    if (url.pathname.startsWith("/auth/v1")) return await handleAuth(req, res, url);
    if (url.pathname.startsWith("/rest/v1")) return await handleRest(req, res, url);
    send(res, 404, { message: "fake-supabase: unknown path" });
  } catch (error) {
    console.error(error);
    send(res, 500, { message: String(error) });
  }
}).listen(PORT, () => console.log(`Fake Supabase on http://localhost:${PORT} (development only)`));
