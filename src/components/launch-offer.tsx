import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase-browser";
import { LAUNCH_CREATOR_LIMIT, launchSpotsRemaining } from "@/lib/launch";
import { productUrlKey } from "@/lib/product-links";

export function LaunchOffer() {
  const { data: awards, isLoading, isError } = useQuery({
    queryKey: ["launch-creators"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data: places, error } = await supabase
        .from("launch_creators")
        .select("seller_id, product_id, slot, awarded_at")
        .order("slot");
      if (error) throw error;

      const rows = places ?? [];
      const sellerIds = rows.map((row) => row.seller_id);
      const [{ data: profiles, error: profilesError }, { data: products, error: productsError }] =
        await Promise.all([
          sellerIds.length
            ? supabase
                .from("public_creator_profiles")
                .select("id, username, display_name, avatar_url")
                .in("id", sellerIds)
            : Promise.resolve({ data: [], error: null }),
          sellerIds.length
            ? supabase
                .from("products")
                .select("id, seller_id, slug, title, preview_url, status, created_at")
                .in("seller_id", sellerIds)
                .eq("status", "published")
                .order("created_at")
            : Promise.resolve({ data: [], error: null }),
        ]);
      if (profilesError) throw profilesError;
      if (productsError) throw productsError;

      return rows.map((row) => ({
        ...row,
        profile: profiles?.find((profile) => profile.id === row.seller_id) ?? null,
        product:
          products?.find((product) => product.id === row.product_id) ??
          products?.find((product) => product.seller_id === row.seller_id) ??
          null,
      }));
    },
  });

  const remaining = awards ? launchSpotsRemaining(awards.length) : null;
  const visibleAwards = awards?.filter((award) => award.profile && award.product) ?? [];

  const status = isLoading
    ? null
    : isError || remaining === null
      ? null
      : remaining === 0
        ? "Wszystkie miejsca są już zajęte."
        : `Wolne miejsca: ${remaining} z ${LAUNCH_CREATOR_LIMIT}.`;

  return (
    <section className="border-t border-border" aria-labelledby="launch-title">
      <div className="page-width py-12">
        <h2 id="launch-title" className="text-2xl font-bold">
          Pierwszych {LAUNCH_CREATOR_LIMIT} twórców
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          Za pierwszy zatwierdzony produkt dostajesz stały numer, miejsce na tej liście i jedną
          bezpłatną promocję na profilu vlnd.{" "}
          {status && <span className="font-medium text-foreground">{status} </span>}
          <Link
            to="/regulamin"
            hash="akcja-startowa"
            className="text-foreground underline underline-offset-4 hover:text-primary"
          >
            Zasady akcji
          </Link>
        </p>

        {visibleAwards.length > 0 && (
          <ol className="mt-6 grid grid-cols-1 gap-x-8 min-[480px]:grid-cols-2 lg:grid-cols-4" aria-label="Pierwsi twórcy na vlnd">
            {visibleAwards.map((award) => {
              const profile = award.profile!;
              const name = profile.display_name || profile.username || "Twórca";
              return (
                <li key={award.seller_id} className="grid grid-cols-[1.5rem_2rem_minmax(0,1fr)] items-center gap-2.5 border-t border-border py-2.5 text-sm">
                  <span className="tabular-nums text-muted-foreground">{award.slot}.</span>
                  <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                    {profile.avatar_url ? (
                      <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      name.slice(0, 1).toUpperCase()
                    )}
                  </span>
                  <span className="min-w-0">
                    {profile.username ? (
                      <Link to="/u/$username" params={{ username: profile.username }} className="block truncate font-medium hover:underline">
                        {name}
                      </Link>
                    ) : (
                      <span className="block truncate font-medium">{name}</span>
                    )}
                    {award.product && (
                      <Link
                        to="/product/$id"
                        params={{ id: productUrlKey(award.product) }}
                        className="block truncate text-[13px] text-muted-foreground hover:underline"
                      >
                        {award.product.title}
                      </Link>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
