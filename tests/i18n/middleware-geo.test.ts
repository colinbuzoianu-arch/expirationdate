import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/supabase/middleware", () => ({ updateSession: async () => ({ response: new Response(), user: null }) }));
const { middleware } = await import("../../middleware");
const { LOCALE_COOKIE } = await import("@/lib/i18n/detect");

function visit(path: string, opts: { country?: string; cookie?: string } = {}) {
  const headers = new Headers();
  if (opts.country) headers.set("x-vercel-ip-country", opts.country);
  if (opts.cookie) headers.set("cookie", opts.cookie);
  return middleware(new NextRequest(`https://getexpirationdate.com${path}`, { headers }));
}

describe("language by location at /", () => {
  it("Romania goes to /ro, DACH to /de, everyone else stays on English", async () => {
    expect((await visit("/", { country: "RO" })).headers.get("location")).toBe("https://getexpirationdate.com/ro");
    for (const c of ["DE", "AT", "CH", "LI"]) {
      expect((await visit("/", { country: c })).headers.get("location")).toBe("https://getexpirationdate.com/de");
    }
    for (const c of ["US", "FR", "GB"]) {
      expect((await visit("/", { country: c })).headers.get("location")).toBeNull();
    }
    expect((await visit("/")).headers.get("location")).toBeNull();
  });

  it("a click on the switcher wins over location", async () => {
    expect((await visit("/", { country: "RO", cookie: `${LOCALE_COOKIE}=en` })).headers.get("location")).toBeNull();
    expect((await visit("/", { country: "US", cookie: `${LOCALE_COOKIE}=de` })).headers.get("location")).toBe("https://getexpirationdate.com/de");
  });

  it("the old cookie, which sandbox visits used to set, no longer counts", async () => {
    expect((await visit("/", { country: "RO", cookie: "NEXT_LOCALE=en" })).headers.get("location")).toBe("https://getexpirationdate.com/ro");
  });

  it("opening a sandbox saves no language", async () => {
    const res = await visit("/en/sandbox", { country: "RO" });
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});
