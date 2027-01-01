import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { EmptyState, PageHeading, PageShell } from "@/components/page-layout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase-browser";
import { useAuth } from "@/hooks/use-auth";
import { ProductCard } from "@/components/product-card";
import { Heart } from "lucide-react";

export const Route = createFileRoute("/likes")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Polubione produkty — vlnd" },
    { name: "description", content: "Wróć do zapisanych materiałów cyfrowych od twórców na vlnd." },
    { property: "og:title", content: "Polubione produkty — vlnd" },
    { property: "og:description", content: "Wróć do zapisanych materiałów cyfrowych od twórców na vlnd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    ...SHARE_IMAGE_META,
  ] }),

  component: Likes,
});

function Likes() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  const { data: products } = useQuery({
    queryKey: ["my-likes", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("product_likes")
        .select(
          "created_at, product:products(id,title,price,currency,preview_url,is_tradable,downloads_count,status, category:categories(name,icon))",
        )
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      return (data ?? [])
        .map((r: any) => r.product)
        .filter((p: any) => p && p.status === "published");
    },
  });

  if (loading || !user) return null;

  return (
    <PageShell width="wide">
      <PageHeading title="Polubione produkty" description="Twoja lista życzeń — wróć tu, gdy będziesz gotowy na zakup." />
      <div className="mt-8 border-t border-border pt-8 lg:mt-12 lg:pt-12">
        {products && products.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-7 lg:gap-y-10">
            {products.map((p: any) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        ) : products ? (
          <EmptyState icon={Heart} tone="coral" action={<Button asChild variant="outline" className="rounded-full px-6"><Link to="/browse">Odkrywaj</Link></Button>}>
            Jeszcze nic nie polubiłeś. Kliknij ikonę serca na dowolnym produkcie.
          </EmptyState>
        ) : null}
      </div>
    </PageShell>
  );
}
