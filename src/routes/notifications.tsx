import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { EmptyState, PageHeading, PageShell } from "@/components/page-layout";
import { supabase } from "@/lib/supabase-browser";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Bell, Check, Trash2, MessageSquare } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/notifications")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Powiadomienia — vlnd" },
    { name: "description", content: "Sprawdź wiadomości o zakupach, produktach i aktywności na vlnd." },
    { property: "og:title", content: "Powiadomienia — vlnd" },
    { property: "og:description", content: "Sprawdź wiadomości o zakupach, produktach i aktywności na vlnd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    ...SHARE_IMAGE_META,
  ] }),

  component: Notifications,
});

function Notifications() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  const { data: notifications, refetch } = useQuery({
    queryKey: ["notifications-all", user?.id],
    enabled: !!user,
    refetchInterval: 15000,
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      return data ?? [];
    },
  });

  const markAllRead = async () => {
    if (!user) return;
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .is("read_at", null);
    if (error) return toast.error(error.message);
    refetch();
    qc.invalidateQueries({ queryKey: ["unread-notifications"] });
  };

  const dismiss = async (id: string) => {
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) return toast.error(error.message);
    refetch();
    qc.invalidateQueries({ queryKey: ["unread-notifications"] });
  };

  const markRead = async (id: string) => {
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id)
      .is("read_at", null);
    if (error) return;
    refetch();
    qc.invalidateQueries({ queryKey: ["unread-notifications"] });
  };

  // Auto-mark everything shown on this page as read shortly after it is displayed.
  useEffect(() => {
    if (!user || !notifications?.some((n: any) => !n.read_at)) return;
    const t = setTimeout(async () => {
      await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .is("read_at", null);
      refetch();
      qc.invalidateQueries({ queryKey: ["unread-notifications"] });
    }, 1200);
    return () => clearTimeout(t);
  }, [user, notifications, refetch, qc]);

  if (loading || !user) return null;

  return (
    <PageShell width="narrow">
        <PageHeading title="Powiadomienia" description="Wiadomości, nowe produkty od obserwowanych twórców i inne alerty." />
        {!!notifications?.length && (
          <Button variant="outline" onClick={markAllRead} className="mt-6 rounded-full">
            <Check className="h-4 w-4" /> Oznacz wszystkie jako przeczytane
          </Button>
        )}

        <div className="mt-8 divide-y divide-border border-y border-border">
          {notifications?.length === 0 && (
            <EmptyState icon={Bell} tone="amber">Nic tu jeszcze nie ma.</EmptyState>
          )}
          {notifications?.map((n) => {
            const unread = !n.read_at;
            const meta = (n.data ?? {}) as any;
            const actorUsername: string | null = meta.actor_username ?? null;
            const actorName: string = meta.actor_name ?? actorUsername ?? "";
            const actorId: string | null = meta.actor_id ?? null;
            const Wrapper = ({ children }: { children: React.ReactNode }) =>
              n.link ? (
                <a
                  href={n.link}
                  className="flex-1 min-w-0"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                    if (!n.link || !n.link.startsWith("/")) return;
                    e.preventDefault();
                    navigate({ to: n.link });
                  }}
                >
                  {children}
                </a>

              ) : (
                <div className="flex-1 min-w-0">{children}</div>
              );
            return (
              <div
                key={n.id}
                onClick={() => unread && markRead(n.id)}
                className={`flex cursor-pointer items-start gap-3 py-5 sm:px-3 ${unread ? "bg-tint px-3" : ""}`}
              >
                <div className="flex-1 min-w-0">
                  <Wrapper>
                    <p className="font-semibold">{n.title}</p>
                    {n.body && (
                      <p className="text-sm text-muted-foreground line-clamp-2">{n.body}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(n.created_at).toLocaleString("pl-PL")}
                    </p>
                  </Wrapper>

                  {(actorUsername || actorId) && (
                    <div
                      className="mt-2 flex flex-wrap items-center gap-3 text-sm"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {actorUsername ? (
                        <Link
                          to="/u/$username"
                          params={{ username: actorUsername }}
                          className="min-w-0 break-words font-medium text-primary hover:underline"
                        >
                          @{actorUsername}
                          {actorName && actorName !== actorUsername ? ` (${actorName})` : ""}
                        </Link>
                      ) : (
                        <span className="font-medium">{actorName}</span>
                      )}
                      {actorId && (
                        <Link
                          to="/messages/$userId"
                          params={{ userId: actorId }}
                          className="inline-flex shrink-0 items-center gap-1 text-muted-foreground hover:text-foreground"
                        >
                          <MessageSquare className="h-3.5 w-3.5" /> Napisz wiadomość
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismiss(n.id);
                  }}
                  aria-label="Usuń"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
    </PageShell>
  );
}
