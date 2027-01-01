// Browser-safe map of profile names that were printed in already-distributed
// files but never existed on vlnd. Links already in the wild must keep working.
const PROFILE_ALIASES: Record<string, string> = {
  edyta: "paniodangielskiego",
};

export function profileAliasTarget(username: string): string | null {
  const key = username.trim().toLowerCase();
  return PROFILE_ALIASES[key] ?? null;
}
