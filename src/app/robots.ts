import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: "/admin/",
      },
    ],
    sitemap: "https://wafi-dental-care.fajaraji2515.workers.dev/sitemap.xml",
  };
}
