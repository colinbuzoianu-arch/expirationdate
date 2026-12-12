import type { MetadataRoute } from "next";

const BASE_URL = "https://getexpirationdate.com";

// The marketing pages are for search engines; the app, the demo tenants, the
// sandboxes and scanned QR tags are not.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/onboarding", "/api/", "/auth/", "/login", "/t/", "/sandbox", "/en/sandbox", "/de/sandbox", "/demo", "/demo-de", "/digest"],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
