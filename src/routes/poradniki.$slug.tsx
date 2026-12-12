import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { getGuide } from "@/lib/guides";

export const Route = createFileRoute("/poradniki/$slug")({
  staticData: { sitemap: false },
  loader: ({ params }) => {
    const guide = getGuide(params.slug);
    if (!guide) throw notFound();
    return guide;
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [{ title: "Poradnik — vlnd" }, { name: "robots", content: "noindex" }] };
    const url = `https://vlnd.lovable.app/poradniki/${params.slug}`;
    return {
      meta: [
        { title: `${loaderData.title} — vlnd` },
        { name: "description", content: loaderData.description },
        { property: "og:title", content: loaderData.title },
        { property: "og:description", content: loaderData.description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: loaderData.title,
            description: loaderData.description,
            datePublished: loaderData.published,
            inLanguage: "pl-PL",
            mainEntityOfPage: url,
            publisher: { "@type": "Organization", name: "vlnd" },
          }),
        },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="container mx-auto px-4 py-20 text-center">
      <p>Nie znaleziono poradnika.</p>
      <Link to="/poradniki" className="text-primary underline">Wszystkie poradniki</Link>
    </div>
  ),
  errorComponent: () => <div className="container mx-auto px-4 py-20 text-center">Nie udało się wczytać poradnika.</div>,
  component: Page,
});

function Page() {
  const g = Route.useLoaderData();
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 container mx-auto px-4 py-14 max-w-3xl">
        <Link to="/poradniki" className="text-sm text-muted-foreground hover:text-foreground">← Poradniki</Link>
        <article className="mt-6">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight leading-tight">{g.title}</h1>
          <p className="mt-5 text-lg text-foreground/80 leading-relaxed">{g.intro}</p>
          {g.sections.map((s) => (
            <section key={s.heading} className="mt-10">
              <h2 className="text-2xl font-semibold">{s.heading}</h2>
              {s.paragraphs.map((p) => (
                <p key={p} className="mt-4 leading-relaxed text-foreground/85">{p}</p>
              ))}
              {s.bullets && (
                <ul className="mt-4 list-disc pl-6 space-y-2 text-foreground/85">
                  {s.bullets.map((b) => <li key={b}>{b}</li>)}
                </ul>
              )}
            </section>
          ))}
        </article>
        <div className="mt-14 rounded-xl border border-border p-6 md:p-8 bg-muted/30">
          <h2 className="text-xl font-semibold">Wystaw swój plik za darmo</h2>
          <p className="mt-2 text-muted-foreground">Załóż konto i dodaj pierwszy produkt w kilka minut. Płatności BLIK i automatyczna dostawa w cenie.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild><Link to="/sell">Zacznij sprzedawać</Link></Button>
            <Button asChild variant="outline"><Link to="/polecaj-i-zarabiaj">Zarabiaj na poleceniach</Link></Button>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
