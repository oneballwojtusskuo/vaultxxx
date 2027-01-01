import { getProductSeo } from "@/lib/seo.functions";
import { buildProductSeo } from "@/lib/product-seo";
import { PickButton } from "@/components/pick-button";
import { referralEarning, formatPln } from "@/lib/referral-earnings";
import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { productShareUrl, productUrlKey } from "@/lib/product-links";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Download,
  Repeat2,
  ArrowLeft,
  Share2,
  Check,
  ChevronDown,
  FileText,
  PlayCircle,
  MessageSquare,
  UserPlus,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import {
  OPERATOR_NAME,
} from "@/lib/operator";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase-browser";
import { useAuth } from "@/hooks/use-auth";
import { Link2 as LinkIcon, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";
import {
  rememberReferral,
  getReferralCookie,
  buildReferralLink,
  clearReferralCookie,
} from "@/lib/affiliate";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ReportDialog } from "@/components/report-dialog";
import { VerifiedBadge } from "@/components/verified-badge";
import { getSecureStreamUrl } from "@/lib/secure-stream.functions";
import { purchaseProduct, purchaseAsGuest } from "@/lib/purchase.functions";
import { claimGuestAccount } from "@/lib/guest-account.functions";
import { getCheckoutDownload } from "@/lib/checkout-download.functions";
import { onConsentChange } from "@/lib/consent";
import { Input } from "@/components/ui/input";
import { getProductDetails } from "@/lib/product.functions";
import { generateLicensePdf } from "@/lib/license-pdf";
import { generateLicenseText, LICENSE_TYPE_LABELS } from "@/lib/license";
import { LikeButton } from "@/components/like-button";
import { ProductReviews, RatingSummary } from "@/components/reviews";
import { CheckoutDialog } from "@/components/checkout-dialog";
import { Dialog as GuestDoneDialog, DialogContent as GuestDoneContent, DialogHeader as GuestDoneHeader, DialogTitle as GuestDoneTitle, DialogDescription as GuestDoneDesc } from "@/components/ui/dialog";
import { getStripeEnvironment } from "@/lib/stripe";
import { buyerFeeOf, buyerPriceOf, formatPrice, PAYMENT_FEES, PAYMENT_METHODS, type PaymentMethod } from "@/lib/pricing";
import { EscrowActions } from "@/components/escrow-actions";
import { BackLink } from "@/components/back-link";
import { plural } from "@/lib/plural";
import blikLogo from "@/assets/blik-mark.svg.asset.json";
import p24Logo from "@/assets/przelewy24.svg.asset.json";
import { CreditCard, LockKeyhole } from "lucide-react";
import JSZip from "jszip";

export const Route = createFileRoute("/product/$id")({
  staticData: { sitemap: false },
  loader: async ({ params, location }) => {
    const seo = await getProductSeo({ data: { id: params.id } });
    if (seo && params.id !== seo.slug) {
      throw redirect({ to: "/product/$id", params: { id: seo.slug }, search: location.search, hash: location.hash, statusCode: 301 });
    }
    return { seo };
  },
  head: ({ params, loaderData }) => {
    const p = loaderData?.seo;
    const url = productShareUrl(p ?? { id: params.id });
    if (!p) {
      return {
        meta: [
          { title: "Produkt cyfrowy — vlnd" },
          { name: "description", content: "Materiał cyfrowy na marketplace vlnd." },
          { name: "robots", content: "noindex" },
          { property: "og:title", content: "Produkt cyfrowy — vlnd" },
          { property: "og:description", content: "Materiał cyfrowy na marketplace vlnd." },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary" },
        ],
      };
    }
    return buildProductSeo(p);
  },
  component: ProductPage,
});

