import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { supabase } from "@/lib/supabase-browser";

import { createLovableAuth } from "@lovable.dev/cloud-auth-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth-shell";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { passwordErrorMessage, signupNeedsRecovery } from "@/lib/auth-errors";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { next?: string; mode?: "signup" } => ({
    next: typeof s.next === "string" ? s.next : undefined,
    mode: s.mode === "signup" ? "signup" : undefined,
  }),
  head: () => ({ meta: [
    { title: "Dołącz lub zaloguj się — vlnd" },
    { name: "description", content: "Załóż konto vlnd, aby sprzedawać własne materiały cyfrowe i zarządzać zakupami." },
    { property: "og:title", content: "Dołącz do vlnd" },
    { property: "og:description", content: "Twoje produkty cyfrowe i zakupy w jednym miejscu." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    ...SHARE_IMAGE_META,
  ] }),

  component: AuthPage,
});

// Only allow same-origin relative paths for post-auth return.
function safeNext(next: string | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  if (/[\u0000-\u001f]/.test(next)) return null;
  try {
    const u = new URL(next, "https://vlnd.pl");
    if (u.origin !== "https://vlnd.pl") return null;
    return u.pathname + u.search + u.hash;
  } catch { return null; }
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5h-1.9V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.5 29.3 4.5 24 4.5 13.2 4.5 4.5 13.2 4.5 24S13.2 43.5 24 43.5 43.5 34.8 43.5 24c0-1.2-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.7 19 13 24 13c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.5 29.3 4.5 24 4.5 16.4 4.5 9.8 8.8 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 43.5c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.2-7.9l-6.5 5C9.7 38.9 16.2 43.5 24 43.5z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2c-.4.4 6.6-4.8 6.6-14.8 0-1.2-.1-2.4-.4-4z"
      />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const { next, mode } = Route.useSearch();
  const nextPath = safeNext(next);
  const lovableAuth = createLovableAuth();
  const [tab, setTab] = useState<"signin" | "signup">(mode ?? "signin");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptRegistration, setAcceptRegistration] = useState(false);

  const [showSpamNotice, setShowSpamNotice] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [registrationRecovery, setRegistrationRecovery] = useState(false);

  const goNext = () => {
    if (nextPath) {
      window.location.href = nextPath;
    } else {
      navigate({ to: "/dashboard" });
    }
  };

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Zalogowano");
    goNext();
  };

  const sendReset = async () => {
    const v = resetEmail.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return toast.error("Podaj poprawny adres e-mail.");
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(v, {
      redirectTo: `${window.location.origin}/reset-hasla`,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    setResetOpen(false);
    toast.success("Wysłaliśmy link do zmiany hasła. Sprawdź skrzynkę (także SPAM).");
  };

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptRegistration)
      return toast.error("Potwierdź wymagania wieku i zaakceptuj dokumenty serwisu.");
    setLoading(true);
    const redirectTo = nextPath ? `${window.location.origin}${nextPath}` : window.location.origin;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: { age_consent_accepted: true },
      },
    });
    setLoading(false);
    if (signupNeedsRecovery(error, data.user)) {
      setResetEmail(email.trim());
      setRegistrationRecovery(true);
      setResetOpen(true);
      setPassword("");
      return;
    }
    if (error) return toast.error(passwordErrorMessage(error));
    setPendingEmail(email);
    setShowSpamNotice(true);
    // Wait on THIS tab/device until the e-mail is confirmed (link may be opened elsewhere),
    // then sign in here so the onboarding (username) appears on the original screen.
    const creds = { email, password };
    const started = Date.now();
    const poll = async () => {
      if (Date.now() - started > 60 * 60 * 1000) return;
      const { data: s } = await supabase.auth.getSession();
      if (s.session) {
        setShowSpamNotice(false);
        window.location.href = nextPath ?? "/";
        return;
      }
      const { data, error: e2 } = await supabase.auth.signInWithPassword(creds);
      if (!e2 && data.session) {
        setShowSpamNotice(false);
        toast.success("Dziękujemy! Adres e-mail potwierdzony — ustaw nazwę użytkownika.");
        window.location.href = nextPath ?? "/";
        return;
      }
      setTimeout(poll, 5000);
    };
    setTimeout(poll, 5000);
  };

  const google = async () => {
    setLoading(true);
    const redirectUri = nextPath ? `${window.location.origin}${nextPath}` : window.location.origin;
    const r = await lovableAuth.signInWithOAuth("google", { redirect_uri: redirectUri });
    if (r.error) {
      setLoading(false);
      toast.error("Logowanie Google nie powiodło się");
      return;
    }
    if (r.redirected) return;

    if (r.tokens) await supabase.auth.setSession(r.tokens);
    goNext();
  };

  return (
    <>
      <AuthShell>
          <h1 className="page-title mb-6 text-[2rem] leading-tight">{tab === "signup" ? "Dołącz do vlnd" : "Dobrze Cię widzieć"}</h1>
          <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")}>
            <TabsList className="page-tabs">
              <TabsTrigger value="signin">Zaloguj</TabsTrigger>
              <TabsTrigger value="signup">Rejestracja</TabsTrigger>
            </TabsList>

            <div className="mt-5 space-y-2">
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={google}
                className="h-12 w-full"
              >
                <GoogleIcon />
                Kontynuuj przez Google
              </Button>
              <p className="text-center text-xs text-muted-foreground">Szybko i bez hasła.</p>
            </div>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              lub przez e-mail
              <div className="h-px flex-1 bg-border" />
            </div>

            <TabsContent value="signin" className="space-y-4">
              <form onSubmit={signIn} className="space-y-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password">Hasło</Label>
                  <div className="relative">
                    <Input
                      id="signin-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-11"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1 h-9 w-9 text-muted-foreground"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Ukryj hasło" : "Pokaż hasło"}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setRegistrationRecovery(false);
                    setResetOpen(true);
                  }}
                  className="text-xs text-primary hover:underline"
                >
                  Nie pamiętam hasła
                </button>
                <Button
                  disabled={loading}
                  type="submit"
                  size="lg"
                  className="h-12 w-full text-base"
                >
                  Zaloguj się
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="space-y-4">
              <form onSubmit={signUp} className="space-y-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Nazwę użytkownika wybierzesz zaraz po potwierdzeniu adresu e-mail.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Hasło</Label>
                  <div className="relative">
                    <Input
                      id="signup-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-11"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1 h-9 w-9 text-muted-foreground"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Ukryj hasło" : "Pokaż hasło"}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Min. 8 znaków. Sprawdzamy bazę wyciekłych haseł.
                  </p>
                </div>
                <label className="flex items-start gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    required
                    checked={acceptRegistration}
                    onChange={(e) => setAcceptRegistration(e.target.checked)}
                  />
                  <span>
                    Mam ukończone 18 lat albo co najmniej 13 lat i zgodę rodzica/opiekuna prawnego.
                    Akceptuję{" "}
                    <Link to="/regulamin" className="text-primary hover:underline">
                      Regulamin
                    </Link>{" "}
                    i zapoznałem/am się z{" "}
                    <Link to="/polityka-prywatnosci" className="text-primary hover:underline">
                      Polityką prywatności
                    </Link>
                    . <span className="text-destructive">*</span>
                  </span>
                </label>
                <div className="border-l-2 border-tone-violet pl-3 text-xs leading-relaxed text-muted-foreground">
                  Po rejestracji otrzymasz email z linkiem aktywacyjnym. Musisz potwierdzić adres
                  przed pierwszym logowaniem.
                </div>

                <Button
                  disabled={loading || !acceptRegistration}
                  type="submit"
                  size="lg"
                  className="h-12 w-full text-base"
                >
                  Utwórz konto
                </Button>
              </form>
            </TabsContent>
          </Tabs>
      </AuthShell>

      <AlertDialog open={showSpamNotice} onOpenChange={setShowSpamNotice}>
        <AlertDialogContent className="border-border">
          <AlertDialogHeader>
            <MailCheck aria-hidden="true" strokeWidth={1.25} className="mx-auto mb-2 size-14 text-tone-teal" />
            <AlertDialogTitle className="text-center">
              Sprawdź swoją skrzynkę email
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm">
                <p className="text-center">
                  Wysłaliśmy link aktywacyjny na adres{" "}
                  <span className="font-semibold text-foreground">{pendingEmail}</span>.
                </p>
                <div className="border-l-2 border-tone-amber pl-4 text-left">
                    <div className="space-y-1.5">
                      <p className="font-semibold text-foreground">Nie widzisz maila?</p>
                      <p>
                        Sprawdź folder <span className="font-semibold text-foreground">SPAM</span>{" "}
                        lub{" "}
                        <span className="font-semibold text-foreground">
                          Oferty / Powiadomienia
                        </span>
                        .
                      </p>
                      <p>
                        Jeśli wiadomość tam jest — kliknij{" "}
                        <span className="font-semibold text-foreground">„To nie jest spam”</span>,
                        aby aktywacja konta zadziałała poprawnie.
                      </p>
                    </div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction className="w-full bg-gradient-primary text-primary-foreground shadow-glow">
              Rozumiem
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent className="border-border">
          <AlertDialogHeader>
            <AlertDialogTitle>{registrationRecovery ? "Ustaw hasło do swojego konta" : "Zresetuj hasło"}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm">
                <p>{registrationRecovery
                  ? "Jeśli wcześniej pobrałeś produkt jako gość lub masz już konto, nie musisz rejestrować się ponownie. Wyślij link na swój e-mail i ustaw hasło — Twoje pliki zostaną na koncie."
                  : "Podaj adres e-mail konta. Wyślemy na niego link do ustawienia nowego hasła."}</p>
                <Input
                  type="email"
                  aria-label="E-mail do ustawienia hasła"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="twoj@email.pl"
                />
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              Anuluj
            </Button>
            <Button
              disabled={loading}
              onClick={sendReset}
              className="bg-gradient-primary text-primary-foreground shadow-glow"
            >
              Wyślij link
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
