import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/lib/supabase-browser";
import { needsAnswer, onConsentChange } from "@/lib/consent";
import {
  ALL_OFF,
  ALL_ON,
  COOKIE_BANNER_VERSION,
  getCookiePrefs,
  saveCookiePrefs,
  type CookiePrefs,
} from "@/lib/cookie-prefs";

const OPEN_EVENT = "vlnd:open-cookie-settings";

export function openCookieSettings() {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}

const ROWS: { key: Exclude<keyof CookiePrefs, "necessary">; label: string; desc: string }[] = [
  {
    key: "functional",
    label: "Funkcjonalne",
    desc: "Wybrany język i zamknięte okna.",
  },
  {
    key: "analytics",
    label: "Analityczne",
    desc: "Kliknięcia w przyciski i linki, mierzone przez Lovable. Same odwiedziny liczymy bez identyfikowania osób.",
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

/** The browser's Global Privacy Control signal overrides these two choices. */
const isBlockedByBrowser = (key: keyof CookiePrefs) =>
  (key === "analytics" || key === "marketing") &&
  "globalPrivacyControl" in navigator &&
  navigator.globalPrivacyControl === true;

async function recordConsent(prefs: CookiePrefs) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  const { error } = await supabase.from("cookie_consents").insert({
    ...prefs,
    user_id: data.user.id,
    banner_version: COOKIE_BANNER_VERSION,
  });
  if (error) console.error("Cookie consent was not recorded", error);
}

export function CookieBanner() {
  const [asking, setAsking] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [prefs, setPrefs] = useState<CookiePrefs>(ALL_OFF);

  const openedFrom = useRef<Element | null>(null);

  const openSettings = () => {
    openedFrom.current = document.activeElement;
    setPrefs(getCookiePrefs() ?? ALL_OFF);
    setSettingsOpen(true);
  };

  useEffect(() => {
    const sync = async () =>
      setAsking(!getCookiePrefs() || (await needsAnswer(["analytics", "advertising"])));
    void sync();
    const stopWatching = onConsentChange(() => void sync());
    window.addEventListener(OPEN_EVENT, openSettings);
    return () => {
      stopWatching();
      window.removeEventListener(OPEN_EVENT, openSettings);
    };
  }, []);

  const save = (value: CookiePrefs) => {
    saveCookiePrefs(value);
    setAsking(false);
    if (settingsOpen) toast.success("Zapisano ustawienia cookies");
    setSettingsOpen(false);
    void recordConsent(getCookiePrefs() ?? value);
  };

  return (
    <>
      {asking && !settingsOpen && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] font-[Figtree,sans-serif] sm:p-4">
          <section
            aria-label="Pliki cookies"
            className="cookie-panel pointer-events-auto mx-auto max-w-4xl rounded-2xl border border-border bg-card p-4 sm:flex sm:items-center sm:gap-6 sm:px-5"
          >
            <p className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-foreground/80">
              Używamy niezbędnych cookies, a za Twoją zgodą także funkcjonalnych, analitycznych,
              afiliacyjnych i marketingowych. Zgodę możesz w każdej chwili wycofać.{" "}
              <Link to="/polityka-prywatnosci" className="font-medium text-foreground underline underline-offset-2">
                Polityka cookies
              </Link>
              {" · "}
              <button
                type="button"
                onClick={openSettings}
                className="font-medium text-foreground underline underline-offset-2"
              >
                Ustawienia
              </button>
            </p>
            <div className="mt-3 grid gap-2 min-[360px]:grid-cols-2 sm:mt-0 sm:flex sm:shrink-0">
              <Button variant="outline" className="h-10 rounded-full px-4" onClick={() => save(ALL_OFF)}>
                Tylko niezbędne
              </Button>
              <Button className="h-10 rounded-full px-4" onClick={() => save(ALL_ON)}>
                Akceptuję wszystkie
              </Button>
            </div>
          </section>
        </div>
      )}

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent
          onCloseAutoFocus={() => {
            // The dialog has no trigger of its own, so return focus to whichever link opened it.
            if (openedFrom.current instanceof HTMLElement) openedFrom.current.focus({ preventScroll: true });
          }}
          className="flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] flex-col gap-0 rounded-2xl bg-card p-5 font-[Figtree,sans-serif] sm:rounded-2xl sm:p-6"
        >
          <DialogTitle className="pr-8 text-xl font-medium">Ustawienia cookies</DialogTitle>
          <DialogDescription className="mt-1.5 text-[0.8125rem] leading-snug">
            Wybierz, na co się zgadzasz. Możesz to zmienić w każdej chwili.{" "}
            <Link
              to="/polityka-prywatnosci"
              onClick={() => setSettingsOpen(false)}
              className="font-medium text-foreground underline underline-offset-2"
            >
              Polityka cookies
            </Link>
          </DialogDescription>

          <div className="mt-4 min-h-0 divide-y divide-border overflow-y-auto border-y border-border">
            <div className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-medium">Niezbędne</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Logowanie, bezpieczeństwo i płatności.
                </p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">Zawsze aktywne</span>
            </div>
            {ROWS.map((row) => {
              const blocked = settingsOpen && isBlockedByBrowser(row.key);
              return (
                <label key={row.key} className="flex cursor-pointer items-center justify-between gap-4 py-3">
                  <span>
                    <span className="block text-sm font-medium">{row.label}</span>
                    <span className="block text-xs leading-relaxed text-muted-foreground">
                      {blocked ? "Wyłączone przez ustawienie prywatności Twojej przeglądarki." : row.desc}
                    </span>
                  </span>
                  <Switch
                    aria-label={row.label}
                    disabled={blocked}
                    checked={!blocked && prefs[row.key]}
                    onCheckedChange={(checked) => setPrefs((current) => ({ ...current, [row.key]: checked }))}
                  />
                </label>
              );
            })}
          </div>

          <Button className="mt-4 h-11 shrink-0 rounded-full" onClick={() => save(prefs)}>
            Zapisz mój wybór
          </Button>
          <div className="mt-2 grid shrink-0 gap-2 min-[360px]:grid-cols-2">
            <Button variant="outline" className="h-10 rounded-full px-2" onClick={() => save(ALL_OFF)}>
              Tylko niezbędne
            </Button>
            <Button variant="outline" className="h-10 rounded-full px-2" onClick={() => save(ALL_ON)}>
              Akceptuję wszystkie
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