function ProductPage() {
  const { id: urlKey } = Route.useParams();
  const { seo } = Route.useLoaderData();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const fetchProduct = useServerFn(getProductDetails);
  const purchaseFn = useServerFn(purchaseProduct);
  const guestPurchaseFn = useServerFn(purchaseAsGuest);
  const [guestDoneEmail, setGuestDoneEmail] = useState<string | null>(null);
  const [guestDownloadEmailSent, setGuestDownloadEmailSent] = useState(false);
  const [guestDownloadUrl, setGuestDownloadUrl] = useState<string | null>(null);
  const checkoutDlFn = useServerFn(getCheckoutDownload);
  const [returnSession, setReturnSession] = useState<string | null>(null);
  const [returnDl, setReturnDl] = useState<{ status: string; url?: string } | null>(null);
  const [guestEmail, setGuestEmail] = useState("");
  const [guestAge] = useState(true);
  const [guestAuthLoading, setGuestAuthLoading] = useState(false);
  const [guestNeedsLogin, setGuestNeedsLogin] = useState(false);
  const claimFn = useServerFn(claimGuestAccount);
  const [claimUser, setClaimUser] = useState("");
  const [claimPass, setClaimPass] = useState("");
  const [claiming, setClaiming] = useState(false);
  // Post-payment "create account" box: email + token come from sessionStorage, read after mount.
  const [guestClaim, setGuestClaim] = useState<{ email: string; token: string } | null>(null);
  const [claimBoxOpen, setClaimBoxOpen] = useState(false);
  const [claimConfirmEmail, setClaimConfirmEmail] = useState<string | null>(null);

  const {
    data: p,
    refetch,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["product", urlKey, user?.id ?? "anon"],
    queryFn: () => fetchProduct({ data: { productId: urlKey } }),
    retry: 1,
  });
  const id = p?.id ?? seo?.id ?? "";
  const storefrontRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!p?.id) return;
    let scrollFrame = 0;
    const frame = requestAnimationFrame(() => {
      // Run after the router restores its initial scroll position.
      scrollFrame = requestAnimationFrame(() => {
        if (storefrontRef.current && !window.location.hash) {
          window.scrollTo({ top: window.scrollY + storefrontRef.current.getBoundingClientRect().top, behavior: "instant" });
        }
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
    };
  }, [p?.id]);

  // Capture ?ref=<userId> into a per-product cookie (30 days), then clean URL.
  // Until the visitor agrees to affiliate cookies the link keeps its ref, so a reload loses nothing.
  useEffect(() => {
    if (typeof window === "undefined" || !id) return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (!ref || user?.id === ref) return;
    const capture = () => {
      if (!rememberReferral(id, ref)) return;
      const current = new URLSearchParams(window.location.search);
      if (!current.has("ref")) return;
      current.delete("ref");
      const clean = window.location.pathname + (current.toString() ? `?${current.toString()}` : "");
      window.history.replaceState({}, "", clean);
    };
    capture();
    return onConsentChange(capture);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const { data: myTransaction, refetch: refetchTx } = useQuery({
    queryKey: ["myTx", id, user?.id],
    enabled: !!user && !!id,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("product_id", id)
        .eq("buyer_id", user.id)
        .in("status", ["held", "released", "completed", "disputed"])
        .limit(1)
        .maybeSingle();

      if (error) {
        const legacy = await supabase
          .from("transactions")
          .select("*")
          .eq("product_id", id)
          .eq("buyer_id", user.id)
          .eq("status", "completed")
          .limit(1)
          .maybeSingle();
        return legacy.data;
      }

      return data;
    },
  });

  const { data: myProducts } = useQuery({
    queryKey: ["myProducts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("products")
        .select("id,title")
        .eq("seller_id", user.id)
        .eq("status", "published");
      return data ?? [];
    },
  });

  const [offeredIds, setOfferedIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [checkoutSecret, setCheckoutSecret] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [acceptTerms] = useState(true);
  const [acceptWithdrawal] = useState(true);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("blik");

  const claimAccount = async (emailArg?: string) => {
    const email = (emailArg ?? guestDoneEmail ?? "").trim().toLowerCase();
    const claimToken = sessionStorage.getItem("vlnd_guest_claim");
    if (!email || !claimToken) return toast.error("Zaloguj się, aby pobrać plik.");
    if (claimPass.length < 8) return toast.error("Hasło musi mieć min. 8 znaków.");
    setClaiming(true);
    try {
      const res = await claimFn({ data: { email, claimToken, username: claimUser.trim().toLowerCase(), password: claimPass } });
      if (!res.ok) return toast.error(res.error);
      const { error: mailErr } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${window.location.origin}/dashboard` },
      });
      sessionStorage.removeItem("vlnd_guest_claim");
      setClaimBoxOpen(false);
      setClaimPass("");
      setClaimConfirmEmail(email);
      if (mailErr) toast.error("Konto zapisane, ale e-mail nie wyszedł. Użyj „Nie pamiętasz hasła?” na stronie logowania.");
      else toast.success("Konto zapisane — potwierdź adres w e-mailu, żeby się zalogować.");
    } catch (e: any) {
      toast.error(e?.message ?? "Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setClaiming(false);
    }
  };

  // Handle Stripe return_url: ?checkout=success
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "success") {
      toast.info("Sprawdzamy potwierdzenie płatności. Dostęp pojawi się po jej zaksięgowaniu.");
      const guestSession = params.get("guest") === "1" ? params.get("session_id") : null;
      const sid = params.get("session_id");
      if (sid && sid.startsWith("cs_")) setReturnSession(sid);
      params.delete("guest");
      if (guestSession) {
        const email = sessionStorage.getItem("vlnd_guest_email");
        if (email && !sid) setGuestDoneEmail(email);
      }
      params.delete("checkout");
      params.delete("session_id");
      const clean = window.location.pathname + (params.toString() ? `?${params.toString()}` : "");
      window.history.replaceState({}, "", clean);
      // Poll a few times — webhook is usually near-instant, but async methods (BLIK) can lag.
      let attempts = 0;
      const iv = setInterval(async () => {
        attempts++;
        const r = await refetchTx();
        if (r.data || attempts >= 8) clearInterval(iv);
      }, 1500);
      return () => clearInterval(iv);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Direct download right after returning from BLIK/Stripe — no password, no stored state needed.
  useEffect(() => {
    if (!returnSession) return;
    const email = sessionStorage.getItem("vlnd_guest_email");
    const token = sessionStorage.getItem("vlnd_guest_claim");
    if (email && token) setGuestClaim({ email, token });
    let stop = false;
    let attempts = 0;
    const tick = async () => {
      attempts++;
      try {
        const r = await checkoutDlFn({ data: { sessionId: returnSession } });
        if (stop) return;
        setReturnDl(r);
        if (r.status === "ready" || r.status === "error") return;
      } catch {}
      if (!stop && attempts < 60) setTimeout(tick, 2000);
      else if (!stop) setReturnDl({ status: "timeout" });
    };
    void tick();
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returnSession]);

  useEffect(() => {
    const h = () => void refetchTx();
    window.addEventListener("vlnd:purchase-refresh", h);
    return () => window.removeEventListener("vlnd:purchase-refresh", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Visitor came from an affiliate link, clicked "Kup teraz", signed in and came back:
  // land them straight on the purchase panel instead of losing the referral.
  useEffect(() => {
    if (typeof window === "undefined" || !user) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("buy") !== "1") return;
    params.delete("buy");
    const clean = window.location.pathname + (params.toString() ? `?${params.toString()}` : "");
    window.history.replaceState({}, "", clean);
    setTimeout(() => {
      document
        .getElementById("panel-zakupu")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      toast.info("Dokończ zakup w panelu płatności.");
    }, 400);
  }, [user]);

  if (isLoading || (authLoading && !p))
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          Ładowanie produktu...
        </div>
        <SiteFooter />
      </div>
    );

  if (error || !p)
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="flex-1 container mx-auto px-4 py-20 text-center">
          <h1 className="font-display text-4xl font-bold mb-3">Produkt niedostępny</h1>
          <p className="text-muted-foreground mb-6">
            Ten produkt nie istnieje, został usunięty albo czeka jeszcze na weryfikację.
          </p>
          <Link to="/browse" className="inline-flex items-center gap-2 text-accent hover:underline">
            <ArrowLeft className="h-4 w-4" /> Wróć do przeglądania
          </Link>
        </main>
        <SiteFooter />
      </div>
    );

  const isOwner = user?.id === p.seller_id;
  const isPublished = p.status === "published";
  const isFree = Number(p.price) === 0;

  const buyAsGuest = async () => {
    const email = guestEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast.error("Podaj poprawny adres e-mail.");
    if (!guestAge) return toast.error("Potwierdź oświadczenie o wieku.");
    setGuestAuthLoading(true);
    try {
      const res = await guestPurchaseFn({
        data: {
          productId: p.id,
          email,
          ageConsentAccepted: true,
          referralUserId: getReferralCookie(p.id),
          withdrawalWaiverAccepted: true,
          paymentMethod: payMethod,
          returnUrl: window.location.origin + window.location.pathname,
          environment: (() => {
            try {
              return getStripeEnvironment();
            } catch {
              return "sandbox" as const;
            }
          })(),
        },
      });
      if ("status" in res && res.status === "needs_login") {
        setGuestNeedsLogin(true);
        return toast.error("Na ten adres masz już konto na vlnd. Zaloguj się, aby kupić.");
      }
      if ("error" in res && res.error) return toast.error(res.error);
      sessionStorage.setItem("vlnd_guest_email", email);
      if ("claimToken" in res && res.claimToken) sessionStorage.setItem("vlnd_guest_claim", res.claimToken);
      if ("clientSecret" in res && res.clientSecret) {
        setCheckoutSecret(res.clientSecret);
        setCheckoutOpen(true);
      } else {
        // Free product or already owned — access is ready on the account.
        clearReferralCookie(p.id);
        setGuestDownloadEmailSent("downloadEmailSent" in res && res.downloadEmailSent === true);
        setGuestDownloadUrl("downloadUrl" in res && typeof res.downloadUrl === "string" ? res.downloadUrl : null);
        setClaimBoxOpen(false);
        setGuestDoneEmail(email);
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Nie udało się rozpocząć zakupu. Spróbuj ponownie.");
    } finally {
      setGuestAuthLoading(false);
    }
  };

  const buy = async () => {
    if (!acceptTerms || !acceptWithdrawal) {
      return toast.error("Zaznacz zgodę, aby kontynuować.");
    }
    if (!user) return buyAsGuest();
    if (isOwner) return toast.error("To Twój produkt");

    try {
      const referralUserId = getReferralCookie(p.id);
      const res = await purchaseFn({
        data: {
          productId: p.id,
          referralUserId: referralUserId && referralUserId !== user.id ? referralUserId : null,
          withdrawalWaiverAccepted: acceptWithdrawal === true,
          paymentMethod: payMethod,
          returnUrl:
            typeof window !== "undefined"
              ? window.location.origin + window.location.pathname
              : undefined,
          environment: (() => {
            try {
              return getStripeEnvironment();
            } catch {
              return "sandbox" as const;
            }
          })(),
        },
      });
      if ("error" in res && res.error) {
        return toast.error(res.error);
      }
      if (res.alreadyOwned) {
        toast.info("Już posiadasz ten produkt.");
        refetchTx();
      } else if (res.status === "released") {
        toast.success("Zakupiono! Dostęp do treści odblokowany.");
        clearReferralCookie(p.id);
        refetch();
        refetchTx();
      } else if ("clientSecret" in res && res.clientSecret) {
        setCheckoutSecret(res.clientSecret);
        setCheckoutOpen(true);
      } else if ("url" in res && res.url) {
        window.location.href = String(res.url);
      } else {
        toast.error("Nie udało się otworzyć okna płatności. Spróbuj ponownie.");
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Nie udało się sfinalizować zakupu");
    }
  };

  const proposeExchange = async () => {
    if (!user || offeredIds.length === 0) return;
    const { data: ex, error } = await supabase
      .from("exchanges")
      .insert({
        proposer_id: user.id,
        receiver_id: p.seller_id,
        offered_product_id: offeredIds[0],
        requested_product_id: p.id,
        message,
      })
      .select("id")
      .maybeSingle();
    if (error || !ex) return toast.error(error?.message ?? "Nie udało się wysłać propozycji");

    const items = [
      ...offeredIds.map((id) => ({ exchange_id: ex.id, product_id: id, side: "offered" })),
      { exchange_id: ex.id, product_id: p.id, side: "requested" },
    ];
    const { error: iErr } = await (supabase as any).from("exchange_items").insert(items);
    if (iErr) return toast.error(iErr.message);

    toast.success("Propozycja wymiany wysłana!");
    setOfferedIds([]);
    setMessage("");
    setExchangeOpen(false);
  };

  const seller = p.seller as any;

  return (
    <TooltipProvider>
      <div className="storefront flex min-h-screen flex-col">
        <SiteHeader />
        <main ref={storefrontRef} className="product-storefront mx-auto min-h-screen w-full max-w-[1240px] flex-1 px-2 pb-10 pt-4 sm:px-6 lg:pt-4">
          <BackLink className="mb-3 px-2 sm:px-0" />

          <div className="product-panels grid gap-2 lg:grid-cols-2 lg:items-stretch lg:gap-3">
            <div data-testid="product-content-panel" role="region" aria-label="Informacje o produkcie" tabIndex={0} className="contents lg:block lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:rounded-[20px] lg:bg-card">
              <section className="order-1 min-w-0 rounded-[20px] bg-card px-5 pb-7 pt-5 text-center sm:px-10 sm:pt-8 lg:rounded-none lg:pb-2">
                <div className="mx-auto aspect-[4/3] w-full max-w-[250px] overflow-hidden rounded-xl bg-muted sm:max-w-[360px]">
                  {p.preview_url ? (
                    <img src={p.preview_url} alt={p.title} width={720} height={540} fetchPriority="high" className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <FileText className="size-10" strokeWidth={1.25} />
                    </div>
                  )}
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm">
                  {seller?.username ? (
                    <Link
                      to="/u/$username"
                      params={{ username: seller.username }}
                      className="inline-flex min-h-9 items-center gap-2 text-foreground/75 underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {seller.avatar_url && (
                        <img src={seller.avatar_url} alt="" width={48} height={48} className="size-6 rounded-full object-cover" />
                      )}
                      {seller.username}
                    </Link>
                  ) : (
                    <span className="text-foreground/75">Twórca</span>
                  )}
                  {seller?.is_verified_seller && <VerifiedBadge />}
                </div>
                <h1 className="mx-auto mt-1 max-w-xl text-balance text-[1.375rem] font-semibold leading-snug sm:text-[1.75rem]">
                  {p.title}
                </h1>
                {!myTransaction && !isOwner && (
                  <div className="mt-3">
                    <p className="text-2xl font-semibold tabular-nums sm:text-[1.75rem]">
                      {isFree ? "Bezpłatny" : formatPrice(buyerPriceOf(p.price, payMethod), p.currency)}
                    </p>
                    {!isFree && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        w tym {formatPrice(buyerFeeOf(p.price, payMethod), p.currency)} opłaty serwisowej i płatności
                      </p>
                    )}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {p.category && <span>{(p.category as any).name}</span>}
                  {p.downloads_count > 0 && (
                    <span>
                      {p.downloads_count} {plural(p.downloads_count, "pobranie", "pobrania", "pobrań")}
                    </span>
                  )}
                  <RatingSummary sellerId={p.seller_id} hideEmpty />
                </div>
                {!isOwner && user && (
                  <div className="mt-3 flex justify-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground"
                      onClick={() =>
                        navigate({ to: "/messages/$userId", params: { userId: p.seller_id } })
                      }
                    >
                      <MessageSquare /> Napisz do twórcy
                    </Button>
                    <ReportDialog targetType="product" targetId={p.id} />
                  </div>
                )}
              </section>

              <div className="order-3 min-w-0 rounded-[20px] bg-card px-5 py-7 sm:px-10 lg:rounded-none lg:pb-10">
                <h2 className="sr-only">Opis produktu</h2>
                <ExpandableDescription text={p.description ?? ""} />
                {p.tags && p.tags.length > 0 && (
                  <p className="mt-6 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    {p.tags.map((t: string) => (
                      <span key={t}>#{t}</span>
                    ))}
                  </p>
                )}

                {(p as any).sample_url && !myTransaction && !isOwner && (
                  <div className="mt-8">
                    <h2 className="text-lg font-semibold">Zajrzyj do środka</h2>
                    <p className="mb-3 mt-1 text-sm text-muted-foreground">
                      To próbka. Pełną wersję dostaniesz po zakupie.
                    </p>
                    <SamplePreview url={(p as any).sample_url} title={p.title} />
                  </div>
                )}

                {(p as any).license_terms && (
                  <LicenseSummary
                    terms={(p as any).license_terms}
                    productTitle={p.title}
                    sellerName={seller?.username ?? undefined}
                  />
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <LikeButton productId={p.id} sellerId={p.seller_id} className="h-11 rounded-full px-5" />
                  <ShareButton title={p.title} url={productShareUrl(seo ?? p)} />
                  {user && !isOwner && isPublished && (p as any).affiliate_commission_pct > 0 && (
                    <ReferralButton
                      productId={p.id}
                      productKey={productUrlKey(seo ?? p)}
                      referrerId={user.id}
                      pct={(p as any).affiliate_commission_pct}
                      price={Number(p.price)}
                    />
                  )}
                  {user && !isOwner && isPublished && (p as any).affiliate_commission_pct > 0 && (
                    <PickButton userId={user.id} productId={p.id} className="h-11 rounded-full px-5" />
                  )}

                  {!isOwner && isPublished && p.is_tradable && user && !myTransaction && (
                    <Dialog open={exchangeOpen} onOpenChange={setExchangeOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" className="h-11 rounded-full px-5">
                          <Repeat2 /> Zaproponuj wymianę
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Zaproponuj wymianę</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <p className="text-sm text-muted-foreground">
                            Zaznacz jeden lub więcej swoich produktów, które chcesz zaoferować w
                            zamian.
                          </p>
                          <div className="max-h-64 overflow-auto rounded-lg border border-border/40 divide-y divide-border/40">
                            {(myProducts ?? []).length === 0 && (
                              <p className="p-3 text-sm text-muted-foreground">
                                Nie masz jeszcze produktów do wymiany.
                              </p>
                            )}
                            {myProducts?.map((mp) => {
                              const checked = offeredIds.includes(mp.id);
                              return (
                                <label
                                  key={mp.id}
                                  className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/40"
                                >
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 accent-primary"
                                    checked={checked}
                                    onChange={() =>
                                      setOfferedIds((prev) =>
                                        checked ? prev.filter((x) => x !== mp.id) : [...prev, mp.id],
                                      )
                                    }
                                  />
                                  <span className="text-sm line-clamp-1">{mp.title}</span>
                                </label>
                              );
                            })}
                          </div>
                          <Textarea
                            placeholder="Wiadomość (opcjonalna) — możesz tu negocjować warunki"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                          />
                        </div>
                        <DialogFooter>
                          <Button
                            onClick={proposeExchange}
                            disabled={offeredIds.length === 0}
                          >
                            Wyślij propozycję
                            {offeredIds.length > 1 ? ` (${offeredIds.length} produkty)` : ""}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>

                <ProductReviews
                  productId={p.id}
                  sellerId={p.seller_id}
                  transactionId={myTransaction?.id ?? null}
                />
              </div>
            </div>

            <aside data-testid="product-purchase-panel" className="order-2 min-w-0 rounded-[20px] bg-card lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
              <div className="px-5 py-7 sm:px-10 sm:py-10">
                {!isPublished && (
                  <p className="mb-6 rounded-xl bg-tint p-4 text-sm leading-relaxed text-foreground/80">
                    {p.status === "archived"
                      ? myTransaction
                        ? "Sprzedawca zdjął to ogłoszenie z portalu. Twój dostęp do zakupionego pliku i licencji pozostaje bez zmian."
                        : "To ogłoszenie zostało zdjęte przez sprzedawcę i nie jest już dostępne do zakupu."
                      : "Ten produkt czeka na weryfikację i nie można go jeszcze kupić."}
                  </p>
                )}

                {(myTransaction || isOwner) && (
                  <>
                    <h2 className="text-xl font-semibold">
                      {isOwner ? "To Twój produkt" : "Masz dostęp do tego produktu"}
                    </h2>
                    <SecureStreamPlayer
                      productId={p.id}
                      buyerEmail={user?.email ?? ""}
                      isOwner={isOwner}
                      deliveryMode={(p as any).license_terms?.delivery_mode ?? "both"}
                      productTitle={p.title}
                    />
                  </>
                )}

                {myTransaction && (
                  <>
                    <EscrowActions
                      transactionId={myTransaction.id}
                      status={myTransaction.status as string}
                      onChanged={() => refetchTx()}
                    />
                    <Button
                      variant="outline"
                      className="mt-4 h-11 w-full rounded-full"
                      onClick={() =>
                        void generateLicensePdf({
                          transactionId: myTransaction.id,
                          createdAt: myTransaction.created_at,
                          productTitle: p.title,
                          productId: p.id,
                          amount: Number(myTransaction.amount),
                          currency: myTransaction.currency,
                          buyerName:
                            user?.user_metadata?.display_name ?? user?.email ?? "Licencjobiorca",
                          buyerEmail: user?.email ?? "",
                          sellerName: seller?.username ?? "Sprzedawca",
                          terms: (p as any).license_terms ?? {},
                        })
                      }
                    >
                      <FileText /> Pobierz licencję PDF
                    </Button>
                  </>
                )}

                {!isOwner && isPublished && !myTransaction && (
                  <div id="panel-zakupu" className="scroll-mt-6">
                    <h2 className="mb-6 text-2xl font-semibold tracking-tight">{isFree ? "Odbierz produkt" : "Kup produkt"}</h2>
                    {(
                      <div className="mb-6">
                        <label htmlFor="guest-email" className="font-semibold">
                          Adres e-mail
                        </label>
                        <Input
                          id="guest-email"
                          type="email"
                          placeholder="np. jan@gmail.com"
                          value={user?.email ?? guestEmail}
                          readOnly={!!user}
                          onChange={(e) => {
                            setGuestEmail(e.target.value);
                            setGuestNeedsLogin(false);
                          }}
                          maxLength={255}
                          autoComplete="email"
                          className="mt-2 h-[52px] rounded-full border-input bg-background px-5 text-base md:text-base"
                        />
                        <p className="mt-2 px-1 text-sm leading-relaxed text-muted-foreground">
                          {user ? "Produkt zostanie przypisany do Twojego konta." : isFree
                            ? "Bez rejestracji — plik pobierzesz od razu, a link dostaniesz też na e-mail."
                            : "Bez rejestracji — od razu przejdziesz do płatności, a po niej pobierzesz plik."}
                        </p>
                        {!user && guestNeedsLogin && (
                          <p className="mt-2 px-1 text-sm text-destructive">
                            Na ten adres masz już konto.{" "}
                            <Link
                              to="/auth"
                              search={{ next: `/product/${productUrlKey(seo ?? p)}?buy=1` } as any}
                              className="font-medium underline"
                            >
                              Zaloguj się, aby kupić
                            </Link>
                          </p>
                        )}
                      </div>
                    )}
                    {!isFree && String(p.currency).toUpperCase() === "PLN" && (
                      <div role="group" aria-labelledby="pay-method-label" className="mb-6">
                        <p id="pay-method-label" className="font-semibold">
                          Wybierz metodę płatności
                        </p>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {PAYMENT_METHODS.map((m) => (
                            <button
                              key={m}
                              type="button"
                              aria-pressed={payMethod === m}
                              aria-label={`${PAYMENT_FEES[m].label}, ${formatPrice(buyerPriceOf(p.price, m), p.currency)}`}
                              onClick={() => setPayMethod(m)}
                              className={`relative flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-xl border px-1 py-3 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${payMethod === m ? "border-primary bg-tint ring-1 ring-primary" : "border-input hover:border-primary/50"}`}
                            >
                              {payMethod === m && <Check className="absolute right-1.5 top-1.5 size-3.5 text-primary" aria-hidden="true" />}
                              <span className="flex h-7 items-center justify-center">
                                {m === "blik" ? <img src={blikLogo.url} alt="BLIK" width={52} height={28} className="h-7 w-[52px] object-contain" />
                                  : m === "p24" ? <img src={p24Logo.url} alt="Przelewy24" width={84} height={28} className="h-7 w-[84px] max-w-full object-contain" />
                                  : <span className="flex items-center gap-1.5 text-sm font-semibold"><CreditCard className="size-5" aria-hidden="true" />Karta</span>}
                              </span>
                              <span className="text-xs tabular-nums text-muted-foreground">
                                {formatPrice(buyerPriceOf(p.price, m), p.currency)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {!isFree && (
                      <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
                        {payMethod === "blik" ? "Kod BLIK wpiszesz w następnym kroku, w bezpiecznym oknie płatności."
                          : payMethod === "p24" ? "W następnym kroku wybierzesz bank i potwierdzisz płatność."
                          : "Dane karty podasz w następnym kroku, w bezpiecznym oknie płatności."}
                      </p>
                    )}
                    <div className="mb-6 rounded-xl bg-tint p-4 sm:p-5" data-testid="purchase-summary">
                      <h3 className="mb-4 text-sm font-semibold">Podsumowanie zakupu</h3>
                      <dl className="space-y-3 text-sm">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4">
                          <dt className="min-w-0 break-words leading-relaxed">{p.title}</dt>
                          <dd className="whitespace-nowrap tabular-nums">{formatPrice(p.price, p.currency)}</dd>
                        </div>
                        {!isFree && <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 text-muted-foreground">
                          <dt>Opłata serwisowa i płatności</dt>
                          <dd className="whitespace-nowrap tabular-nums">{formatPrice(buyerFeeOf(p.price, payMethod), p.currency)}</dd>
                        </div>}
                        <div className="flex items-center justify-between gap-4 border-t border-border pt-4 font-semibold">
                          <dt>Do zapłaty</dt>
                          <dd className="whitespace-nowrap text-xl tabular-nums">{isFree ? "Bezpłatnie" : formatPrice(buyerPriceOf(p.price, payMethod), p.currency)}</dd>
                        </div>
                      </dl>
                    </div>
                    <Button
                      id="przycisk-zakupu"
                      onClick={buy}
                      disabled={guestAuthLoading}
                      className="h-14 w-full text-base font-semibold"
                    >
                      {guestAuthLoading && <Loader2 className="animate-spin" />}
                      {isFree
                        ? "Odbierz bezpłatnie"
                        : `Płacę ${formatPrice(buyerPriceOf(p.price, payMethod), p.currency)}`}
                    </Button>
                    {!isFree && <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" aria-hidden="true" />Płatność obsługiwana przez Stripe</p>}
                    <ClickwrapNotice isFree={isFree} isGuest={!user} />
                    {!user && (
                      <p className="mt-4 text-center text-sm">
                        <Link
                          to="/auth"
                          search={{ next: `/product/${productUrlKey(seo ?? p)}?buy=1` } as any}
                          className="inline-flex min-h-9 items-center font-medium underline underline-offset-4"
                        >
                          Masz już konto? Zaloguj się
                        </Link>
                      </p>
                    )}
                    <DeliveryModeCallout mode={(p as any).license_terms?.delivery_mode ?? "both"} />
                  </div>
                )}
              </div>
            </aside>
          </div>
          {!isOwner && isPublished && !myTransaction && (
            <MobileBuyBar
              label={isFree ? "Bezpłatny" : formatPrice(buyerPriceOf(p.price, payMethod), p.currency)}
              cta={isFree ? "Odbierz" : payMethod === "blik" ? "Kupuję BLIK-iem" : "Kupuję"}
            />
          )}
        </main>
        <SiteFooter />
        <GuestDoneDialog open={!!returnSession} onOpenChange={(o) => !o && setReturnSession(null)}>
          <GuestDoneContent className="max-h-[90vh] overflow-y-auto">
            <GuestDoneHeader>
              <GuestDoneTitle>{returnDl?.status === "ready" ? "Płatność przyjęta — plik jest Twój" : "Potwierdzamy płatność…"}</GuestDoneTitle>
              <GuestDoneDesc>
                {returnDl?.status === "ready"
                  ? "Kliknij przycisk, żeby pobrać plik. Link do pobrania wysłaliśmy też na Twój e-mail."
                  : returnDl?.status === "timeout" || returnDl?.status === "error"
                    ? "Płatność jeszcze się księguje. Link do pobrania przyjdzie na Twój e-mail, gdy tylko bank ją potwierdzi — sprawdź też folder SPAM lub Oferty."
                    : "To zwykle trwa kilka sekund. Nie zamykaj tej strony."}
              </GuestDoneDesc>
            </GuestDoneHeader>
            {returnDl?.status === "ready" && returnDl.url ? (
              <Button asChild size="lg" className="w-full text-base">
                <a href={returnDl.url}>Pobierz plik teraz</a>
              </Button>
            ) : null}
            {returnDl?.status === "ready" ? (
              <div className="rounded-lg border border-border/50 bg-muted/30 p-3">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  <strong className="font-semibold text-foreground">Sprawdź e-mail.</strong> Link do
                  pliku wysłaliśmy na{" "}
                  <strong className="font-semibold text-foreground">
                    {guestClaim?.email ?? "podany adres"}
                  </strong>
                  . Jeśli go nie widzisz, zajrzyj do folderu{" "}
                  <strong className="font-semibold text-foreground">SPAM</strong> lub{" "}
                  <strong className="font-semibold text-foreground">Oferty</strong>.
                </p>
              </div>
            ) : null}
            {returnDl?.status === "ready" ? (
              <p className="text-xs text-muted-foreground text-center">
                Nic się nie dzieje? W Instagramie lub Facebooku stuknij ⋯ i wybierz „Otwórz w przeglądarce”. Link masz też w e-mailu.
              </p>
            ) : returnDl?.status !== "timeout" && returnDl?.status !== "error" ? (
              <div className="flex justify-center py-4"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
            ) : null}
            {returnDl?.status === "ready" && guestClaim && !user ? (
              claimConfirmEmail ? (
                <p className="text-xs leading-relaxed text-muted-foreground text-center">
                  Konto zapisane. Kliknij link potwierdzający wysłany na <strong>{claimConfirmEmail}</strong>, żeby się zalogować.
                </p>
              ) : claimBoxOpen ? (
                <div className="space-y-3 rounded-lg border border-border/50 bg-muted/30 p-4">
                  <p className="text-sm font-medium">
                    Chcesz mieć stały dostęp do zakupionych plików w panelu vlnd?
                  </p>
                  <Input placeholder="Nazwa użytkownika" value={claimUser} onChange={(e) => setClaimUser(e.target.value)} maxLength={30} autoComplete="username" />
                  <Input type="password" placeholder="Hasło (min. 8 znaków)" value={claimPass} onChange={(e) => setClaimPass(e.target.value)} maxLength={72} autoComplete="new-password" />
                  <Button className="w-full" onClick={() => claimAccount(guestClaim.email)} disabled={claiming || !claimUser || !claimPass}>
                    {claiming && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Zapisz hasło i pobierz plik
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    Masz problem z hasłem? Użyj „Nie pamiętasz hasła?” na stronie logowania — link
                    przyjdzie na {guestClaim.email}.
                  </p>
                </div>
              ) : (
                <Button variant="outline" className="w-full" onClick={() => setClaimBoxOpen(true)}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Ustaw hasło do konta i miej zakupy w panelu
                </Button>
              )
            ) : null}
          </GuestDoneContent>
        </GuestDoneDialog>
        <GuestDoneDialog open={!!guestDoneEmail && !user && !returnSession} onOpenChange={(o) => !o && setGuestDoneEmail(null)}>
          <GuestDoneContent>
            <GuestDoneHeader>
              <GuestDoneTitle>Gotowe — plik jest Twój</GuestDoneTitle>
              <GuestDoneDesc>
                {guestDownloadUrl
                  ? "Kliknij przycisk, żeby pobrać plik. Konto nie jest potrzebne."
                  : <>Zakup przypisaliśmy do <strong>{guestDoneEmail}</strong>. Ustaw nazwę użytkownika i hasło, żeby pobrać plik.</>}
              </GuestDoneDesc>
            </GuestDoneHeader>
            <div className="space-y-3">
              {guestDownloadUrl ? (
                <Button asChild size="lg" className="w-full text-base">
                  <a href={guestDownloadUrl}>
                    <Download className="h-4 w-4 mr-2" />
                    Pobierz plik
                  </a>
                </Button>
              ) : null}
              <p className="text-xs leading-relaxed text-muted-foreground text-center">
                {guestDownloadEmailSent ? (
                  <>Link z plikiem wysłaliśmy też na <strong>{guestDoneEmail}</strong> — jeśli go nie widzisz, sprawdź folder <strong>SPAM</strong> lub <strong>Oferty</strong>.</>
                ) : guestDownloadUrl ? (
                  <>Nie udało się wysłać e-maila z linkiem — pobierz plik teraz przyciskiem powyżej.</>
                ) : (
                  <>E-mail nie został wysłany. Ustaw hasło, żeby pobrać plik i zachować dostęp w panelu.</>
                )}
              </p>
              {claimConfirmEmail ? (
                <p className="text-xs leading-relaxed text-muted-foreground text-center">
                  Konto zapisane. Kliknij link potwierdzający wysłany na <strong>{claimConfirmEmail}</strong>, żeby się zalogować.
                </p>
              ) : guestDownloadUrl && !claimBoxOpen ? (
                <Button variant="outline" className="w-full" onClick={() => setClaimBoxOpen(true)}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Załóż konto i miej pliki w panelu
                </Button>
              ) : (
                <div className="space-y-3 rounded-lg border border-border/50 bg-muted/30 p-4">
                  {guestDownloadUrl ? (
                    <p className="text-sm font-medium">Opcjonalnie: stały dostęp do plików w panelu vlnd.</p>
                  ) : null}
                  <Input placeholder="Nazwa użytkownika" value={claimUser} onChange={(e) => setClaimUser(e.target.value)} maxLength={30} autoComplete="username" />
                  <Input type="password" placeholder="Hasło (min. 8 znaków)" value={claimPass} onChange={(e) => setClaimPass(e.target.value)} maxLength={72} autoComplete="new-password" />
                  <Button className="w-full" variant={guestDownloadUrl ? "outline" : "default"} onClick={() => claimAccount()} disabled={claiming || !claimUser || !claimPass}>
                    {claiming && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    {guestDownloadUrl ? "Załóż konto" : "Zapisz i pobierz plik"}
                  </Button>
                </div>
              )}
            </div>
          </GuestDoneContent>
        </GuestDoneDialog>
        <CheckoutDialog
          clientSecret={checkoutSecret}
          open={checkoutOpen}
          onOpenChange={setCheckoutOpen}
          sellerPrice={Number(p.price)}
          paymentMethod={String(p.currency).toUpperCase() === "PLN" ? payMethod : "card"}
          currency={p.currency}
        />
      </div>
    </TooltipProvider>
  );
}

function ReferralButton({
  productId,
  productKey,
  referrerId,
  pct,
  price,
}: {
  productId: string;
  productKey: string;
  referrerId: string;
  pct: number;
  price: number;
}) {
  const earn = referralEarning(price, pct);
  const [copied, setCopied] = useState(false);
  const link = buildReferralLink(productId, referrerId, productKey);
  const handle = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success(
        earn > 0 ? `Link skopiowany! Za każdy zakup z tego linku zarobisz ${formatPln(earn)}.` : `Link polecający skopiowany! Za każdy zakup z tego linku dostaniesz ${pct}% prowizji.`,
      );
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Nie udało się skopiować linku");
    }
  };
  return (
    <Button
      onClick={handle}
      variant="outline"
      className="h-11 rounded-full border-primary px-5 text-primary"
    >
      {copied ? <Check /> : <Share2 />}
      {copied ? "Link partnera skopiowany" : earn > 0 ? `Zarabiaj ${formatPln(earn)} za polecenie` : `Generuj link polecający (${pct}%)`}
    </Button>
  );
}

function ShareButton({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link skopiowany! Wklej go na swoich social mediach.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Nie udało się skopiować linku");
    }
  };

  const share = async () => {
    if (typeof navigator !== "undefined" && (navigator as any).share) {
      try {
        await (navigator as any).share({ title, url });
        return;
      } catch {
        // użytkownik anulował lub brak wsparcia — kopiujemy link
      }
    }
    await copyLink();
  };

  return (
    <>
      <Button onClick={share} variant="outline" className="h-11 rounded-full px-5">
        <Share2 /> Udostępnij
      </Button>
      <Button onClick={copyLink} variant="outline" className="h-11 rounded-full px-5">
        {copied ? <Check /> : <LinkIcon />}
        {copied ? "Skopiowano" : "Skopiuj link"}
      </Button>
    </>
  );
}

function SamplePreview({ url, title }: { url: string; title: string }) {
  const lower = url.toLowerCase().split("?")[0];
  const isAudio = /\.(mp3|wav|ogg|m4a|aac|flac)$/.test(lower);
  const isVideo = /\.(mp4|webm|mov|m4v)$/.test(lower);
  const isImage = /\.(png|jpe?g|webp|gif|avif)$/.test(lower);
  const isPdf = /\.pdf$/.test(lower);

  if (isAudio) return <audio controls controlsList="nodownload" src={url} className="w-full" />;
  if (isVideo)
    return (
      <video controls controlsList="nodownload" src={url} className="w-full rounded-lg max-h-80" />
    );
  if (isImage)
    return (
      <img
        src={url}
        alt={`Próbka — ${title}`}
        className="w-full rounded-lg max-h-80 object-contain"
      />
    );
  if (isPdf)
    return (
      <iframe
        src={url}
        title={`Próbka — ${title}`}
        className="h-96 w-full rounded-lg border border-border bg-muted"
      />
    );
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="text-sm font-medium text-primary underline"
    >
      Otwórz próbkę w nowej karcie
    </a>
  );
}

function LicenseSummary({
  terms,
  productTitle,
  sellerName,
}: {
  terms: any;
  productTitle?: string;
  sellerName?: string;
}) {
  const t = terms ?? {};
  const [expanded, setExpanded] = useState(false);
  const typeKey =
    (t.license_type as keyof typeof LICENSE_TYPE_LABELS) ??
    (t.exclusive ? "exclusive" : "personal");
  const typeLabel = LICENSE_TYPE_LABELS[typeKey] ?? "Personal";
  const text = generateLicenseText({ terms: t, productTitle, sellerName });
  return (
    <div className="my-7 border-y border-border">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex min-h-14 w-full items-center justify-between gap-2 text-left"
      >
        <span className="font-medium">
          Licencja: {typeLabel}
        </span>
        <span className="flex items-center gap-1 text-sm text-muted-foreground">
          {expanded ? "Ukryj" : "Pokaż warunki"}
          <ChevronDown
            className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </span>
      </button>
      {expanded && (
        <div className="pb-5">
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground/85">
            {text}
          </pre>
          <p className="mt-3 text-sm text-muted-foreground">
            Pełna wersja licencji z Twoimi danymi zostanie dołączona do zamówienia jako PDF.
          </p>
        </div>
      )}
    </div>
  );
}

function SecureStreamPlayer({
  productId,
  buyerEmail,
  isOwner,
  deliveryMode = "both",
  productTitle,
}: {
  productId: string;
  buyerEmail: string;
  isOwner: boolean;
  deliveryMode?: "stream" | "download" | "both";
  productTitle?: string;
}) {
  const fetchUrl = useServerFn(getSecureStreamUrl);
  const { user } = useAuth();
  const [dlState, setDlState] = useState<"idle" | "preparing" | "started">("idle");
  const [dlLink, setDlLink] = useState<{ href: string; name: string } | null>(null);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["stream-url", productId, user?.id],
    enabled: !!user,
    gcTime: 0,
    queryFn: () => fetchUrl({ data: { productId } }),
    staleTime: 50 * 60 * 1000, // 50 min
  });

  if (isLoading) {
    return (
      <div className="mt-4 rounded-xl bg-tint p-5 text-sm text-muted-foreground">
        Przygotowuję bezpieczny dostęp...
      </div>
    );
  }
  if (error || !data?.url) {
    return (
      <div className="mt-4 rounded-xl bg-destructive/5 p-5 text-sm text-destructive">
        Nie udało się załadować zawartości.
      </div>
    );
  }

  const lower = data.url.toLowerCase().split("?")[0];
  const isAudio = /\.(mp3|wav|ogg|m4a|aac|flac)$/.test(lower);
  const isVideo = /\.(mp4|webm|mov|m4v)$/.test(lower);
  const watermark = isOwner ? "PODGLĄD WŁAŚCICIELA" : buyerEmail;
  const showStream = deliveryMode !== "download";
  const showDownload = deliveryMode !== "stream" || isOwner;

  const headerLabel =
    deliveryMode === "download"
      ? "Twój dostęp (plik do pobrania)"
      : deliveryMode === "stream"
        ? "Twój dostęp (tylko streaming)"
        : "Twój dostęp (streaming + pobieranie)";


  const triggerSave = (href: string, name: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = name;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleDownload = async () => {
    setDlState("preparing");
    setDlLink(null);
    try {
      await runDownload();
    } finally {
      setDlState((s) => (s === "preparing" ? "idle" : s));
    }
  };

  const runDownload = async () => {
    const latest = await refetch();
    if (latest.error || !latest.data) {
      toast.error("Nie udało się potwierdzić dostępu. Zaloguj się ponownie i spróbuj jeszcze raz.");
      return;
    }
    const access = latest.data;
    const downloads = (access as any)?.downloads as
      | Array<{ url: string; name: string }>
      | undefined;
    const fallback = (access as any)?.downloadUrl || access?.url;
    const files = downloads?.length
      ? downloads
      : fallback && typeof fallback === "string"
        ? [{ url: fallback, name: (access as any)?.downloadName || productTitle || "plik" }]
        : [];
    if (files.length === 0) {
      toast.error(
        "Nie udało się przygotować pliku do pobrania. Odśwież stronę i spróbuj ponownie.",
      );
      return;
    }
    try {
      const validFiles = files.map((file) => {
        const url = new URL(file.url, window.location.origin);
        if (url.pathname.startsWith("/_serverFn")) throw new Error("Invalid download endpoint");
        return { ...file, url };
      });

      if (validFiles.length === 1) {
        const href = access.saveUrl ?? validFiles[0].url.toString();
        triggerSave(href, validFiles[0].name);
        setDlLink({ href, name: validFiles[0].name });
        setDlState("started");
        return;
      }

      toast.info(`Przygotowuję archiwum z ${validFiles.length} plikami...`);
      const zip = new JSZip();
      await Promise.all(
        validFiles.map(async (file) => {
          const response = await fetch(file.url);
          if (!response.ok) throw new Error("Could not download file");
          zip.file(file.name, await response.blob());
        }),
      );
      const archive = await zip.generateAsync({ type: "blob" });
      const archiveUrl = URL.createObjectURL(archive);
      const zipName = `${(productTitle || "produkt").replace(/[^\w\-. ]+/g, "_")}.zip`;
      triggerSave(archiveUrl, zipName);
      setDlLink({ href: archiveUrl, name: zipName });
      setDlState("started");
      setTimeout(() => URL.revokeObjectURL(archiveUrl), 10 * 60_000);
    } catch {
      toast.error("Nie udało się przygotować linku do pliku. Spróbuj ponownie za chwilę.");
    }
  };

  return (
    <div className="mt-4 rounded-xl bg-tint p-5">
      <div className="mb-4">
        <p className="font-medium">{headerLabel}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">Link wygasa za ok. godzinę.</p>
      </div>

      {showStream &&
        (isVideo ? (
          <div className="relative rounded-lg overflow-hidden bg-black">
            <video
              controls
              controlsList="nodownload noremoteplayback"
              disablePictureInPicture
              onContextMenu={(e) => e.preventDefault()}
              src={data.url}
              className="w-full max-h-[420px]"
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 select-none">
              <div className="flex justify-end">
                <span className="text-[11px] font-mono text-white/70 bg-black/40 px-2 py-1 rounded">
                  {watermark}
                </span>
              </div>
              <div className="flex justify-start">
                <span className="text-[11px] font-mono text-white/70 bg-black/40 px-2 py-1 rounded">
                  {watermark}
                </span>
              </div>
            </div>
          </div>
        ) : isAudio ? (
          <div>
            <audio
              controls
              controlsList="nodownload"
              onContextMenu={(e) => e.preventDefault()}
              src={data.url}
              className="w-full"
            />
            <p className="mt-2 text-[11px] font-mono text-muted-foreground">
              Licencja przypisana do: {watermark}
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Ten typ pliku nie jest odtwarzany w przeglądarce — użyj przycisku pobierania poniżej.
          </p>
        ))}

      {showDownload && (
        <div className={showStream ? "mt-3" : ""}>
          <Button
            onClick={handleDownload}
            disabled={dlState === "preparing"}
            className="h-12 w-full text-base font-semibold"
          >
            {dlState === "preparing" ? <Loader2 className="animate-spin" /> : <Download />}
            {dlState === "preparing"
              ? "Przygotowuję plik..."
              : (data as any)?.downloads?.length > 1
                ? "Pobierz wszystkie pliki (ZIP)"
                : "Pobierz plik"}
          </Button>
          {dlState === "started" && dlLink && (
            <div className="mt-3 rounded-lg bg-card p-4 text-sm">
              <p className="flex items-center gap-2 font-medium text-success">
                <CheckCircle2 className="h-4 w-4" /> Pobieranie rozpoczęte!
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Plik zapisuje się w folderze „Pobrane". Na iPhonie sprawdź ikonę strzałki przy
                pasku adresu, a na Androidzie powiadomienia.
              </p>
              <a
                href={dlLink.href}
                download={dlLink.name}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary underline underline-offset-2"
              >
                <Download className="h-3 w-3" /> Nie widzisz pliku? Kliknij tutaj, aby pobrać
              </a>
            </div>
          )}
          {deliveryMode === "stream" && (isVideo || isAudio) && isOwner && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Pobieranie widoczne tylko dla Ciebie (właściciela). Kupujący otrzymują wyłącznie
              streaming.
            </p>
          )}
        </div>
      )}

      {deliveryMode === "stream" && !isVideo && !isAudio && !isOwner && (
        <p className="mt-3 text-[11px] text-destructive">
          Sprzedawca oznaczył ten produkt jako „tylko streaming", ale format pliku nie umożliwia
          odtwarzania w przeglądarce. Skontaktuj się ze sprzedawcą lub zespołem vlnd.
        </p>
      )}

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        Treść chroniona prawem autorskim. Nagrywanie, kopiowanie i redystrybucja są zabronione i
        mogą być podstawą roszczeń.
      </p>
    </div>
  );
}

function DeliveryModeCallout({ mode }: { mode: "stream" | "download" | "both" }) {
  const cfg =
    mode === "stream"
      ? {
          icon: <PlayCircle className="size-6" strokeWidth={1.5} />,
          title: "Tylko streaming w przeglądarce",
          desc: "Po zakupie odtworzysz plik bezpośrednio na tej stronie. Sprzedawca nie udostępnia pobierania — nie zapiszesz kopii na dysku.",
        }
      : mode === "download"
        ? {
            icon: <Download className="size-6" strokeWidth={1.5} />,
            title: "Plik do pobrania",
            desc: "Po zakupie otrzymasz przycisk pobierania — plik zapiszesz lokalnie na swoim urządzeniu.",
          }
        : {
            icon: <PlayCircle className="size-6" strokeWidth={1.5} />,
            title: "Streaming + pobieranie",
            desc: "Po zakupie możesz zarówno odtworzyć plik w przeglądarce, jak i pobrać go na dysk.",
          };
  return (
    <div className="mt-6 flex gap-3.5 border-t border-border pt-6">
      <div className="shrink-0 text-tone-teal">{cfg.icon}</div>
      <div className="min-w-0">
        <p className="text-sm font-semibold">{cfg.title}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{cfg.desc}</p>
      </div>
    </div>
  );
}

function ClickwrapNotice({ isFree, isGuest }: { isFree: boolean; isGuest: boolean }) {
  const docLink = "underline underline-offset-2 hover:text-foreground";
  return (
    <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
      Klikając przycisk, akceptujesz{" "}
      <Link to="/regulamin" target="_blank" className={docLink}>
        Regulamin
      </Link>{" "}
      i{" "}
      <Link to="/polityka-prywatnosci" target="_blank" className={docLink}>
        Politykę prywatności
      </Link>{" "}
      ({OPERATOR_NAME})
      {!isFree &&
        ", żądasz natychmiastowego dostarczenia treści cyfrowej i przyjmujesz do wiadomości, że tracisz prawo odstąpienia od umowy z chwilą rozpoczęcia pobierania (art. 38 pkt 13 ustawy o prawach konsumenta)"}
      {isGuest && ". Potwierdzasz, że masz ukończone 18 lat lub 13 lat i zgodę opiekuna"}.
    </p>
  );
}

function ExpandableDescription({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [open, text]);
  return (
    <div>
      <div className="relative">
        <p
          ref={ref}
          className={`whitespace-pre-wrap text-base leading-relaxed text-foreground/90 [overflow-wrap:anywhere] ${open ? "" : "max-h-72 overflow-hidden lg:max-h-[30rem]"}`}
        >
          {text}
        </p>
        {!open && overflows && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-card to-transparent" />
        )}
      </div>
      {overflows && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="mt-1 inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline"
        >
          {open ? "Zwiń opis" : "Rozwiń opis"}
        </button>
      )}
    </div>
  );
}

function MobileBuyBar({ label, cta }: { label: string; cta: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = document.getElementById("przycisk-zakupu")?.getBoundingClientRect();
        setVisible(!!rect && (rect.bottom < 0 || rect.top > window.innerHeight));
      });
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-200 lg:hidden ${visible ? "translate-y-0" : "translate-y-full"}`}
      aria-hidden={!visible}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <span className="truncate text-lg font-semibold tabular-nums">{label}</span>
        <Button
          size="lg"
          tabIndex={visible ? 0 : -1}
          className="h-11 font-semibold"
          onClick={() => {
            const el = document.getElementById("panel-zakupu");
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
            window.setTimeout(() => el?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true }), 450);
          }}
        >
          {cta}
        </Button>
      </div>
    </div>
  );
}
