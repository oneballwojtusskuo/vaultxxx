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
  Repeat2,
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

function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -top-1 -right-1 inline-flex items-center justify-center h-4 min-w-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold">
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

  const accountControls = (
        <div className="flex items-center justify-end gap-2">
          {user ? (
            <>
              <Link to="/messages" className="relative hidden lg:block">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-foreground hover:text-foreground"
                >
                  <MessageSquare className="h-4 w-4" />
                  <UnreadBadge count={unreadMsg} />
                </Button>
              </Link>
              <Link to="/notifications" className="relative hidden lg:block">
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
                    aria-label="Menu konta"
                    className="text-foreground hover:text-foreground"
                  >
                    <UserIcon className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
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
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" search={{ tab: "affiliate" }}>
                      <Link2 className="h-4 w-4 mr-2" />
                      Afiliacja
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/polecaj-i-zarabiaj">
                      <Link2 className="h-4 w-4 mr-2" />
                      Polecaj i zarabiaj
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/exchanges">
                      <Repeat2 className="h-4 w-4 mr-2" />
                      Moje wymiany
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/messages">
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Wiadomości
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/notifications">
                      <Bell className="h-4 w-4 mr-2" />
                      Powiadomienia
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link to="/admin">
                        <ShieldCheck className="h-4 w-4 mr-2" />
                        Panel admina
                      </Link>
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => signOut()}>
                    <LogOut className="h-4 w-4 mr-2" />
                    Wyloguj
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Menu konta"><UserIcon className="size-5" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild><Link to="/auth">Zaloguj</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/auth" search={{ mode: "signup" }}>Załóż konto</Link></DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button asChild className="hidden rounded-full px-5 shadow-none lg:inline-flex"><Link to="/sell">Wystaw</Link></Button>
            </>
          )}
        </div>
  );

  if (homepage) return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto grid h-20 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 lg:h-24 lg:px-8">
        <div className="min-w-0">
          <div className="hidden lg:block">{homepageSearch}</div>
          <div className="lg:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Otwórz menu"><Menu className="size-6" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuItem asChild><Link to="/browse">Odkrywaj</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/exchanges">Wymiany</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/sell">Wystaw</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/polecaj-i-zarabiaj">Polecaj i zarabiaj</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/help">Pomoc</Link></DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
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
        <div className="min-w-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Otwórz menu"><Menu className="size-6" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem asChild><Link to="/browse">Odkrywaj</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/exchanges">Wymiany</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/sell">Wystaw</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/polecaj-i-zarabiaj">Polecaj i zarabiaj</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/help">Pomoc</Link></DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Link to="/" className="font-display text-4xl font-bold tracking-tight text-foreground">vlnd</Link>
        {accountControls}
      </div>
    </header>
  );
}
