import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.URL ?? "http://localhost:3000";
  return ["", "/coaching", "/subscriptions", "/login", "/register", "/privacy", "/terms"].map((path) => ({ url: base + path }));
}
