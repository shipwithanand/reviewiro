import { describe, expect, it } from "vitest";
import { readHosts, routeForHost } from "./route";

const hosts = readHosts("https://reviewiro.com", "https://app.reviewiro.com")!;

describe("readHosts", () => {
  it("is off when APP_URL is unset or the same host", () => {
    expect(readHosts("https://reviewiro.com", undefined)).toBeNull();
    expect(readHosts("https://reviewiro.com", "https://reviewiro.com/")).toBeNull();
  });

  it("reads both hosts", () => {
    expect(hosts).toEqual({ marketing: "reviewiro.com", app: "app.reviewiro.com" });
  });
});

describe("routeForHost", () => {
  it("sends Settings and Help from reviewiro.com to the app", () => {
    expect(routeForHost(hosts, "reviewiro.com", "/settings", "")).toEqual({
      kind: "redirect",
      url: "https://app.reviewiro.com/settings",
    });
    expect(routeForHost(hosts, "reviewiro.com", "/help", "")).toEqual({
      kind: "redirect",
      url: "https://app.reviewiro.com/help",
    });
    expect(routeForHost(hosts, "app.reviewiro.com", "/settings", "")).toEqual({ kind: "app" });
  });

  it("leaves marketing pages on reviewiro.com", () => {
    expect(routeForHost(hosts, "reviewiro.com", "/", "")).toEqual({ kind: "pass" });
    expect(routeForHost(hosts, "reviewiro.com", "/pricing", "")).toEqual({ kind: "pass" });
    expect(routeForHost(hosts, "reviewiro.com", "/early-access", "")).toEqual({ kind: "pass" });
  });

  it("sends product pages from reviewiro.com to the app, keeping the query", () => {
    expect(routeForHost(hosts, "reviewiro.com", "/sign-in", "")).toEqual({
      kind: "redirect",
      url: "https://app.reviewiro.com/sign-in",
    });
    expect(routeForHost(hosts, "reviewiro.com", "/auth/callback", "?code=abc&next=/onboarding")).toEqual({
      kind: "redirect",
      url: "https://app.reviewiro.com/auth/callback?code=abc&next=/onboarding",
    });
    expect(routeForHost(hosts, "reviewiro.com", "/approve/tok.123", "")).toEqual({
      kind: "redirect",
      url: "https://app.reviewiro.com/approve/tok.123",
    });
  });

  it("serves product pages on the app address, marked as app", () => {
    expect(routeForHost(hosts, "app.reviewiro.com", "/inbox", "")).toEqual({ kind: "app" });
    expect(routeForHost(hosts, "app.reviewiro.com", "/inbox/42/edit", "")).toEqual({ kind: "app" });
    expect(routeForHost(hosts, "app.reviewiro.com", "/onboarding/business", "")).toEqual({ kind: "app" });
  });

  it("sends marketing pages from the app address back to reviewiro.com", () => {
    expect(routeForHost(hosts, "app.reviewiro.com", "/pricing", "")).toEqual({
      kind: "redirect",
      url: "https://reviewiro.com/pricing",
    });
  });

  it("sends the bare app address to sign-in", () => {
    expect(routeForHost(hosts, "app.reviewiro.com", "/", "")).toEqual({
      kind: "redirect",
      url: "https://app.reviewiro.com/sign-in",
    });
  });

  it("does not confuse lookalike paths", () => {
    expect(routeForHost(hosts, "reviewiro.com", "/inboxes", "")).toEqual({ kind: "pass" });
  });

  it("leaves assets alone on both addresses", () => {
    expect(routeForHost(hosts, "reviewiro.com", "/_next/static/x.js", "")).toEqual({ kind: "pass" });
    expect(routeForHost(hosts, "app.reviewiro.com", "/_next/static/x.js", "")).toEqual({ kind: "app" });
  });

  it("leaves other hosts alone (localhost, previews)", () => {
    expect(routeForHost(hosts, "localhost:3000", "/inbox", "")).toEqual({ kind: "pass" });
    expect(routeForHost(hosts, "reviewiro-git-x.vercel.app", "/pricing", "")).toEqual({ kind: "pass" });
    expect(routeForHost(null, "reviewiro.com", "/inbox", "")).toEqual({ kind: "pass" });
  });
});
