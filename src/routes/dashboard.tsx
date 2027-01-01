import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyTransactions, getMyListings } from "@/lib/purchases.functions";
import { EmptyState, Figures, PageHeading, PageShell } from "@/components/page-layout";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/lib/supabase-browser";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Plus,
  Pencil,
  PlayCircle,
  Trash2,
  FileText,
  AlertTriangle,
  X,
  Repeat2,
  Eye,
  EyeOff,
  Check,
  Award,
} from "lucide-react";
import { toast } from "sonner";
import { MyProfileLinkCard } from "@/components/share-profile";
import { generateLicensePdf } from "@/lib/license-pdf";
import { ProfileEditor } from "@/components/profile-editor";
import { AlertTriangle as AlertTriangleIcon } from "lucide-react";
import {
  ConnectPayoutsCard,
  ConnectVerificationBanner,
  useConnectStatus,
} from "@/components/connect-payouts-card";
import { getAffiliateWallet, withdrawAffiliateBalance } from "@/lib/connect.functions";
import { useQueryClient } from "@tanstack/react-query";

const TABS = ["products", "purchases", "sales", "affiliate", "payouts"] as const;
type DashboardTab = (typeof TABS)[number];

export const Route = createFileRoute("/dashboard")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Mój panel — vlnd" },
    { name: "description", content: "Zarządzaj swoimi produktami cyfrowymi, zakupami i wypłatami na vlnd." },
    { property: "og:title", content: "Mój panel — vlnd" },
    { property: "og:description", content: "Zarządzaj swoimi produktami cyfrowymi, zakupami i wypłatami na vlnd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    ...SHARE_IMAGE_META,
  ] }),

  validateSearch: (search: Record<string, unknown>): { tab?: DashboardTab } => {
    const tab = search.tab as DashboardTab | undefined;
    return TABS.includes(tab as DashboardTab) ? { tab } : {};
  },
  component: Dashboard,
});

function Dashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { tab } = Route.useSearch();
  const activeTab: DashboardTab = tab ?? "products";

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  const fetchListings = useServerFn(getMyListings);
  const { data: myProducts, refetch: refetchProducts } = useQuery({
    queryKey: ["my-products", user?.id],
    enabled: !!user,
    queryFn: async () => await fetchListings(),
  });

  const fetchTransactions = useServerFn(getMyTransactions);
  const { data: txData } = useQuery({
    queryKey: ["my-transactions", user?.id],
    enabled: !!user,
    queryFn: async () => await fetchTransactions({ data: undefined as any }),
  });

  const purchases = txData?.purchases;
  const sales = txData?.sales?.filter(
    (t: any) => t.source !== "exchange" && t.status !== "pending" && t.status !== "failed",
  );
  const affiliateEarnings = txData?.affiliate;
  const affiliateTotal =
    affiliateEarnings?.reduce(
      (sum: number, tx: any) => sum + Number(tx.affiliate_amount ?? 0),
      0,
    ) ?? 0;
  const affiliateReleased =
    affiliateEarnings
      ?.filter((tx: any) => tx.status === "released" || tx.status === "completed")
      .reduce((sum: number, tx: any) => sum + Number(tx.affiliate_amount ?? 0), 0) ?? 0;
  const fetchWallet = useServerFn(getAffiliateWallet);
  const { data: wallet } = useQuery({
    queryKey: ["affiliate-wallet", user?.id],
    enabled: !!user,
    queryFn: () => fetchWallet(),
  });
  const affiliatePending = wallet?.pending ?? 0;
  const affiliateAvailable = wallet?.available ?? 0;
  const withdrawMin = wallet?.min ?? 100;
  const { env: stripeEnv, data: connectStatus } = useConnectStatus(!!user);
  const withdrawFn = useServerFn(withdrawAffiliateBalance);
  const qc = useQueryClient();
  const [withdrawing, setWithdrawing] = useState(false);
  const requestAffiliatePayout = async () => {
    if (affiliateAvailable < withdrawMin || !stripeEnv) return;
    if (!connectStatus?.transfersEnabled) {
      toast.error("Najpierw połącz konto Stripe w zakładce Wypłaty.");
      navigate({ to: "/dashboard", search: { tab: "payouts" } });
      return;
    }
    setWithdrawing(true);
    try {
      const res: any = await withdrawFn({ data: { environment: stripeEnv } });
      if (res?.error) throw new Error(res.error);
      toast.success(`Wypłata ${Number(res.amount).toFixed(2)} PLN wysłana na Twoje konto Stripe.`);
    } catch (e: any) {
      toast.error(e?.message ?? "Wypłata nie powiodła się");
    } finally {
      setWithdrawing(false);
      qc.invalidateQueries({ queryKey: ["affiliate-wallet"] });
    }
  };

  const { data: notifications, refetch: refetchNotifications } = useQuery({
    queryKey: ["notifications", user?.id],
    enabled: !!user,
    queryFn: async () =>
      (
        await (supabase as any)
          .from("seller_notifications")
          .select("*")
          .eq("user_id", user!.id)
          .is("read_at", null)
          .order("created_at", { ascending: false })
      ).data ?? [],
  });

  const dismissNotification = async (id: string) => {
    const { error } = await (supabase as any)
      .from("seller_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id);
    if (error) return toast.error(error.message);
    refetchNotifications();
  };

  const setProductStatus = async (id: string, status: "published" | "archived") => {
    const { error } = await supabase.from("products").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(
      status === "archived" ? "Ogłoszenie zdjęte z portalu" : "Ogłoszenie ponownie opublikowane",
    );
    refetchProducts();
  };

  const deleteProduct = async (id: string) => {
    if (!confirm('Usunąć produkt trwale? Jeśli ma już kupujących, użyj opcji „Zdejmij".')) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      return toast.error(
        error.message.includes("cannot be deleted")
          ? "Ten produkt ma już kupujących — możesz go tylko zdjąć z portalu, żeby nie stracili dostępu."
          : error.message,
      );
    }
    toast.success("Usunięto");
    refetchProducts();
  };

  const downloadLicense = async (t: any) => {
    if (!user || !t.product) return;
    await generateLicensePdf({
      transactionId: t.id,
      createdAt: t.created_at,
      productTitle: t.product.title,
      productId: t.product.id,
      amount: Number(t.amount),
      currency: t.currency,
      buyerName: user.user_metadata?.display_name ?? user.email ?? "Licencjobiorca",
      buyerEmail: user.email ?? "",
      sellerName: t.product.seller?.username ?? "Sprzedawca",
      terms: t.product.license_terms ?? {},
    });
    toast.success("Licencja wygenerowana");
  };

  if (loading || !user) return null;

  const totalRevenue =
    sales?.reduce((s: number, t: any) => s + Number(t.seller_amount ?? t.amount), 0) ?? 0;

  return (
    <PageShell>
        <PageHeading
          title="Mój panel"
          description="Zarządzaj produktami, zakupami i wymianami."
          actions={<>
            <ProfileEditor />
            <Button asChild><Link to="/sell"><Plus className="h-4 w-4" /> Nowy produkt</Link></Button>
          </>}
        />

        <div className="mt-10 lg:mt-14">
          <Figures items={[
            { label: "Moje produkty", value: myProducts?.length ?? 0 },
            { label: "Zakupy", value: purchases?.length ?? 0 },
            { label: "Przychód", value: `${totalRevenue.toFixed(2)} PLN` },
            { label: "Zarobki z afiliacji", value: `${affiliateTotal.toFixed(2)} PLN` },
          ]} />
        </div>

        <MyProfileLinkCard userId={user.id} />

        <ConnectVerificationBanner status={connectStatus} env={stripeEnv} />

        {notifications && notifications.length > 0 && (
          <div className="mt-8 space-y-3">
            {notifications.map((n: any) => (
              <div
                key={n.id}
                className={`flex items-start gap-3 border-l-2 py-1 pl-4 ${
                  n.kind === "product_published" || n.kind === "launch_creator_awarded"
                    ? "border-success"
                    : n.kind === "product_review_required"
                      ? "border-tone-amber"
                      : "border-destructive"
                }`}
              >
                {n.kind === "launch_creator_awarded" ? (
                  <Award className="h-5 w-5 text-success shrink-0 mt-0.5" />
                ) : n.kind === "product_published" ? (
                  <Check className="h-5 w-5 text-success shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className={`h-5 w-5 shrink-0 mt-0.5 ${n.kind === "product_review_required" ? "text-tone-amber" : "text-destructive"}`} />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">
                    {n.kind === "launch_creator_awarded"
                      ? "Jesteś jednym z pierwszych 30 twórców vlnd."
                      : n.kind === "product_published"
                        ? "Produkt został opublikowany."
                        : n.kind === "product_review_required"
                          ? "Produkt oczekuje na weryfikację administratora."
                          : `Twoje ogłoszenie${n.product_title ? ` „${n.product_title}"` : ""} zostało odrzucone lub usunięte.`}
                  </p>
                  {n.admin_note && (
                    <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
                      {n.kind !== "launch_creator_awarded" && <span className="font-medium text-foreground">Powód: </span>}
                      {n.admin_note}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(n.created_at).toLocaleString("pl-PL")}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => dismissNotification(n.id)}
                  aria-label="Odrzuć"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <Tabs
          value={activeTab}
          onValueChange={(v) =>
            navigate({ to: "/dashboard", search: { tab: v as DashboardTab }, replace: true })
          }
          className="mt-12"
        >
          <TabsList className="page-tabs">
            <TabsTrigger value="products">Produkty</TabsTrigger>
            <TabsTrigger value="purchases">Zakupy</TabsTrigger>
            <TabsTrigger value="sales">Sprzedaż</TabsTrigger>
            <TabsTrigger value="affiliate">Afiliacja</TabsTrigger>
            <TabsTrigger value="payouts">Wypłaty</TabsTrigger>
          </TabsList>

          <TabsContent value="products" className="mt-0 divide-y divide-border">
            {myProducts?.length === 0 && <Empty msg="Nie masz jeszcze produktów" />}
            {myProducts?.map((p) => (
              <div
                key={p.id}
                className="grid grid-cols-[88px_minmax(0,1fr)] items-start gap-4 py-6 lg:grid-cols-[88px_minmax(0,1fr)_auto] lg:items-center"
              >
                <div className="h-[66px] w-[88px] rounded-sm overflow-hidden bg-muted shrink-0">
                  {p.preview_url ? (
                    <img src={p.preview_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="h-full w-full bg-shape" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      to="/product/$id"
                      params={{ id: p.id }}
                      className="min-w-0 w-full break-words font-semibold hover:text-primary line-clamp-2"
                    >
                      {p.title}
                    </Link>
                    {p.status === "archived" && (
                      <span className="rounded-full border border-muted-foreground/40 px-2 py-0.5 text-[11px] text-muted-foreground">
                        zdjęte z portalu
                      </span>
                    )}
                    {p.status === "pending_review" && (
                      <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[11px] text-accent">
                        oczekuje na weryfikację
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {Number(p.price).toFixed(2)} {p.currency} netto (kupujący widzi +10%) ·{" "}
                    {p.downloads_count} pobrań
                  </p>
                  {p.status === "archived" && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Osoby, które już kupiły, zachowują pełny dostęp do pliku i licencji.
                    </p>
                  )}
                </div>
                <div className="col-span-2 flex flex-wrap items-center justify-end gap-2 lg:col-span-1">
                  {p.status !== "sold" && <Button asChild variant="outline" size="sm"><Link to="/sell" search={{ edit: p.id }}><Pencil className="h-4 w-4" /> Edytuj</Link></Button>}
                  {p.status === "published" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProductStatus(p.id, "archived")}
                    >
                      <EyeOff className="h-4 w-4 mr-1" /> Zdejmij
                    </Button>
                  )}
                  {p.status === "archived" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProductStatus(p.id, "published")}
                    >
                      <Eye className="h-4 w-4 mr-1" /> Przywróć
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteProduct(p.id)}
                    aria-label="Usuń trwale"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="purchases" className="mt-0 divide-y divide-border">
            {purchases?.length === 0 && <Empty msg="Brak zakupów" />}
            {purchases?.map((t: any) => (
              <div
                key={t.id}
                className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-4 py-6 lg:grid-cols-[88px_minmax(0,1fr)_auto]"
              >
                <div className="h-[66px] w-[88px] rounded-sm overflow-hidden bg-muted shrink-0">
                  {t.product?.preview_url ? (
                    <img
                      src={t.product.preview_url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full bg-shape" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="min-w-0 w-full break-words font-semibold line-clamp-2">{t.product?.title}</p>
                    {t.source === "exchange" && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                        <Repeat2 className="h-3 w-3" /> z wymiany
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {t.source === "exchange"
                      ? "Otrzymane w ramach wymiany"
                      : `${Number(t.amount).toFixed(2)} ${t.currency}`}
                  </p>
                </div>

                <div className="col-span-2 flex flex-wrap gap-2 justify-end lg:col-span-1">
                  <Link to="/product/$id" params={{ id: t.product?.id ?? "" }}>
                    <Button size="sm" variant="outline">
                      <PlayCircle className="h-4 w-4 mr-1" /> Odtwórz
                    </Button>
                  </Link>
                  <Button size="sm" variant="outline" onClick={() => downloadLicense(t)}>
                    <FileText className="h-4 w-4 mr-1" /> Licencja PDF
                  </Button>
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="sales" className="mt-0 divide-y divide-border">
            {sales?.length === 0 && <Empty msg="Brak sprzedaży" />}
            {sales?.map((t: any) => (
              <div
                key={t.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-6"
              >
                <div className="min-w-0">
                  <p className="break-words font-semibold">{t.product?.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(t.created_at).toLocaleString("pl-PL")} · {statusLabel(t.status)}
                  </p>
                </div>
                <span
                  className={`font-semibold tabular-nums ${t.status === "released" || t.status === "completed" ? "text-foreground" : "text-muted-foreground"}`}
                >
                  +{Number(t.seller_amount ?? t.amount).toFixed(2)} {t.currency}
                </span>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="affiliate" className="mt-0 pt-8 lg:pt-10">
            <Figures items={[
              { label: "Łącznie naliczone", value: `${affiliateTotal.toFixed(2)} PLN` },
              { label: "W depozycie", value: `${affiliatePending.toFixed(2)} PLN` },
              { label: "Saldo do wypłaty", value: `${affiliateAvailable.toFixed(2)} PLN` },
            ]} />
            <div className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-tint p-5 lg:px-8 lg:py-6">
              <div className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                <p>
                  Minimalny próg wypłaty: <strong className="text-foreground">100,00 PLN</strong>
                </p>
                <p className="mt-1">
                  Wypłata trafia automatycznie na Twoje połączone konto Stripe, a Stripe przelewa
                  ją na Twój rachunek bankowy.
                  {affiliateAvailable < withdrawMin &&
                    ` Brakuje ${(withdrawMin - affiliateAvailable).toFixed(2)} PLN do progu.`}
                </p>
                {(wallet?.inReview ?? 0) > 0 && (
                  <p className="mt-1">
                    <strong className="text-foreground">{wallet?.inReview.toFixed(2)} PLN</strong> czeka
                    na sprawdzenie. Damy Ci znać, gdy potwierdzimy prowizję.
                  </p>
                )}
              </div>
              <Button
                onClick={requestAffiliatePayout}
                disabled={affiliateAvailable < withdrawMin || withdrawing}
              >
                {withdrawing ? "Wypłacam…" : "Wypłać środki"}
              </Button>
            </div>
            <section className="mt-12 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14">
              <div>
                <h2 className="page-subtitle text-xl">Program partnerski</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Polecaj produkty z aktywną prowizją. Na stronie produktu wybierz „Generuj link
                  polecający”, a następnie udostępnij go w swoich kanałach.
                </p>
              </div>
              <div>
                <dl className="divide-y divide-border border-y border-border">
                  <AffiliateStep title="Wygeneruj link">
                    Link przypisuje sprzedaż do Ciebie przez 30 dni.
                  </AffiliateStep>
                  <AffiliateStep title="Polecaj produkt">
                    Po zakupie prowizja pojawi się w historii.
                  </AffiliateStep>
                  <AffiliateStep title="Odbierz środki">
                    Po zwolnieniu depozytu prowizja trafia do Twojego salda. Od 100 PLN wypłacisz ją
                    jednym kliknięciem.
                  </AffiliateStep>
                </dl>
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Prowizja nie przysługuje za własne zakupy z drugiego konta. Przychody afiliacyjne rozliczasz samodzielnie w PIT. Platforma nie rozlicza za
                  Ciebie podatków.
                </p>
              </div>
            </section>
            {wallet?.history && wallet.history.length > 0 && (
              <div className="mt-12 space-y-3">
                <h2 className="page-subtitle text-xl">Historia wypłat</h2>
                {wallet.history.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between text-sm gap-3">
                    <span className="text-muted-foreground">
                      {new Date(p.created_at).toLocaleString("pl-PL")} ·{" "}
                      {p.status === "paid"
                        ? "wysłano do Stripe"
                        : p.status === "processing"
                          ? "w trakcie"
                          : "nieudana — saldo przywrócone"}
                    </span>
                    <span className="font-semibold">{Number(p.amount).toFixed(2)} PLN</span>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-10 divide-y divide-border border-t border-border">
            {(!affiliateEarnings || affiliateEarnings.length === 0) && (
              <Empty msg="Brak zarobków z afiliacji" />
            )}
            {affiliateEarnings?.map((t: any) => (
              <div
                key={t.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-xl bg-gradient-surface border border-border/40 p-4 gap-4"
              >
                <div className="min-w-0">
                  <p className="font-semibold line-clamp-1">{t.product?.title ?? "Produkt"}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(t.created_at).toLocaleString("pl-PL")} · prowizja{" "}
                    {t.affiliate_commission_pct}% · status{" "}
                    {t.review === "pending"
                      ? "czeka na sprawdzenie"
                      : t.review === "rejected"
                        ? "nie zaliczono"
                        : statusLabel(t.status)}
                  </p>
                </div>
                <span
                  className={`font-semibold tabular-nums ${t.status === "released" || t.status === "completed" ? "text-foreground" : "text-muted-foreground"}`}
                >
                  +{Number(t.affiliate_amount).toFixed(2)} {t.currency}
                </span>
              </div>
            ))}
            </div>
          </TabsContent>

          <TabsContent value="payouts" className="mt-0 pt-8 lg:pt-10">
            <ConnectPayoutsCard />
          </TabsContent>
        </Tabs>
    </PageShell>
  );
}

function AffiliateStep({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-6">
      <dt className="font-medium">{title}</dt>
      <dd className="text-sm leading-relaxed text-foreground/75">{children}</dd>
    </div>
  );
}

function statusLabel(status: string): string {
  switch (status) {
    case "released":
    case "completed":
      return "wypłacone";
    case "held":
      return "w depozycie";
    case "disputed":
      return "zgłoszony problem";
    case "pending":
      return "oczekuje na płatność";
    case "failed":
      return "nieudane";
    case "refunded":
      return "zwrot";
    default:
      return status;
  }
}

function Empty({ msg }: { msg: string }) {
  return <EmptyState icon={FileText}>{msg}</EmptyState>;
}
