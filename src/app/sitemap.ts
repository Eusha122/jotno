import type { MetadataRoute } from "next";
import { ROUTES, siteUrl } from "@/lib/routes";
export default function sitemap(): MetadataRoute.Sitemap { return ROUTES.filter((r) => r.group !== "machine" && !r.path.startsWith("/demo-")).map((r) => ({ url: siteUrl() + (r.path === "/" ? "" : r.path), changeFrequency: "weekly" as const })); }
