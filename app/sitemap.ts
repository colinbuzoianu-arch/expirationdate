import type { MetadataRoute } from "next";

const BASE_URL = "https://getexpirationdate.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = {
    en: `${BASE_URL}/`,
    ro: `${BASE_URL}/ro`,
    de: `${BASE_URL}/de`,
  };
  const lastModified = new Date();

  return [
    { url: `${BASE_URL}/`, lastModified, alternates: { languages } },
    { url: `${BASE_URL}/ro`, lastModified, alternates: { languages } },
    { url: `${BASE_URL}/de`, lastModified, alternates: { languages } },
  ];
}
