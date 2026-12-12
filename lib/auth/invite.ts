// The Supabase auth side of the team: creating the login account for someone
// being invited, and asking whether a member has ever signed in. Both need
// the service-role key, so both go through createAdminClient() — never a
// direct env read (see the ESLint rule on SUPABASE_SERVICE_ROLE_KEY).
//
// Sign-in is passwordless (magic link), so an invitation does not need a
// token of its own: we create the auth account with the email already
// confirmed, add the membership, and the invitee signs in through the normal
// /login magic-link flow. That link never expires the way an invite token
// would — someone who opens the email a week later can still get in.

import { createAdminClient } from "@/lib/supabase/admin";

const LIST_PAGE_SIZE = 200;
const LIST_MAX_PAGES = 50;

function isAlreadyRegistered(error: { code?: string; status?: number; message?: string }): boolean {
  if (error.code === "email_exists" || error.code === "user_already_exists") return true;
  return /already (been )?registered|already exists/i.test(error.message ?? "");
}

/** Pages through auth users for one email. Only reached for an account that exists in auth but never got an app User row. */
async function findAuthUserIdByEmail(email: string): Promise<string | null> {
  const admin = createAdminClient();
  for (let page = 1; page <= LIST_MAX_PAGES; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: LIST_PAGE_SIZE });
    if (error) throw error;
    const hit = data.users.find((u) => (u.email ?? "").toLowerCase() === email);
    if (hit) return hit.id;
    if (data.users.length < LIST_PAGE_SIZE) return null;
  }
  return null;
}

/**
 * Returns the auth uid for this email, creating the account if there isn't
 * one. The email is marked confirmed: the admin vouched for it, and the
 * magic link they'll sign in with proves it anyway.
 */
export async function ensureAuthUser(email: string): Promise<string> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (!error && data.user) return data.user.id;

  if (error && isAlreadyRegistered(error)) {
    const id = await findAuthUserIdByEmail(email);
    if (id) return id;
  }
  throw error ?? new Error("Could not create the auth user.");
}

/**
 * Which of these users has never signed in — the "invited, not joined yet"
 * badge. Best effort: if the admin API is unreachable the badge simply
 * doesn't show, the team page still renders.
 */
export async function pendingUserIds(userIds: string[]): Promise<Set<string>> {
  const pending = new Set<string>();
  if (userIds.length === 0) return pending;
  try {
    const admin = createAdminClient();
    const results = await Promise.all(
      userIds.map(async (id) => {
        const { data } = await admin.auth.admin.getUserById(id);
        return { id, signedIn: Boolean(data.user?.last_sign_in_at) };
      })
    );
    for (const r of results) if (!r.signedIn) pending.add(r.id);
  } catch (err) {
    console.warn("Could not read sign-in state for the team page:", err);
  }
  return pending;
}

/** GDPR erasure's last step: the Supabase login of someone no tenant has any more. Best effort, logged. */
export async function deleteAuthUser(userId: string): Promise<boolean> {
  try {
    const { error } = await createAdminClient().auth.admin.deleteUser(userId);
    if (error) throw error;
    return true;
  } catch (err) {
    console.error(`Deleting auth user ${userId} failed — remove it in Supabase by hand:`, err);
    return false;
  }
}
