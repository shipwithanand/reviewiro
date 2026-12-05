/**
 * Splits the site across two addresses:
 *   reviewiro.com      marketing pages (home, pricing, early access, legal)
 *   app.reviewiro.com  the product (sign-in, onboarding, inbox, approve links)
 *
 * Both addresses point at the same Vercel project. The proxy calls
 * routeForHost() on each request and sends a page to its proper address.
 * Any other host (localhost, vercel.app previews) is left alone, so local
 * development and preview links keep working on one address.
 */

/** Paths that belong to the product. Everything else is marketing. */
const APP_PATHS = ["/sign-in", "/sign-up", "/auth", "/onboarding", "/inbox", "/settings", "/help", "/approve"];

/** Paths both addresses serve as they are (assets, icons, robots). */
const SHARED_PATHS = ["/_next", "/_vercel", "/icon.svg", "/favicon.ico", "/robots.txt", "/sitemap.xml"];

export interface Hosts {
  marketing: string;
  app: string;
}

export type HostRoute =
  | { kind: "pass" }
  | { kind: "redirect"; url: string }
  /** The product address: serve the page, but keep it out of search results. */
  | { kind: "app" };

function startsWithPath(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isAppPath(pathname: string): boolean {
  return APP_PATHS.some((p) => startsWithPath(pathname, p));
}

function isSharedPath(pathname: string): boolean {
  return SHARED_PATHS.some((p) => startsWithPath(pathname, p));
}

/**
 * Reads the two hosts from the site address and APP_URL. Returns null when
 * they are the same host (one address for everything) or APP_URL is unset.
 */
export function readHosts(siteUrl: string, appUrl: string | undefined): Hosts | null {
  if (!appUrl?.trim()) return null;
  const marketing = new URL(siteUrl).host;
  const app = new URL(appUrl.trim()).host;
  if (marketing === app) return null;
  return { marketing, app };
}

export function routeForHost(hosts: Hosts | null, host: string, pathname: string, search: string): HostRoute {
  if (!hosts) return { kind: "pass" };
  const onApp = host === hosts.app;
  const onMarketing = host === hosts.marketing;
  if (!onApp && !onMarketing) return { kind: "pass" };
  if (isSharedPath(pathname)) return onApp ? { kind: "app" } : { kind: "pass" };

  if (onMarketing) {
    return isAppPath(pathname) ? { kind: "redirect", url: `https://${hosts.app}${pathname}${search}` } : { kind: "pass" };
  }

  // On the product address.
  if (pathname === "/") return { kind: "redirect", url: `https://${hosts.app}/sign-in${search}` };
  if (!isAppPath(pathname)) return { kind: "redirect", url: `https://${hosts.marketing}${pathname}${search}` };
  return { kind: "app" };
}
