import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck, Repeat2, Megaphone, Tag, Award, FileText } from "lucide-react";
import { PageHeading, PageShell, Topic } from "@/components/page-layout";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { z } from "zod";

const SUPPORT_EMAIL = "vlndmarketplace@gmail.com";

const schema = z.object({
  name: z.string().trim().min(2, "Podaj imię").max(100),
  email: z.string().trim().email("Nieprawidłowy e-mail").max(255),
  subject: z.string().trim().min(3, "Podaj temat").max(200),
  message: z.string().trim().min(10, "Opisz problem (min. 10 znaków)").max(4000),
});

export const Route = createFileRoute("/help")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Centrum pomocy — vlnd" },
      {
        name: "description",
        content:
          "Skontaktuj się z zespołem vlnd. Odpowiedzi na pytania o zakupy, sprzedaż, wymiany, afiliację i bezpieczeństwo.",
      },
      { property: "og:title", content: "Centrum pomocy — vlnd" },
      {
        property: "og:description",
        content: "Skontaktuj się z zespołem vlnd. FAQ i formularz kontaktowy.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...SHARE_IMAGE_META,
    ],
  }),
  component: HelpPage,
});

function HelpPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Sprawdź formularz");
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("name", parsed.data.name);
      fd.append("email", parsed.data.email);
      fd.append("_subject", `[vlnd pomoc] ${parsed.data.subject}`);
      fd.append("_replyto", parsed.data.email);
      fd.append("_template", "table");
      fd.append("_captcha", "false");
      fd.append("message", parsed.data.message);

      const res = await fetch(`https://formsubmit.co/ajax/${SUPPORT_EMAIL}`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: fd,
      });
      if (!res.ok) throw new Error("Nie udało się wysłać wiadomości");
      toast.success("Wiadomość wysłana! Odezwiemy się na podany adres e-mail.");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err: any) {
      toast.error(err?.message ?? "Nie udało się wysłać. Napisz bezpośrednio na " + SUPPORT_EMAIL);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell>
      <PageHeading
        title="Centrum pomocy"
        description="Masz pytanie, zgłoszenie lub potrzebujesz pomocy? Napisz do nas — odpowiadamy najszybciej jak to możliwe."
      />
      <section aria-label="Najczęstsze tematy" className="mt-8 grid lg:mt-12 lg:grid-cols-2">
        <div className="py-8 lg:pr-14">
          <Topic icon={FileText} tone="blue" title="Pliki cyfrowe i podatki">
            Na vlnd kupujesz dostęp do plików, np. PDF-ów, e-booków i notatek, a nie rzeczy
            materialnych. Progi DAC7 dla sprzedaży towarów nie dotyczą dostarczania tych plików.
            Twórca nadal rozlicza swoje podatki, a weryfikacja konta do wypłat odbywa się w Stripe.
          </Topic>
        </div>
        <div className="border-t border-border py-8 lg:border-l lg:border-t-0 lg:pl-14">
          <Topic icon={ShieldCheck} tone="teal" title="Bezpieczeństwo (Escrow)">
            Środki kupującego trafiają do depozytu. Kupujący ma 24 godziny na potwierdzenie
            odbioru lub zgłoszenie problemu; po tym czasie środki są automatycznie zwalniane.
          </Topic>
        </div>
        <div className="border-t border-border py-8 lg:pr-14">
          <Topic icon={Repeat2} tone="amber" title="Wymiany">
            Możesz zaproponować wymianę pliku za plik. Dostęp odblokowuje się po obustronnym
            potwierdzeniu.
          </Topic>
        </div>
        <div className="border-t border-border py-8 lg:border-l lg:pl-14">
          <Topic icon={Megaphone} tone="coral" title="Afiliacja">
            Udostępniaj linki polecające produktów — dostajesz % prowizji od każdej sprzedaży z
            Twojego linku.
          </Topic>
        </div>
        <div className="border-t border-border py-8 lg:pr-14">
          <Topic icon={Tag} tone="violet" title="Prowizja platformy">
            Twórca otrzymuje 100% swojej ceny. Kupujący dopłaca opłatę serwisową: 10% dla
            platformy plus koszt płatności (BLIK 1,6% + 1 zł, karta i Przelewy24 1,9% + 1 zł).
          </Topic>
        </div>
        <div className="border-t border-border py-8 lg:border-l lg:pl-14">
          <Topic icon={Award} tone="blue" title="Pierwszych 30 twórców">
            Wystaw produkt i poczekaj na akceptację. Pierwszych 30 twórców otrzyma trwały numer,
            wyróżnienie na stronie głównej i jedną bezpłatną promocję na profilu vlnd.
          </Topic>
        </div>
      </section>
      <section className="mt-10 rounded-2xl bg-tint px-5 py-9 lg:mt-16 lg:px-14 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14">
          <div>
            <h2 className="page-subtitle text-2xl lg:text-3xl">Formularz kontaktowy</h2>
            <p className="mt-3 break-words text-sm leading-relaxed text-muted-foreground">
              Wiadomości trafiają na <span className="text-foreground">{SUPPORT_EMAIL}</span>.
            </p>
          </div>
            <form onSubmit={submit} className="page-form space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Imię</Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Twój e-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    maxLength={255}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Temat</Label>
                <Input
                  id="subject"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  maxLength={200}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">Wiadomość</Label>
                <Textarea
                  id="message"
                  rows={7}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  maxLength={4000}
                  required
                />
              </div>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  albo napisz bezpośrednio: {SUPPORT_EMAIL}
                </a>
                <Button
                  type="submit"
                  disabled={loading}
                  size="lg"
                >
                  {loading ? "Wysyłanie…" : "Wyślij wiadomość"}
                </Button>
              </div>
            </form>
        </div>
      </section>
    </PageShell>
  );
}
