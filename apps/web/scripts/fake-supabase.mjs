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
 * Tables are plain arrays with a small PostgREST in front, and the database
 * functions the app calls (create_organization, approve_reply,
 * consume_approval_token) are copied in JavaScript. The real rules are
 * tested against Postgres in supabase/tests.
 */

import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";

const PORT = Number(process.env.FAKE_SUPABASE_PORT ?? 54321);
const GOOGLE_USER = { email: "priya@example.com", full_name: "Priya Shah" };

/** @type {Map<string, any>} */ const users = new Map(); // by id
/** @type {Map<string, string>} */ const pending = new Map(); // token_hash or code → user id
const lastLinks = new Map(); // email → link
const tables = {
  organizations: [],
  members: [],
  google_connections: [],
  locations: [],
  reviews: [],
  drafts: [],
  approvals: [],
  approval_tokens: [],
  posted_replies: [],
  audit_log: [],
  waitlist: [],
  check_up_usage: [],
};
const organizations = { get: (id) => tables.organizations.find((o) => o.id === id) };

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

// ─── A small in-memory PostgREST ─────────────────────────────────────────
// Understands what the app sends: eq/neq/in/is filters, order, limit,
// Prefer: return=representation, and single-row (object) responses.

const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

function parseFilters(url) {
  const out = [];
  for (const [key, value] of url.searchParams) {
    if (RESERVED.has(key)) continue;
    const dot = value.indexOf(".");
    out.push({ key, op: value.slice(0, dot), arg: value.slice(dot + 1) });
  }
  return out;
}

function matchOne(row, { key, op, arg }) {
  const value = row[key];
  if (op === "eq") return String(value) === arg;
  if (op === "neq") return String(value) !== arg;
  if (op === "is") return arg === "null" ? value === null || value === undefined : String(value) === arg;
  if (op === "in") {
    const list = arg.replace(/^\(|\)$/g, "").split(",").map((v) => v.replace(/^"|"$/g, ""));
    return list.includes(String(value));
  }
  if (op === "gte") return String(value) >= arg;
  if (op === "lte") return String(value) <= arg;
  return true;
}

const matchesAll = (row, list) => list.every((f) => matchOne(row, f));

