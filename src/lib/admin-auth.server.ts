import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Administrator access comes only from the protected user_roles table, never from an e-mail address. */
export async function hasAdminRole(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function getAdminClientForContext(context: { userId: string }) {
  if (await hasAdminRole(context.userId)) return supabaseAdmin;
  throw new Response("Forbidden", { status: 403 });
}
