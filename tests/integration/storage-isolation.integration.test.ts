// Verifies the storage.objects RLS policies from the
// evidence_storage_policies + membership_self_read_for_storage_policy
// migrations actually hold, against the real Supabase project — this is
// the ONLY gate a browser upload/read passes through (the client talks to
// Storage directly, never through our Next.js server), so it's worth a
// real test, not just a one-time manual check. Signs in as the DE demo
// user specifically because it belongs to exactly one tenant, making it an
// unambiguous single-tenant isolation subject.

import { describe, it, expect, beforeAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { db } from "@/lib/db";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const deEmail = process.env.DEMO_DE_USER_EMAIL;
const dePassword = process.env.DEMO_DE_USER_PASSWORD;

const hasEverything = !!url && !!anonKey && !!deEmail && !!dePassword;

describe.skipIf(!hasEverything)("storage isolation — evidence bucket RLS (real Supabase)", () => {
  let ownPath: string | undefined;
  let otherTenantPath: string | undefined;
  let signedInClient: SupabaseClient;

  beforeAll(async () => {
    const deTenant = await db.tenant.findFirst({ where: { slug: "demo-de" } });
    const roTenant = await db.tenant.findFirst({ where: { slug: "demo" } });
    const deEvidence = deTenant
      ? await db.evidence.findFirst({ where: { obligation: { tenantId: deTenant.id } } })
      : null;
    const roEvidence = roTenant
      ? await db.evidence.findFirst({ where: { obligation: { tenantId: roTenant.id } } })
      : null;
    ownPath = deEvidence?.storagePath;
    otherTenantPath = roEvidence?.storagePath;

    signedInClient = createClient(url as string, anonKey as string);
    const { error } = await signedInClient.auth.signInWithPassword({
      email: deEmail as string,
      password: dePassword as string,
    });
    if (error) throw new Error(`Demo DE sign-in failed: ${error.message}`);

    await db.$disconnect();
  });

  it("has real evidence rows to test against", () => {
    expect(ownPath).toBeDefined();
    expect(otherTenantPath).toBeDefined();
  });

  it("blocks an unauthenticated (anon key, no session) read of any evidence file", async () => {
    const anonClient = createClient(url as string, anonKey as string);
    const { error } = await anonClient.storage.from("evidence").createSignedUrl(ownPath!, 60);
    expect(error).toBeTruthy();
  });

  it("allows the demo DE user to read its own tenant's evidence, and the URL serves real content", async () => {
    const { data, error } = await signedInClient.storage.from("evidence").createSignedUrl(ownPath!, 60);
    expect(error).toBeNull();
    expect(data?.signedUrl).toBeTruthy();

    const res = await fetch(data!.signedUrl);
    expect(res.ok).toBe(true);
    expect(res.headers.get("content-type")).toContain("pdf");
  });

  it("blocks the demo DE user from reading the RO tenant's evidence, even with the exact path", async () => {
    const { error } = await signedInClient.storage.from("evidence").createSignedUrl(otherTenantPath!, 60);
    expect(error).toBeTruthy();
  });
});
