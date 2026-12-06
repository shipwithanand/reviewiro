import type { MetadataRoute } from "next";
import { guides } from "@/lib/guides";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/pricing", "/guides", "/early-access", "/about", "/contact", "/privacy", "/terms"].map((path) => ({
    url: `${site.url}${path}`,
  }));
  const articles = guides.map((g) => ({ url: `${site.url}/guides/${g.slug}`, lastModified: g.published }));
  return [...pages, ...articles];
}
