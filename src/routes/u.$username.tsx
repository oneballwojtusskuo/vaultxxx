import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { supabase } from "@/lib/supabase-browser";
import { FollowButton } from "@/components/follow-button";
import { VerifiedBadge } from "@/components/verified-badge";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { MessageSquare } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { RatingSummary, SellerReviews } from "@/components/reviews";
import { CopyProfileLinkButton } from "@/components/share-profile";
import { plural } from "@/lib/plural";
import { cn } from "@/lib/utils";
import { profileAliasTarget } from "@/lib/profile-aliases";

export const Route = createFileRoute("/u/$username")({
  staticData: { sitemap: false },
  loader: ({ params, location }) => {
    const target = profileAliasTarget(params.username);
    if (target) {
      throw redirect({
        to: "/u/$username",
        params: { username: target },
        search: location.search,
        hash: location.hash,
        statusCode: 301,
      });
    }
  },
  head: () => ({ meta: [
    { title: "Profil twórcy — vlnd" },
    { name: "description", content: "Poznaj twórcę i jego materiały cyfrowe na vlnd." },
    { property: "og:title", content: "Profil twórcy — vlnd" },
    { property: "og:description", content: "Poznaj twórcę i jego materiały cyfrowe na vlnd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    ...SHARE_IMAGE_META,
  ] }),

  component: Profile,
});

function Profile() {
  const { username } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const bannerRef = useRef<HTMLDivElement>(null);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", username],
    queryFn: async () => {
      const { data } = await supabase
        .from("public_creator_profiles")
        .select("id, username, display_name, avatar_url, banner_url, bio, is_verified_seller, created_at")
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

  useEffect(() => {
    if (!profile?.id) return;
    const frame = requestAnimationFrame(() => {
      if (bannerRef.current && !window.location.hash) {
        window.scrollTo({ top: window.scrollY + bannerRef.current.getBoundingClientRect().top - 8, behavior: "instant" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [profile?.id]);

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
        <main className="flex-1 container mx-auto px-4 py-20 text-center">
          <h1 className="font-display text-3xl font-bold">Nie znaleziono profilu</h1>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const name = profile.username ?? profile.display_name ?? "Twórca";
  const initials = name.slice(0, 1).toUpperCase();

  const isOther = !!user && user.id !== profile.id;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto min-h-screen w-full max-w-[1240px] flex-1 px-4 pb-16 pt-4 lg:px-8 lg:pt-6">
        <div ref={bannerRef} data-testid="profile-banner">
          <ProfileBanner username={name} image={profile.banner_url} covers={(products ?? []).map((p) => p.preview_url)} />
        </div>

        <section className="relative -mt-14 flex flex-col items-center text-center lg:-mt-16">
          <div className="flex size-28 items-center justify-center overflow-hidden rounded-full border-[5px] border-background bg-shape-strong lg:size-32">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={name} width={256} height={256} className="size-full object-cover" />
            ) : (
              <span aria-hidden="true" className="text-4xl font-semibold text-primary">
                {initials}
              </span>
            )}
          </div>
          <div className="mt-3 flex max-w-full flex-wrap items-center justify-center gap-2">
            <h1 className="min-w-0 text-[1.75rem] font-semibold leading-tight [overflow-wrap:anywhere] lg:text-4xl">
              {name}
            </h1>
            {profile.is_verified_seller && <VerifiedBadge />}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {launchPlace && <span>Pierwszy twórca · #{String(launchPlace.slot).padStart(2, "0")}</span>}
            {products && (
              <span>
                {products.length} {plural(products.length, "produkt", "produkty", "produktów")}
              </span>
            )}
            {!!stats?.followers && (
              <span>
                {stats.followers} {plural(stats.followers, "obserwujący", "obserwujących", "obserwujących")}
              </span>
            )}
            {!!stats?.following && <span>{stats.following} obserwowanych</span>}
            <RatingSummary sellerId={profile.id!} hideEmpty />
          </div>
          {profile.bio && <CollapsibleBio text={profile.bio} />}
          <div className="mt-5 flex flex-wrap justify-center gap-2 [&_button]:h-10 [&_button]:rounded-full [&_button]:px-5">
            <FollowButton targetUserId={profile.id!} />
            {isOther && (
              <Button
                variant="outline"
                onClick={() =>
                  navigate({ to: "/messages/$userId", params: { userId: profile.id! } })
                }
              >
                <MessageSquare /> Wiadomość
              </Button>
            )}
            {profile.username && <CopyProfileLinkButton username={profile.username} />}
          </div>
        </section>

        <h2 className="mb-5 mt-12 text-2xl font-semibold lg:mt-16">Produkty</h2>
        {!products ? (
          <div role="status" aria-label="Ładowanie produktów" className={GRID}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-[4/3] rounded-sm bg-muted" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className={GRID}>
            {products.map((p: any) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">Ten twórca nie ma jeszcze opublikowanych produktów.</p>
        )}

        {picks && picks.length > 0 && (
          <>
            <h2 className="mb-5 mt-14 text-2xl font-semibold">Polecane przez {name}</h2>
            <div className={GRID}>
              {picks.map((p: any) => (
                <ProductCard key={p.id} p={p} refId={profile.id!} />
              ))}
            </div>
          </>
        )}

        <h2 className="mb-4 mt-14 text-2xl font-semibold">Opinie o twórcy</h2>
        <SellerReviews sellerId={profile.id!} />

        <p className="mt-12">
          <Link to="/browse" className="font-medium underline underline-offset-4">
            Zobacz wszystkie produkty na vlnd
          </Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

const GRID = "grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-9";
const WASHES = ["bg-wash-lilac", "bg-wash-peach", "bg-wash-mint"];

/** Flat banner with the creator's own covers; the colour is stable per username. */
function ProfileBanner({ username, covers, image }: { username: string; covers: (string | null)[]; image: string | null }) {
  const wash = WASHES[[...username].reduce((sum, char) => sum + char.charCodeAt(0), 0) % WASHES.length];
  const [left, right] = covers.filter((url): url is string => !!url);
  return (
    <div aria-hidden="true" className={cn("relative h-36 overflow-hidden rounded-xl sm:h-52 lg:h-64", wash)}>
      {image ? <img src={image} alt="" width={1600} height={400} fetchPriority="high" className="size-full object-cover" /> : left && right && (
        <>
          <BannerCover src={left} className="-left-[4%] top-[16%] -rotate-6 sm:left-[7%]" />
          <BannerCover src={right} className="-right-[4%] top-[12%] rotate-6 sm:right-[7%]" />
        </>
      )}
    </div>
  );
}

function BannerCover({ src, className }: { src: string; className: string }) {
  return (
    <div className={cn("cover-frame absolute w-[37%] rounded-lg bg-card p-1 sm:w-[29%] sm:p-1.5", className)}>
      <img src={src} alt="" width={640} height={480} className="aspect-[4/3] w-full rounded-sm object-cover" />
    </div>
  );
}

function CollapsibleBio({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 160 || text.split("\n").length > 3;
  return (
    <div className="mt-4 max-w-2xl">
      <p className={cn("whitespace-pre-wrap leading-relaxed text-foreground/80", long && !open && "line-clamp-2", long && open && "text-left")}>
        {text}
      </p>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-10 items-center text-sm font-semibold underline-offset-4 hover:underline"
        >
          {open ? "Zwiń opis" : "Rozwiń opis"}
        </button>
      )}
    </div>
  );
}
