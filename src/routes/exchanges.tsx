import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmptyState, PageHeading, PageShell } from "@/components/page-layout";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/lib/supabase-browser";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Repeat2, Check, X, MessageSquare } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/exchanges")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Moje wymiany — vlnd" },
    { name: "description", content: "Zarządzaj propozycjami wymiany materiałów cyfrowych na vlnd." },
    { property: "og:title", content: "Moje wymiany — vlnd" },
    { property: "og:description", content: "Zarządzaj propozycjami wymiany materiałów cyfrowych na vlnd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    ...SHARE_IMAGE_META,
  ] }),

  component: Exchanges,
});

function Exchanges() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  const withItems = async (rows: any[]) => {
    if (rows.length === 0) return rows;
    const { data: items, error: itemsError } = await (supabase as any)
      .from("exchange_items")
      .select("exchange_id, side, product_id")
      .in(
        "exchange_id",
        rows.map((r) => r.id),
      );
    if (itemsError) throw itemsError;

    const productIds = Array.from(
      new Set(
        rows
          .flatMap((row) => [row.offered_product_id, row.requested_product_id])
          .concat((items ?? []).map((item: any) => item.product_id))
          .filter(Boolean),
      ),
    );
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id,title,preview_url")
      .in("id", productIds);
    if (productsError) throw productsError;
    const productsById = Object.fromEntries(
      (products ?? []).map((product) => [product.id, product]),
    );
    const byExchange: Record<string, any[]> = {};
    for (const it of items ?? []) {
      const product = productsById[it.product_id];
      if (product) (byExchange[it.exchange_id] ||= []).push({ ...it, product });
    }
    return rows.map((r) => {
      const list = byExchange[r.id] ?? [];
      const offered = list
        .filter((i) => i.side === "offered")
        .map((i) => i.product)
        .filter(Boolean);
      const requested = list
        .filter((i) => i.side === "requested")
        .map((i) => i.product)
        .filter(Boolean);
      return {
        ...r,
        offeredList: offered.length
          ? offered
          : [productsById[r.offered_product_id]].filter(Boolean),
        requestedList: requested.length
          ? requested
          : [productsById[r.requested_product_id]].filter(Boolean),
      };
    });
  };

  const incomingQ = useQuery({
    queryKey: ["exchanges-in", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exchanges")
        .select("*")
        .eq("receiver_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return withItems(data ?? []);
    },
  });
  const outgoingQ = useQuery({
    queryKey: ["exchanges-out", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exchanges")
        .select("*")
        .eq("proposer_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return withItems(data ?? []);
    },
  });

  const updateStatus = async (id: string, status: "accepted" | "rejected" | "cancelled") => {
    const { error } = await supabase.from("exchanges").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Zaktualizowano");
    incomingQ.refetch();
    outgoingQ.refetch();
  };

  if (loading || !user) return null;

  return (
    <PageShell>
        <PageHeading title="Wymiany" description="Zarządzaj propozycjami wymian z innymi twórcami." />

        <Tabs defaultValue="incoming" className="mt-8">
          <TabsList className="page-tabs">
            <TabsTrigger value="incoming">Przychodzące ({incomingQ.data?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="outgoing">Wysłane ({outgoingQ.data?.length ?? 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="incoming" className="mt-0 divide-y divide-border">
            {incomingQ.data?.length === 0 && <Empty msg="Brak propozycji" />}
            {incomingQ.data?.map((ex: any) => (
              <ExchangeRow key={ex.id} ex={ex} kind="incoming" onAction={updateStatus} />
            ))}
          </TabsContent>
          <TabsContent value="outgoing" className="mt-0 divide-y divide-border">
            {outgoingQ.data?.length === 0 && <Empty msg="Brak wysłanych" />}
            {outgoingQ.data?.map((ex: any) => (
              <ExchangeRow key={ex.id} ex={ex} kind="outgoing" onAction={updateStatus} />
            ))}
          </TabsContent>
        </Tabs>
    </PageShell>
  );
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Oczekuje",
  accepted: "Zaakceptowana",
  rejected: "Odrzucona",
  cancelled: "Anulowana",
};

function ExchangeRow({
  ex,
  kind,
  onAction,
}: {
  ex: any;
  kind: "incoming" | "outgoing";
  onAction: (id: string, s: any) => void;
}) {
  const statusColor: Record<string, string> = {
    pending: "text-accent",
    accepted: "text-success",
    rejected: "text-destructive",
    cancelled: "text-muted-foreground",
  };
  const counterpartId = kind === "incoming" ? ex.proposer_id : ex.receiver_id;
  const offeredList: any[] = ex.offeredList ?? [ex.offered].filter(Boolean);
  const requestedList: any[] = ex.requestedList ?? [ex.requested].filter(Boolean);

  return (
    <div className="py-6">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] lg:items-center lg:gap-6">
        <div className="min-w-0 max-w-full space-y-2">
          {offeredList.map((p: any) => (
            <Mini key={p.id} p={p} label={kind === "incoming" ? "Oferują" : "Twoja oferta"} />
          ))}
        </div>
        <Repeat2 aria-hidden="true" strokeWidth={1.5} className="ml-[30px] size-5 shrink-0 text-tone-amber lg:ml-0" />
        <div className="min-w-0 max-w-full space-y-2">
          {requestedList.map((p: any) => (
            <Mini key={p.id} p={p} label={kind === "incoming" ? "Za Twoje" : "Chcesz"} />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 lg:block lg:text-right">
          <p className={`text-sm font-medium ${statusColor[ex.status]}`}>{STATUS_LABELS[ex.status] ?? ex.status}</p>
          <div className="flex flex-wrap gap-2 lg:mt-2 lg:justify-end">
            {counterpartId && (
              <Link to="/messages/$userId" params={{ userId: counterpartId }}>
                <Button size="sm" variant="outline">
                  <MessageSquare className="h-3 w-3 mr-1" />
                  Kontakt
                </Button>
              </Link>
            )}
            {ex.status === "pending" &&
              (kind === "incoming" ? (
                <>
                  <Button
                    size="sm"
                    onClick={() => onAction(ex.id, "accepted")}
                    className="rounded-full bg-success text-success-foreground"
                  >
                    <Check className="h-3 w-3 mr-1" />
                    Akceptuj
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => onAction(ex.id, "rejected")}>
                    <X className="h-3 w-3 mr-1" />
                    Odrzuć
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="outline" onClick={() => onAction(ex.id, "cancelled")}>
                  Anuluj
                </Button>
              ))}
          </div>
        </div>
      </div>
      {ex.message && <p className="mt-3 text-sm text-foreground/75">„{ex.message}”</p>}
    </div>
  );
}

function Mini({ p, label }: { p: any; label: string }) {
  return (
    <Link
      to="/product/$id"
      params={{ id: p?.id ?? "" }}
      className="grid grid-cols-[80px_minmax(0,1fr)] items-center gap-3 min-w-0 max-w-full"
    >
      <div className="h-[60px] w-20 rounded-sm overflow-hidden bg-muted shrink-0">
        {p?.preview_url ? (
          <img src={p.preview_url} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="h-full w-full bg-shape" />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium line-clamp-1">{p?.title}</p>
      </div>
    </Link>
  );
}
function Empty({ msg }: { msg: string }) {
  return <EmptyState icon={Repeat2} tone="amber">{msg}</EmptyState>;
}
