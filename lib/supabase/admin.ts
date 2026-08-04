import { createClient } from "@supabase/supabase-js";

/**
 * The ONLY place SUPABASE_SERVICE_ROLE_KEY may be referenced — enforced by
 * the no-restricted-syntax rule in .eslintrc.json (allowed here, in
 * prisma/seed*.ts, and in app/api/cron/*). This key bypasses RLS and grants
 * full auth-admin access; one careless import into a client component would
 * leak it into the browser bundle.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
