// Verifies the claim the landing page makes and the RLS migration exists
// for: the anon key, hitting Supabase directly through PostgREST (bypassing
// the app entirely), reads nothing from any tenant table. Deny-by-default
// via REVOKE means this should be a hard permission error, not an empty
// array — an empty array would also be consistent with a permissive-but-
// scoped policy that happens to match nothing, which is not what we built.

import { describe, it, expect } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const hasSupabase = !!url && !!anonKey;

const TABLES = ["Tenant", "User", "Membership", "Site", "Obligation", "Evidence", "AuditLog"];

describe.skipIf(!hasSupabase)("RLS — anon key cannot read tenant data via PostgREST", () => {
  it.each(TABLES)("rejects an anon SELECT on %s", async (table) => {
    const res = await fetch(`${url}/rest/v1/${table}?select=*`, {
      headers: { apikey: anonKey as string, Authorization: `Bearer ${anonKey}` },
    });

    expect(res.status).toBeGreaterThanOrEqual(400);
    const body = await res.json();
    const message = String(body.message ?? body.error ?? "");
    expect(message.toLowerCase()).toContain("permission denied");
  });
});
