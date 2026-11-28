import type { MetadataRoute } from "next";
import { getPublicSiteUrl } from "@/lib/site-url";

const ROUTES = [
  { path: "", priority: 1.0, changeFrequency: "daily" as const },
  { path: "/register", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/login", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/edahabia", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/vault", priority: 0.9, changeFrequency: "daily" as const },
  { path: "/accounts", priority: 0.85, changeFrequency: "weekly" as const },
  { path: "/store", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/mobile", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/developer", priority: 0.75, changeFrequency: "monthly" as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getPublicSiteUrl();
  const lastModified = new Date();

  return ROUTES.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
