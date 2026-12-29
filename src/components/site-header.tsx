import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import {
  Menu,
  ShoppingBag,
  Plus,
  LogOut,
  User as UserIcon,
  ShieldCheck,
  Bell,
  MessageSquare,
  Heart,
  LayoutDashboard,
  Link2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/lib/supabase-browser";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

function UnreadBadge({ count, inline = false }: { count: number; inline?: boolean }) {
  if (count <= 0) return null;
  return (
    <span className={`${inline ? "ml-auto" : "absolute -top-1 -right-1"} inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold leading-none text-destructive-foreground ring-2 ring-card`}>
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function SiteHeader({ homepageSearch }: { homepageSearch?: ReactNode }) {
  const homepage = homepageSearch != null;
  const { user, isAdmin, signOut } = useAuth();

  const { data: unreadNotif = 0, refetch: refetchNotif } = useQuery({
    queryKey: ["unread-notifications", user?.id],
    enabled: !!user,
    refetchInterval: 30000,
    queryFn: async () => {
      const { count } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user!.id)
        .is("read_at", null);
      return count ?? 0;
    },
  });

  const { data: myUsername } = useQuery({
    queryKey: ["my-username", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user!.id)
        .maybeSingle();
      return data?.username ?? null;
    },
  });

  const { data: unreadMsg = 0, refetch: refetchMsg } = useQuery({
    queryKey: ["unread-messages", user?.id],
    enabled: !!user,
    refetchInterval: 30000,
    queryFn: async () => {
      const { count } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("recipient_id", user!.id)
        .is("read_at", null);
      return count ?? 0;
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`hdr-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        () => refetchNotif(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages", filter: `recipient_id=eq.${user.id}` },
        () => refetchMsg(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, refetchNotif, refetchMsg]);

  const navigationMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Otwórz menu" className="size-11 shrink-0">
          <Menu className="size-6" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56 rounded-xl border-border p-2 shadow-none [&_[role=menuitem]]:min-h-10">
        <DropdownMenuItem asChild><Link to="/browse">Odkrywaj</Link></DropdownMenuItem>
        {user && <DropdownMenuItem asChild><Link to="/exchanges">Wymiany</Link></DropdownMenuItem>}
        <DropdownMenuItem asChild className="lg:hidden"><Link to="/sell">Wystaw</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/polecaj-i-zarabiaj">Polecaj i zarabiaj</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/help">Pomoc</Link></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const unreadTotal = unreadMsg + unreadNotif;

  const accountControls = (
        <div className="flex items-center justify-end gap-2">
          {user ? (
            <>
              <Link to="/messages" aria-label="Wiadomości" className="relative hidden lg:block">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-foreground hover:text-foreground"
                >
                  <MessageSquare className="h-4 w-4" />
                  <UnreadBadge count={unreadMsg} />
                </Button>
              </Link>
              <Link to="/notifications" aria-label="Powiadomienia" className="relative hidden lg:block">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-foreground hover:text-foreground"
                >
                  <Bell className="h-4 w-4" />
                  <UnreadBadge count={unreadNotif} />
                </Button>
              </Link>
              <Link to="/sell" className="hidden lg:block">
                <Button
                  variant="default"
                  size="sm"
                  className="rounded-full px-5 shadow-none"
                >
                  <Plus className="h-4 w-4 mr-1" /> Wystaw
                </Button>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={unreadTotal > 0 ? "Menu konta — masz nieprzeczytane wiadomości lub powiadomienia" : "Menu konta"}
                    className="relative size-11 text-foreground hover:text-foreground"
                  >
                    <UserIcon className="size-5" />
                    <span className="lg:hidden">
                      <UnreadBadge count={unreadTotal} />
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-xl border-border p-2 shadow-none [&_[role=menuitem]]:min-h-10">
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" search={{ tab: "products" }}>
                      <LayoutDashboard className="h-4 w-4 mr-2" />
                      Mój panel
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      to="/u/$username"
                      params={{ username: myUsername ?? "" }}
                      disabled={!myUsername}
                    >
                      <UserIcon className="h-4 w-4 mr-2" />
                      Mój profil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/likes">
                      <Heart className="h-4 w-4 mr-2" />
                      Polubione
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" search={{ tab: "purchases" }}>
                      <ShoppingBag className="h-4 w-4 mr-2" />
                      Zakupy
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" search={{ tab: "affiliate" }}>
                      <Link2 className="h-4 w-4 mr-2" />
                      Afiliacja
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="lg:hidden" />
                  <DropdownMenuItem asChild className="lg:hidden">
                    <Link to="/messages">
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Wiadomości
                      <UnreadBadge count={unreadMsg} inline />
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="lg:hidden">
                    <Link to="/notifications">
                      <Bell className="h-4 w-4 mr-2" />
                      Powiadomienia
                      <UnreadBadge count={unreadNotif} inline />
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link to="/admin">
                        <ShieldCheck className="h-4 w-4 mr-2" />
                        Panel admina
                      </Link>
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuItem onClick={() => signOut()}>
                    <LogOut className="h-4 w-4 mr-2" />
                    Wyloguj
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button asChild size="sm" className="hidden rounded-full px-5 shadow-none lg:inline-flex"><Link to="/sell"><Plus className="h-4 w-4 mr-1" /> Wystaw</Link></Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Menu konta" className="size-11"><UserIcon className="size-5" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-xl border-border p-2 shadow-none [&_[role=menuitem]]:min-h-10">
                  <DropdownMenuItem asChild><Link to="/auth">Zaloguj</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/auth" search={{ mode: "signup" }}>Załóż konto</Link></DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
  );

  if (homepage) return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto grid h-20 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 lg:h-24 lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          {navigationMenu}
          <div className="hidden min-w-0 flex-1 lg:block">{homepageSearch}</div>
        </div>
        <Link to="/" className="font-display text-4xl font-bold tracking-tight text-foreground">vlnd</Link>
        {accountControls}
      </div>
      <div className="px-4 pb-5 lg:hidden">{homepageSearch}</div>
    </header>
  );

  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto grid h-20 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 lg:h-24 lg:px-8">
        <div className="min-w-0">{navigationMenu}</div>
        <Link to="/" className="font-display text-4xl font-bold tracking-tight text-foreground">vlnd</Link>
        {accountControls}
      </div>
    </header>
  );
}
