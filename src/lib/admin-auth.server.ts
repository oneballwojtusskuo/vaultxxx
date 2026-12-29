import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function isBannedUser(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from("profiles").select("is_banned").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data?.is_banned === true;
}

/** Administrator access comes only from the protected user_roles table, never from an e-mail address. */
export async function hasAdminRole(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw error;
  if (!data) return false;
  // A session issued before a ban stays valid for a while, so the ban is checked here too.
  return !(await isBannedUser(userId));
}

export async function getAdminClientForContext(context: { userId: string }) {
  if (await hasAdminRole(context.userId)) return supabaseAdmin;
  throw new Response("Forbidden", { status: 403 });
}
