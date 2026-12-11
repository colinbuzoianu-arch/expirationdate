// Whether someone wants the Monday digest. Kept in the Supabase auth user's
// app metadata rather than a new column: it is one boolean per person, it
// follows them across tenants, and it needs no database migration. Absent
// means subscribed — the digest is on by default for every owner.
//
// app_metadata, not user_metadata: user_metadata is writable by the user's
// own session through supabase-js, app_metadata only through the admin API.

import { createAdminClient } from "@/lib/supabase/admin";

const KEY = "ged_weekly_digest";

export async function isDigestOptedOut(userId: string): Promise<boolean> {
  const { data, error } = await createAdminClient().auth.admin.getUserById(userId);
  if (error) throw error;
  return data.user?.app_metadata?.[KEY] === false;
}

export async function setDigestSubscribed(userId: string, subscribed: boolean): Promise<void> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user) throw error ?? new Error("User not found.");
  const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
    app_metadata: { ...data.user.app_metadata, [KEY]: subscribed },
  });
  if (updateError) throw updateError;
}
