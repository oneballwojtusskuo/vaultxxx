import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { supabase } from "@/lib/supabase-browser";
import { FollowButton } from "@/components/follow-button";
import { VerifiedBadge } from "@/components/verified-badge";
import { ProductCard } from "@/components/product-card";
import { plural } from "@/lib/plural";
import { Button } from "@/components/ui/button";
import { MessageSquare, Users } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { RatingSummary, SellerReviews } from "@/components/reviews";
import { Badge } from "@/components/ui/badge";
import { CopyProfileLinkButton } from "@/components/share-profile";

export const Route = createFileRoute("/u/$username")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Profil twórcy — vlnd" },
    { name: "description", content: "Poznaj twórcę i jego materiały cyfrowe na vlnd." },
    { property: "og:title", content: "Profil twórcy — vlnd" },
    { property: "og:description", content: "Poznaj twórcę i jego materiały cyfrowe na vlnd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),

  component: Profile,
});

function Profile() {
  const { username } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", username],
    queryFn: async () => {
      const { data } = await supabase
        .from("public_creator_profiles")
        .select("id, username, display_name, avatar_url, bio, is_verified_seller, created_at")
        .eq("username", username)
        .maybeSingle();
      return data;
    },
  });

  const { data: launchPlace } = useQuery({
    queryKey: ["profile-launch-place", profile?.id],
    enabled: !!profile,
    queryFn: async () => {
      const { data } = await supabase
        .from("launch_creators")
        .select("slot")
        .eq("seller_id", profile!.id!)
        .maybeSingle();
      return data;
    },
  });

  const { data: stats } = useQuery({
    queryKey: ["profile-stats", profile?.id],
    enabled: !!profile,
    queryFn: async () => {
      const { data } = await supabase.rpc("follow_counts", { _user_id: profile!.id! });
      const row = Array.isArray(data) ? data[0] : data;
      return { followers: Number(row?.followers ?? 0), following: Number(row?.following ?? 0) };
    },
  });

  const { data: products } = useQuery({
    queryKey: ["profile-products", profile?.id],
    enabled: !!profile,
    queryFn: async () => {
      const { data } = await supabase
        .from("products")
        .select(
          "id,title,price,currency,preview_url,is_tradable,downloads_count, category:categories(name,icon)",
        )
        .eq("seller_id", profile!.id!)
        .eq("status", "published")
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const { data: picks } = useQuery({
    queryKey: ["profile-picks", profile?.id],
    enabled: !!profile,
    queryFn: async () => {
      const { data } = await supabase
        .from("affiliate_picks")
        .select(
          "product:products(id,slug,title,price,currency,preview_url,is_tradable,downloads_count,status, category:categories(name,icon))",
        )
        .eq("user_id", profile!.id!)
        .order("created_at", { ascending: false });
      return (data ?? [])
        .map((r: any) => r.product)
        .filter((p: any) => p && p.status === "published");
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          Ładowanie profilu...
        </div>
        <SiteFooter />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="flex-1 page-width py-20 text-center">
          <h1 className="font-display text-3xl font-bold">Nie znaleziono profilu</h1>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const name = profile.username ?? profile.display_name ?? "Twórca";
  const initials = name.slice(0, 1).toUpperCase();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="page-width py-10 flex-1">
        <div className="rounded-lg bg-card border border-border p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="h-24 w-24 rounded-full overflow-hidden bg-primary flex items-center justify-center shrink-0">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt={name} className="h-full w-full object-cover" />
              ) : (
                <span className="font-display text-3xl font-bold text-primary-foreground">
                  {initials}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-3xl font-bold">{name}</h1>
                {profile.is_verified_seller && <VerifiedBadge />}
                {launchPlace && (
                  <Badge variant="secondary" className="font-medium">
                    Pierwszy twórca · #{String(launchPlace.slot).padStart(2, "0")}
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground">@{profile.username}</p>
              {profile.bio && <CollapsibleBio text={profile.bio} />}
              <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-4 w-4" /> {stats?.followers ?? 0} obserwujących
                </span>
                <span>{stats?.following ?? 0} obserwowanych</span>
                {products && (
                  <span>
                    {products.length} {plural(products.length, "produkt", "produkty", "produktów")}
                  </span>
                )}
                <RatingSummary sellerId={profile.id!} />
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <FollowButton targetUserId={profile.id!} />
              {profile.username && <CopyProfileLinkButton username={profile.username} />}
              {user && user.id !== profile.id! && (
                <Button
                  variant="outline"
                  onClick={() =>
                    navigate({ to: "/messages/$userId", params: { userId: profile.id! } })
                  }
                >
                  <MessageSquare className="h-4 w-4 mr-2" /> Wiadomość
                </Button>
              )}
            </div>
          </div>
        </div>

        <h2 className="font-display text-2xl font-bold mt-10 mb-4">Produkty</h2>
        {products && products.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {products.map((p: any) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        ) : products === undefined ? null : (
          <div className="text-center text-muted-foreground py-12 rounded-lg border border-dashed border-border">
            Ten twórca nie ma jeszcze opublikowanych produktów.
          </div>
        )}

        {picks && picks.length > 0 && (
          <>
            <h2 className="font-display text-2xl font-bold mt-10 mb-4">Polecane przez {name}</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {picks.map((p: any) => (
                <ProductCard key={p.id} p={p} refId={profile.id!} />
              ))}
            </div>
          </>
        )}

        <h2 className="font-display text-2xl font-bold mt-10 mb-4">Opinie o twórcy</h2>
        <SellerReviews sellerId={profile.id!} />

        <div className="mt-8 text-center">
          <Link to="/browse" className="text-sm text-muted-foreground hover:text-foreground">
            ← Przeglądaj wszystkie produkty
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function CollapsibleBio({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 160 || text.split("\n").length > 3;
  return (
    <div className="mt-3">
      <p className={`text-foreground/80 whitespace-pre-wrap ${long && !open ? "line-clamp-3" : ""}`}>{text}</p>
      {long && (
        <button type="button" onClick={() => setOpen((v) => !v)} className="mt-1 text-sm font-medium text-primary">
          {open ? "Zwiń ↑" : "Rozwiń opis ↓"}
        </button>
      )}
    </div>
  );
}
