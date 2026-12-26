import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/coach/", "/dashboard", "/profile"] }, sitemap: `${process.env.URL ?? "http://localhost:3000"}/sitemap.xml` };
}
