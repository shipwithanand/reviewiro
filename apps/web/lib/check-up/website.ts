import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { WebsiteFacts } from "@reviewiro/core";
import { isPublicAddress } from "./addresses";
import { phoneOnPage } from "./phones";

/**
 * Reads the business's own home page and checks it shows the same phone
 * number as Google. The address comes from Google, but it's still a link we
 * didn't write, so: http(s) only, public addresses only, at most 3 redirects,
 * 5 seconds and 1 MB.
 */
export async function readWebsite(url: string | null | undefined, phone: string | null | undefined): Promise<WebsiteFacts> {
  if (!url) return "none";
  if (!phone) return "unreadable";
  try {
    const html = await fetchPublicPage(url);
    if (html === null) return "unreadable";
    return phoneOnPage(html, phone) ? "match" : "mismatch";
  } catch {
    return "unreadable";
  }
}

const MAX_BYTES = 1_000_000;

async function fetchPublicPage(start: string): Promise<string | null> {
  let url = new URL(start);
  for (let hop = 0; hop < 4; hop++) {
    if (!(await isPublicUrl(url))) return null;
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
      headers: { "User-Agent": "ReviewiroCheckUp/1.0 (+https://reviewiro.com/check-up)", Accept: "text/html" },
    });
    if (response.status >= 300 && response.status < 400) {
      const next = response.headers.get("location");
      if (!next) return null;
      url = new URL(next, url);
      continue;
    }
    if (!response.ok || !(response.headers.get("content-type") ?? "").includes("html")) return null;
    return readCapped(response);
  }
  return null;
}

async function readCapped(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  await reader.cancel().catch(() => {});
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_BYTES));
}

async function isPublicUrl(url: URL): Promise<boolean> {
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== "80" && url.port !== "443") return false;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map((a) => a.address);
  return addresses.length > 0 && addresses.every(isPublicAddress);
}

