import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { GuideArt } from "@/components/guide-art";
import { PageShell } from "@/components/page-layout";
import { Button } from "@/components/ui/button";
import { SHARE_IMAGE_META } from "@/lib/share-image";
import { GUIDES, getGuide } from "@/lib/guides";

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
        ...SHARE_IMAGE_META,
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
    <PageShell>
      <article>
        <header className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-14">
          <div>
            <Link to="/poradniki" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Poradniki</Link>
            <h1 className="page-title mt-4 text-[2rem] leading-tight lg:text-[2.75rem]">{g.title}</h1>
          </div>
          <GuideArt index={GUIDES.findIndex((guide) => guide.slug === g.slug)} />
        </header>
        <div className="mx-auto mt-10 max-w-[680px] text-[1.0625rem] leading-[1.75] text-foreground/85 lg:mt-16">
          <p className="text-xl leading-relaxed text-foreground">{g.intro}</p>
          {g.sections.map((s) => (
            <section key={s.heading} className="mt-12">
              <h2 className="page-subtitle text-2xl leading-snug">{s.heading}</h2>
              {s.paragraphs.map((p) => <p key={p} className="mt-4">{p}</p>)}
              {s.bullets && (
                <ul className="mt-4 list-disc space-y-2 pl-6 marker:text-tone-violet">
                  {s.bullets.map((b) => <li key={b}>{b}</li>)}
                </ul>
              )}
            </section>
          ))}
        </div>
      </article>
      <section className="mt-16 flex flex-col gap-6 rounded-2xl bg-tint px-6 py-9 lg:mt-24 lg:flex-row lg:items-center lg:justify-between lg:gap-14 lg:px-14 lg:py-12">
        <div className="max-w-xl">
          <h2 className="page-subtitle text-2xl">Wystaw swój plik za darmo</h2>
          <p className="mt-2 leading-relaxed text-foreground/75">Załóż konto i dodaj pierwszy produkt w kilka minut. Płatności BLIK i automatyczna dostawa w cenie.</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <Button asChild size="lg"><Link to="/sell">Zacznij sprzedawać</Link></Button>
          <Button asChild size="lg" variant="outline" className="rounded-full"><Link to="/polecaj-i-zarabiaj">Zarabiaj na poleceniach</Link></Button>
        </div>
      </section>
    </PageShell>
  );
}
