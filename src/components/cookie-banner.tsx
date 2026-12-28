import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase-browser";

export const COOKIE_BANNER_VERSION = "2026-02";
const STORAGE_KEY = "vlnd_cookie_consent_v2";

export type CookiePrefs = {
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  affiliation: boolean;
};

const ALL_OFF: CookiePrefs = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
  affiliation: false,
};

const ALL_ON: CookiePrefs = {
  necessary: true,
  functional: true,
  analytics: true,
  marketing: true,
  affiliation: true,
};

export function getCookiePrefs(): CookiePrefs | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { version?: string; prefs?: CookiePrefs };
    if (parsed.version !== COOKIE_BANNER_VERSION || !parsed.prefs) return null;
    return { ...ALL_OFF, ...parsed.prefs, necessary: true };
  } catch {
    return null;
  }
}

/** Affiliate cookies are only allowed once the visitor opted in. */
export function affiliationCookiesAllowed(): boolean {
  return getCookiePrefs()?.affiliation === true;
}

export function openCookieSettings() {
  window.dispatchEvent(new CustomEvent("vlnd:open-cookie-settings"));
}

export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);
  const [prefs, setPrefs] = useState<CookiePrefs>(ALL_OFF);

  useEffect(() => {
    const stored = getCookiePrefs();
    if (!stored) setOpen(true);
    else setPrefs(stored);

    const reopen = () => {
      setPrefs(getCookiePrefs() ?? ALL_OFF);
      setDetails(true);
      setOpen(true);
    };
    window.addEventListener("vlnd:open-cookie-settings", reopen);
    return () => window.removeEventListener("vlnd:open-cookie-settings", reopen);
  }, []);

  const persist = async (value: CookiePrefs) => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: COOKIE_BANNER_VERSION,
        prefs: value,
        at: new Date().toISOString(),
      }),
    );
    setOpen(false);
    setDetails(false);
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await supabase.from("cookie_consents").insert({
        user_id: data.user.id,
        banner_version: COOKIE_BANNER_VERSION,
        necessary: true,
        functional: value.functional,
        analytics: value.analytics,
        marketing: value.marketing,
        affiliation: value.affiliation,
      });
    }
  };

  if (!open) return null;

  const rows: { key: keyof Omit<CookiePrefs, "necessary">; label: string; desc: string }[] = [
    {
      key: "functional",
      label: "Funkcjonalne",
      desc: "Zapamiętują język, zamknięte okna i preferencje odtwarzacza.",
    },
    {
      key: "analytics",
      label: "Analityczne",
      desc: "Statystyki odwiedzin i wydajności serwisu (dane zbiorcze).",
    },
    {
      key: "affiliation",
      label: "Afiliacyjne",
      desc: "Przypisują sprzedaż osobie polecającej przez 30 dni.",
    },
    {
      key: "marketing",
      label: "Marketingowe",
      desc: "Dopasowanie treści promocyjnych i remarketing.",
    },
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] font-[Figtree,sans-serif] sm:p-4">
      <section
        aria-label="Pliki cookies"
        className={cn(
          "cookie-panel pointer-events-auto mx-auto rounded-2xl border border-border bg-card p-4",
          details ? "max-w-xl sm:p-5" : "max-w-4xl sm:flex sm:items-center sm:gap-6 sm:px-5",
        )}
      >
        <p className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-foreground/80">
          Używamy niezbędnych cookies, a za Twoją zgodą także funkcjonalnych, analitycznych,
          afiliacyjnych i marketingowych. Zgodę możesz w każdej chwili wycofać.{" "}
          <Link to="/polityka-prywatnosci" className="font-medium text-foreground underline underline-offset-2">
            Polityka cookies
          </Link>
          {!details && (
            <>
              {" · "}
              <button
                type="button"
                onClick={() => setDetails(true)}
                className="font-medium text-foreground underline underline-offset-2"
              >
                Ustawienia
              </button>
            </>
          )}
        </p>

        {details && (
          <div className="mt-4 max-h-[45vh] divide-y divide-border overflow-y-auto border-y border-border">
            <div className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-medium">Niezbędne</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Logowanie, bezpieczeństwo, koszyk i płatności. Zawsze aktywne.
                </p>
              </div>
              <Switch checked disabled aria-label="Niezbędne" />
            </div>
            {rows.map((r) => (
              <div key={r.key} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-medium">{r.label}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{r.desc}</p>
                </div>
                <Switch
                  aria-label={r.label}
                  checked={prefs[r.key]}
                  onCheckedChange={(v) => setPrefs((p) => ({ ...p, [r.key]: v }))}
                />
              </div>
            ))}
          </div>
        )}

        <div className={cn("mt-3 grid grid-cols-2 gap-2", details ? "mt-4 sm:flex" : "sm:mt-0 sm:flex sm:shrink-0")}>
          <Button variant="outline" className="h-10 rounded-full px-4" onClick={() => persist(ALL_OFF)}>
            Tylko niezbędne
          </Button>
          <Button className="h-10 rounded-full px-4" onClick={() => persist(ALL_ON)}>
            Akceptuję wszystkie
          </Button>
          {details && (
            <Button variant="outline" className="col-span-2 h-10 rounded-full px-4" onClick={() => persist(prefs)}>
              Zapisz mój wybór
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
