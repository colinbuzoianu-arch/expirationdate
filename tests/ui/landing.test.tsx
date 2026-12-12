import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, prefetch: _p, ...r }: any) => <a href={href} {...r}>{children}</a> }));

const { Landing } = await import("@/components/landing/Landing");
const { LANDING_COPY } = await import("@/lib/landing/copy");
const { landingMetadata } = await import("@/lib/landing/metadata");

describe.each(["en", "ro", "de"] as const)("landing page (%s)", (locale) => {
  const html = renderToStaticMarkup(<Landing locale={locale} />);

  it("never links to the sandbox or the demo tenant", () => {
    expect(html).not.toMatch(/href="[^"]*sandbox/);
    expect(html).not.toMatch(/href="\/demo/);
  });

  it("has exactly one h1, and sends visitors to the free check and the demo form", () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(`href="${LANDING_COPY[locale].checkPath}"`);
    expect(html).toContain('id="cta"');
  });

  it("carries valid structured data with the FAQ in its own language", () => {
    const json = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1];
    const graph = JSON.parse(json)["@graph"];
    expect(graph.map((g: { "@type": string }) => g["@type"])).toEqual(["Organization", "SoftwareApplication", "FAQPage"]);
    expect(graph[2].mainEntity[0].name).toBe(LANDING_COPY[locale].faq.items[0].q);
  });

  it("has a title and description sized for search results, and hreflang for all three", () => {
    const m = landingMetadata(locale);
    const title = (m.title as { absolute: string }).absolute;
    expect(title.length).toBeLessThanOrEqual(72);
    expect(String(m.description).length).toBeLessThanOrEqual(200);
    expect(Object.keys(m.alternates!.languages!)).toEqual(["en", "ro", "de", "x-default"]);
  });
});

it("the Romanian and German pages don't fall back to English", () => {
  const ro = renderToStaticMarkup(<Landing locale="ro" />);
  const de = renderToStaticMarkup(<Landing locale="de" />);
  for (const phrase of ["Book a demo", "How it works", "Inspection pack", "Questions safety managers"]) {
    expect(ro).not.toContain(phrase);
    expect(de).not.toContain(phrase);
  }
});
