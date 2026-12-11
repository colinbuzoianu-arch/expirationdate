/**
 * The bulk-selection controls are new UI on the register, so they get the
 * same check as everything else there: no English in RO or DE, including
 * what a screen reader announces for every row's checkbox.
 */
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator, type Locale } from "@/lib/i18n";
import { RegisterRows } from "@/components/app/RegisterRows";
import { BulkBar } from "@/components/app/BulkBar";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));

const ENGLISH = ["select", "selected", "all", "page", "bulk", "actions", "renew", "assign", "attach", "file", "clear"];

function render(locale: Locale): string {
  const t = createTranslator(locale);
  const ok = async () => ({ ok: true as const, message: "" });
  return renderToStaticMarkup(
    <>
      <BulkBar
        group="register"
        locale={locale}
        tenantId="tenant-A"
        members={[{ id: "u1", label: "Elena Munteanu" }]}
        actions={{ renew: ok, reassign: ok, attach: ok }}
      />
      <RegisterRows
        locale={locale}
        t={t}
        selectGroup="register"
        rows={[
          {
            id: "ob1",
            href: "#",
            title: "Verificare PRAM",
            subtitle: "",
            site: "Hala 1",
            owner: "Victor",
            date: "05.12.2026",
            type: "ELECTRICAL",
            status: "overdue",
            days: -6,
            evidenceCount: 0,
          },
        ]}
      />
    </>
  );
}

function words(html: string): Set<string> {
  const text = [
    html.replace(/<[^>]*>/g, " "),
    ...[...html.matchAll(/(?:aria-label|title)="([^"]*)"/g)].map((m) => m[1]),
  ].join(" ");
  return new Set(text.toLowerCase().match(/[a-zäöüßăâîșț]+/g) ?? []);
}

describe("bulk selection speaks the tenant's language", () => {
  for (const locale of ["ro", "de"] as const) {
    it(`has no English in ${locale}`, () => {
      const found = ENGLISH.filter((w) => words(render(locale)).has(w));
      expect(found).toEqual([]);
    });
  }

  it("gives every row's checkbox a spoken label naming the obligation", () => {
    const html = render("ro");
    expect(html.match(/data-bulk="register"/g)).toHaveLength(2); // table row + phone card
    expect(html).toContain('aria-label="Selectează Verificare PRAM"');
    expect(html).toContain("Selectează tot de pe pagină");
  });

  it("renders no checkboxes when the viewer may not edit", () => {
    const t = createTranslator("ro");
    const html = renderToStaticMarkup(
      <RegisterRows locale="ro" t={t} rows={[]} />
    );
    expect(html).not.toContain("data-bulk");
  });
});
