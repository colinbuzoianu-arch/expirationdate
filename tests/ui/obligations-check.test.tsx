import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, prefetch: _p, ...r }: any) => <a href={href} {...r}>{children}</a> }));

const { CheckPage } = await import("@/components/landing/check/CheckPage");
const { CHECK_COPY, pluralOf } = await import("@/lib/landing/check-copy");
const { checkMetadata } = await import("@/lib/landing/metadata");
const { getCatalogue } = await import("@/lib/catalogue");

const universalCount = (c: "RO" | "DE") => getCatalogue(c).filter((e) => "always" in e.triggers).length;

describe.each(["en", "ro", "de"] as const)("free obligations check (%s)", (locale) => {
  const html = renderToStaticMarkup(<CheckPage locale={locale} />);

  it("is one page with one h1, the quiz's first question, and no sandbox links", () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(CHECK_COPY[locale].wizard.country.q);
    expect(html).not.toMatch(/href="[^"]*sandbox/);
  });

  it("server-renders the obligations every employer has, straight from the catalogue", () => {
    const rows = html.match(/<li><span class="ck-item-title">/g)?.length ?? 0;
    const expected = locale === "ro" ? universalCount("RO") : locale === "de" ? universalCount("DE") : universalCount("RO") + universalCount("DE");
    expect(rows).toBe(expected);
    expect(html).toContain(locale === "de" ? "ArbSchG" : "Legea 319/2006");
  });

  it("carries WebApplication, breadcrumb and FAQ structured data", () => {
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1])["@graph"];
    expect(graph.map((g: { "@type": string }) => g["@type"])).toEqual(["WebApplication", "BreadcrumbList", "FAQPage"]);
    expect(graph[0].isAccessibleForFree).toBe(true);
  });

  it("is indexable, with a canonical and hreflang across the three languages", () => {
    const m = checkMetadata(locale);
    expect(m.robots).toMatchObject({ index: true });
    expect(Object.keys(m.alternates!.languages!)).toEqual(["en", "ro", "de", "x-default"]);
  });
});

it("plural forms follow each language", () => {
  const forms = CHECK_COPY.ro.wizard.count;
  expect(pluralOf("ro", 1, forms)).toBe("1 obligație");
  expect(pluralOf("ro", 14, forms)).toBe("14 obligații");
  expect(pluralOf("ro", 23, forms)).toBe("23 de obligații");
  expect(pluralOf("de", 1, CHECK_COPY.de.wizard.count)).toBe("1 Pflicht");
});
