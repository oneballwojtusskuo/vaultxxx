import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeading, PageShell } from "@/components/page-layout";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { z } from "zod";

const ABUSE_EMAIL = "vlndmarketplace@gmail.com";

const schema = z.object({
  name: z.string().trim().min(2, "Podaj imię i nazwisko").max(100),
  email: z.string().trim().email("Nieprawidłowy e-mail").max(255),
  productUrl: z.string().trim().min(1, "Podaj link do ogłoszenia lub produktu").max(500),
  rightsHolder: z.string().trim().min(2, "Podaj podmiot uprawniony").max(200),
  description: z.string().trim().min(20, "Opisz szczegóły naruszenia (min. 20 znaków)").max(4000),
  goodFaith: z.literal(true, {
    errorMap: () => ({ message: "Potwierdź oświadczenie" }),
  }),
});

export const Route = createFileRoute("/report-infringement")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Zgłoś naruszenie praw autorskich — vlnd" },
      {
        name: "description",
        content: "Formularz zgłaszania naruszeń praw autorskich w serwisie vlnd.",
      },
      { property: "og:title", content: "Zgłoś naruszenie praw autorskich — vlnd" },
      {
        property: "og:description",
        content: "Formularz zgłaszania naruszeń praw autorskich w serwisie vlnd.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...SHARE_IMAGE_META,
    ],
  }),
  component: ReportInfringementPage,
});

function ReportInfringementPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    productUrl: "",
    rightsHolder: "",
    description: "",
    goodFaith: false,
  });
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
      fd.append("_subject", `[vlnd naruszenie praw autorskich] ${parsed.data.productUrl}`);
      fd.append("_replyto", parsed.data.email);
      fd.append("_template", "table");
      fd.append("_captcha", "false");
      fd.append("productUrl", parsed.data.productUrl);
      fd.append("rightsHolder", parsed.data.rightsHolder);
      fd.append("description", parsed.data.description);
      fd.append("goodFaith", "Tak — zgłoszenie jest złożone w dobrej wierze");

      const res = await fetch(`https://formsubmit.co/ajax/${ABUSE_EMAIL}`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: fd,
      });
      if (!res.ok) throw new Error("Nie udało się wysłać zgłoszenia");
      toast.success("Zgłoszenie wysłane. Sprawdzimy je i odpowiemy na podany adres e-mail.");
      setForm({
        name: "",
        email: "",
        productUrl: "",
        rightsHolder: "",
        description: "",
        goodFaith: false,
      });
    } catch (err: any) {
      toast.error(err?.message ?? "Nie udało się wysłać. Napisz bezpośrednio na " + ABUSE_EMAIL);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell>
      <PageHeading
        title="Zgłoś naruszenie praw autorskich"
        description="Jeśli znalazłeś ogłoszenie lub produkt, który narusza Twoje prawa autorskie, wypełnij poniższy formularz. Każde zgłoszenie weryfikujemy indywidualnie."
      />
      <div className="mt-10 grid gap-8 border-t border-border pt-10 lg:mt-14 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14 lg:pt-14">
        <div className="border-l-2 border-tone-amber pl-5 lg:self-start">
          <h2 className="font-semibold">Ważne informacje</h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground/75">
            Złożenie fałszywego zgłoszenia może wiązać się z odpowiedzialnością cywilną lub karną.
            Podaj dokładne dane i upewnij się, że jesteś uprawnionym podmiotem.
          </p>
        </div>
            <form onSubmit={submit} className="page-form space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Imię i nazwisko / podmiot uprawniony</Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Twój e-mail kontaktowy</Label>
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
                <Label htmlFor="productUrl">Link do ogłoszenia / produktu</Label>
                <Input
                  id="productUrl"
                  type="url"
                  value={form.productUrl}
                  onChange={(e) => setForm({ ...form, productUrl: e.target.value })}
                  maxLength={500}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rightsHolder">Tytuł / utwór, do którego przysługują prawa</Label>
                <Input
                  id="rightsHolder"
                  value={form.rightsHolder}
                  onChange={(e) => setForm({ ...form, rightsHolder: e.target.value })}
                  maxLength={200}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Opis naruszenia i podstawa prawna</Label>
                <Textarea
                  id="description"
                  rows={6}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  maxLength={4000}
                  required
                />
              </div>
              <div className="flex items-start gap-3">
                <Checkbox
                  id="goodFaith"
                  checked={form.goodFaith}
                  onCheckedChange={(checked) => setForm({ ...form, goodFaith: checked === true })}
                />
                <Label
                  htmlFor="goodFaith"
                  className="font-normal text-sm leading-relaxed cursor-pointer"
                >
                  Oświadczam, że posiadam dobre przekonanie co do tego, że materiał wskazany powyżej
                  jest wykorzystywany bez zgody właściciela praw autorskich lub jego
                  przedstawiciela, oraz że informacje zawarte w zgłoszeniu są dokładne i rzetelne.
                </Label>
              </div>
              <div className="flex items-center justify-between gap-4 flex-wrap pt-2">
                <a
                  href={`mailto:${ABUSE_EMAIL}`}
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  albo napisz bezpośrednio: {ABUSE_EMAIL}
                </a>
                <Button
                  type="submit"
                  disabled={loading}
                  size="lg"
                >
                  {loading ? "Wysyłanie…" : "Wyślij zgłoszenie"}
                </Button>
              </div>
            </form>
      </div>
    </PageShell>
  );
}
