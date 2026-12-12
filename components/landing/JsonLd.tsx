// Structured data for search engines: the product, the company and the FAQ,
// in the page's language. Only facts that are true on the page — no prices,
// ratings or review counts that GED doesn't have.

import { CONTACT_EMAIL, SITE_URL, type LandingCopy } from "@/lib/landing/copy";

export function JsonLd({ copy }: { copy: LandingCopy }) {
  const url = `${SITE_URL}${copy.path === "/" ? "/" : copy.path}`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#org`,
        name: "Verumsell SRL",
        url: SITE_URL,
        email: CONTACT_EMAIL,
        logo: `${SITE_URL}/favicon.svg`,
        address: { "@type": "PostalAddress", addressLocality: "Timișoara", addressCountry: "RO" },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#app`,
        name: "GED — Get Expiration Date",
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "Occupational safety and health compliance",
        operatingSystem: "Web",
        url,
        inLanguage: copy.locale,
        availableLanguage: ["ro", "de", "en"],
        description: copy.meta.description,
        publisher: { "@id": `${SITE_URL}/#org` },
        featureList: [
          copy.how.steps.map((s) => s.t).join(" · "),
          copy.features.alerts.t,
          copy.features.scan.t,
          copy.features.qr.t,
          copy.inspection.eyebrow,
          copy.security.items.map((s) => s.t).join(" · "),
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        inLanguage: copy.locale,
        mainEntity: copy.faq.items.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output with "<" escaped cannot close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
    />
  );
}
