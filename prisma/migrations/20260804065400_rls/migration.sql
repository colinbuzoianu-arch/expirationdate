-- Defence in depth, not the load-bearing layer.
--
-- Prisma connects as the Supabase `postgres` role, which owns every table below,
-- so Postgres RLS has no effect on Prisma queries — the choke point that actually
-- enforces tenant isolation is lib/data/* (see the header comment in
-- lib/data/index.ts). What RLS buys us here is protection against anything that
-- reaches Postgres through the `anon` or `authenticated` roles instead — a leaked
-- anon key, or a future client-side supabase-js/PostgREST query we haven't
-- written yet.
--
-- Every table gets RLS enabled with NO policies and an explicit REVOKE. That is
-- deny-by-default: anon/authenticated can read and write nothing. Nothing in this
-- app legitimately reaches these tables through the anon key today. If that
-- changes, add narrow, scoped policies then — do NOT "fix" the apparent gap here
-- by granting broad permissive policies; the gap is intentional.

ALTER TABLE "Tenant" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "Tenant" FROM anon, authenticated;

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "User" FROM anon, authenticated;

ALTER TABLE "Membership" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "Membership" FROM anon, authenticated;

ALTER TABLE "Site" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "Site" FROM anon, authenticated;

ALTER TABLE "Obligation" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "Obligation" FROM anon, authenticated;

ALTER TABLE "Evidence" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "Evidence" FROM anon, authenticated;

ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "AuditLog" FROM anon, authenticated;
