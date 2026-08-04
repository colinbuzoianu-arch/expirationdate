const REQUIRED = [
  "DATABASE_URL",
  "DIRECT_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
] as const;

let checked = false;

/**
 * A blank env var means a blank page with no clue why — this fails loudly
 * instead. There is no single Node "boot" hook in the serverless model this
 * app deploys to, so this runs at the first real entry into server-only code
 * (lib/auth/session.ts) rather than at import time — Prisma/Supabase client
 * construction is lazy and doesn't itself touch these vars, so calling this
 * eagerly at module scope would also fire during `next build`, before any
 * environment is configured.
 */
export function assertEnv(): void {
  if (checked) return;
  const missing = REQUIRED.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(", ")}. ` +
        "Copy .env.example to .env and fill them in."
    );
  }
  checked = true;
}
