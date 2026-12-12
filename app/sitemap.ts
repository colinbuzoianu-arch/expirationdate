import type { MetadataRoute } from "next";
import { LANGUAGE_ALTERNATES, CHECK_ALTERNATES } from "@/lib/landing/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const { "x-default": _home, ...home } = LANGUAGE_ALTERNATES;
  const { "x-default": _check, ...check } = CHECK_ALTERNATES;
  return [
    ...Object.values(home).map((url) => ({ url, lastModified, changeFrequency: "weekly" as const, priority: 1, alternates: { languages: home } })),
    ...Object.values(check).map((url) => ({ url, lastModified, changeFrequency: "monthly" as const, priority: 0.8, alternates: { languages: check } })),
  ];
}
