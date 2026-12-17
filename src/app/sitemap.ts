import type { MetadataRoute } from "next";
import provenance from "@/data/provenance.json";
import { ROUTES, siteUrl } from "@/lib/routes";
/** Public pages plus the two files for AI evaluators. Demo routes only redirect, so they are left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.filter((r) => !r.path.startsWith("/demo-") && (r.group !== "machine" || ["/judge.json", "/llms.txt"].includes(r.path))).map((r) => ({
    url: siteUrl() + (r.path === "/" ? "" : r.path), lastModified: provenance.generatedAt, changeFrequency: "weekly" as const,
    priority: r.path === "/" ? 1 : r.group === "evidence" || r.path === "/app" ? 0.8 : 0.6,
  }));
}
