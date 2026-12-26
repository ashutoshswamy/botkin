import type { MetadataRoute } from "next";
import { COLLECTIONS } from "@/lib/cast";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/docs", "/studio", ...COLLECTIONS.map((c) => `/collections/${c.slug}`)].map((path) => ({ url: SITE + path }));
}