function reply(req, res, rows) {
  const wantsOne = (req.headers.accept ?? "").includes("vnd.pgrst.object");
  if (!wantsOne) return send(res, 200, rows);
  if (rows.length !== 1) return send(res, 406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" });
  return send(res, 200, rows[0]);
}

function sortAndLimit(rows, url) {
  let out = [...rows];
  const order = url.searchParams.get("order");
  if (order) {
    const keys = order.split(",").map((part) => {
      const [col, dir] = part.split(".");
      return { col, desc: dir === "desc" };
    });
    out.sort((a, b) => {
      for (const { col, desc } of keys) {
        if (a[col] === b[col]) continue;
        const cmp = String(a[col] ?? "") < String(b[col] ?? "") ? -1 : 1;
        return desc ? -cmp : cmp;
      }
      return 0;
    });
  }
  const limit = Number(url.searchParams.get("limit"));
  if (limit) out = out.slice(0, limit);
  return out;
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

/** Column defaults the database would fill in. */
function withDefaults(table, row) {
  const base = { id: randomUUID(), created_at: now(), updated_at: now(), ...row };
  if (table === "reviews") base.status ??= "needs_reply", base.existing_reply_risky ??= false, base.existing_reply ??= null;
  if (table === "approvals") {
    base.status ??= "pending";
    base.expires_at ??= new Date(Date.now() + 864e5).toISOString();
    base.decided_by ??= null, base.decided_via ??= null, base.decided_at ??= null, base.note ??= null;
  }
  if (table === "approval_tokens") base.used_at ??= null, base.expires_at ??= new Date(Date.now() + 864e5).toISOString();
  if (table === "posted_replies") base.state ??= "verifying", base.posted_at ??= now(), base.policy_violation ??= null;
  if (table === "locations") base.is_active ??= true, base.phone ??= null;
  if (table === "members") base.email_alerts ??= true;
  if (table === "waitlist") {
    delete base.updated_at;
    base.business_name ??= null, base.business_type ??= null, base.source ??= null, base.ip_hash ??= null;
    base.place_id ??= null, base.recheck_requested ??= false;
  }
  if (table === "check_up_usage") delete base.updated_at, base.ip_hash ??= null;
  return base;
}

/** Generated columns, worked out on read like the database does. */
function computed(table, row) {
  if (table === "reviews") {
    const s = row.status;
    const tab =
      s === "needs_reply" || s === "awaiting_approval" ? "needs_reply"
      : s === "held" || (s === "had_reply" && row.existing_reply_risky) ? "needs_fix"
      : ["approved", "posted", "live", "had_reply"].includes(s) ? "replied"
      : null;
    return { ...row, inbox_tab: tab };
  }
  if (table === "members" && row.org_id) return { ...row, organizations: organizations.get(row.org_id) ?? null };
  return row;
}

/** The checker backstop: require_checked_draft(). */
function checkedDraftOrError(row) {
  const draft = tables.drafts.find((d) => d.id === row.draft_id);
  if (!draft?.check_passed) return { code: "23514", message: "Draft did not pass checkReply()" };
  return null;
}

function returnRows(req, res, status, rows) {
  const wantsRows = (req.headers.prefer ?? "").includes("return=representation");
  if (!wantsRows) return send(res, status === 200 ? 204 : status);
  return reply(req, res, rows);
}

const RPC = {
  create_organization(input) {
    const existing = tables.members.find((m) => m.user_id === input.p_user_id);
    if (existing) return existing.org_id;
    const org = withDefaults("organizations", {
      name: input.p_name.trim(),
      business_type: input.p_business_type,
      tone: "warm",
      sign_off: null,
      phone: null,
      onboarding_completed_at: null,
    });
    tables.organizations.push(org);
    tables.members.push(withDefaults("members", {
      org_id: org.id,
      user_id: input.p_user_id,
      role: "owner",
      display_name: input.p_display_name || null,
      email: input.p_email.trim().toLowerCase(),
    }));
    tables.audit_log.push({ org_id: org.id, action: "organization.created" });
    return org.id;
  },

  consume_approval_token({ p_token_hash }) {
    const token = tables.approval_tokens.find((t) => t.token_hash === p_token_hash);
    if (!token || token.used_at || new Date(token.expires_at) <= new Date()) return [];
    token.used_at = now();
    return [token];
  },

  approve_reply({ p_org_id, p_review_id, p_draft_id, p_user_id, p_via }) {
    const review = tables.reviews.find((r) => r.id === p_review_id && r.org_id === p_org_id);
    if (!review) throw Object.assign(new Error("Review not found"), { code: "P0002" });
    if (["approved", "posted", "live"].includes(review.status)) return null;
    const draft = tables.drafts.find((d) => d.id === p_draft_id && d.review_id === p_review_id);
    if (!draft) throw Object.assign(new Error("Draft is not for this review"), { code: "23503" });
    if (!draft.check_passed) throw Object.assign(new Error("Draft did not pass checkReply()"), { code: "23514" });

    for (const a of tables.approvals) {
      if (a.review_id === p_review_id && a.status === "pending" && a.draft_id !== p_draft_id) {
        a.status = "expired";
        a.note = "Replaced by a newer reply";
      }
    }
    const decided = { status: "approved", decided_by: p_user_id, decided_via: p_via, decided_at: now() };
    let approval = tables.approvals.find((a) => a.review_id === p_review_id && a.draft_id === p_draft_id && a.status === "pending");
    if (approval) Object.assign(approval, decided);
    else {
      approval = withDefaults("approvals", { org_id: p_org_id, review_id: p_review_id, draft_id: p_draft_id, requested_by: p_user_id, ...decided });
      tables.approvals.push(approval);
    }
    const ids = new Set(tables.approvals.filter((a) => a.review_id === p_review_id).map((a) => a.id));
    for (const t of tables.approval_tokens) if (!t.used_at && ids.has(t.approval_id)) t.used_at = now();
    review.status = "approved";
    tables.audit_log.push({ org_id: p_org_id, action: "approval.approved", actor_kind: p_via === "email" ? "email_link" : "user" });
    return approval.id;
  },
};

async function handleRest(req, res, url) {
  const path = url.pathname.replace("/rest/v1", "");

  if (path.startsWith("/rpc/") && req.method === "POST") {
    const fn = RPC[path.slice(5)];
    if (!fn) return send(res, 404, { message: `fake-supabase: no rpc ${path}` });
    try {
      return send(res, 200, fn(await body(req)));
    } catch (error) {
      return send(res, 400, { code: error.code ?? "P0001", message: error.message });
    }
  }

  const table = path.slice(1);
  const rows = tables[table];
  if (!rows) return send(res, 404, { message: `fake-supabase: no table ${table}` });
  const where = parseFilters(url);

  if (req.method === "HEAD") {
    // select(..., { count: "exact", head: true })
    const n = rows.filter((r) => matchesAll(r, where)).length;
    res.writeHead(200, { "content-range": n === 0 ? "*/0" : `0-${n - 1}/${n}` });
    return res.end();
  }

  if (req.method === "GET") {
    return reply(req, res, sortAndLimit(rows.filter((r) => matchesAll(r, where)), url).map((r) => computed(table, r)));
  }

  if (req.method === "POST") {
    const input = await body(req);
    const list = (Array.isArray(input) ? input : [input]).map((row) => withDefaults(table, row));
    if (table === "approvals" || table === "posted_replies") {
      for (const row of list) {
        const problem = checkedDraftOrError(row);
        if (problem) return send(res, 400, problem);
      }
    }
    // Upserts: on_conflict=<column> with Prefer: resolution=ignore-duplicates
    // skips rows whose column value is already taken (the waitlist's email).
    const conflict = url.searchParams.get("on_conflict");
    if (conflict && (req.headers.prefer ?? "").includes("resolution=ignore-duplicates")) {
      const fresh = list.filter((row) => !rows.some((r) => r[conflict] === row[conflict]));
      rows.push(...fresh);
      return returnRows(req, res, 201, fresh.map((r) => computed(table, r)));
    }
    if (table === "waitlist" && list.some((row) => rows.some((r) => r.email === row.email))) {
      return send(res, 409, { code: "23505", message: "duplicate key value violates unique constraint" });
    }
    if (table === "approvals" && list.some((row) => row.status === "pending" &&
        rows.some((r) => r.review_id === row.review_id && r.status === "pending"))) {
      return send(res, 409, { code: "23505", message: "only one pending approval per review" });
    }
    rows.push(...list);
    return returnRows(req, res, 201, list.map((r) => computed(table, r)));
  }

  if (req.method === "PATCH") {
    const patch = await body(req);
    const hit = rows.filter((r) => matchesAll(r, where));
    for (const row of hit) Object.assign(row, patch, { updated_at: now() });
    return returnRows(req, res, 200, hit.map((r) => computed(table, r)));
  }

  if (req.method === "DELETE") {
    const keep = rows.filter((r) => !matchesAll(r, where));
    tables[table] = keep;
    return send(res, 204);
  }

  return send(res, 405, { message: `fake-supabase: ${req.method} not supported` });
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  try {
    if (url.pathname === "/__last-link") return send(res, 200, { link: lastLinks.get(url.searchParams.get("email")) ?? null });
    if (url.pathname === "/__state") return send(res, 200, tables);
    if (url.pathname.startsWith("/auth/v1")) return await handleAuth(req, res, url);
    if (url.pathname.startsWith("/rest/v1")) return await handleRest(req, res, url);
    send(res, 404, { message: "fake-supabase: unknown path" });
  } catch (error) {
    console.error(error);
    send(res, 500, { message: String(error) });
  }
}).listen(PORT, () => console.log(`Fake Supabase on http://localhost:${PORT} (development only)`));
