import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { supabase } from "@/lib/supabase-browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { passwordErrorMessage } from "@/lib/auth-errors";

export const Route = createFileRoute("/reset-hasla")({
  staticData: { sitemap: false },
  component: ResetPasswordPage,
  head: () => ({
    meta: [
      { title: "Ustaw nowe hasło — vlnd" },
      {
        name: "description",
        content: "Ustaw nowe hasło do swojego konta na vlnd — marketplace materiałów cyfrowych.",
      },
      { property: "og:title", content: "Ustaw nowe hasło — vlnd" },
      { property: "og:description", content: "Bezpieczna zmiana hasła do konta vlnd." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...SHARE_IMAGE_META,
    ],
  }),
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return toast.error("Hasło musi mieć min. 8 znaków.");
    if (password !== password2) return toast.error("Hasła nie są takie same.");
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) return toast.error(passwordErrorMessage(error));
    toast.success("Hasło zostało zmienione.");
    navigate({ to: "/browse" });
  };

  return (
    <AuthShell>
        <h1 className="page-title text-[2rem] leading-tight">Ustaw nowe hasło</h1>

        {!ready ? (
          <p className="mt-4 leading-relaxed text-foreground/75">
            Otwórz tę stronę z linku wysłanego na Twój adres e-mail. Jeśli link wygasł, poproś o
            nowy na stronie logowania.
          </p>
        ) : (
          <form onSubmit={save} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label>Nowe hasło</Label>
              <Input
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Powtórz nowe hasło</Label>
              <Input
                type="password"
                minLength={8}
                required
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
              />
              {password2.length > 0 && password2 !== password && (
                <p className="text-xs text-destructive">Hasła nie są takie same.</p>
              )}
            </div>
            <Button
              disabled={saving}
              type="submit"
              size="lg"
              className="h-12 w-full text-base"
            >
              Zapisz nowe hasło
            </Button>
          </form>
        )}
    </AuthShell>
  );
}
