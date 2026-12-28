import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase-browser";

/** Real listings whose covers decorate the sub-pages; unpublished ones drop out on their own. */
export const SHOWCASE_SLUGS = [
  "baza-motywow-literackich-i-kontekstow-matura-2027-z-polskiego",
  "zimowe-opowiesci-rudiego-dzien-probny-misja-czytanie-7",
  "the-wedding-edit-luksusowy-planer-slubny-premium",
  "opieka-nad-rodzicem-zeszyt-dla-rodziny-i-opiekunow",
  "egzamin-osmoklasisty-z-angielskiego-pakiet-2-e-bookow-slownictwo-w-100-dni-i-gra",
  "planer-urodziny",
];

export const showcaseQuery = queryOptions({
  queryKey: ["showcase-covers"],
  staleTime: 5 * 60_000,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("products")
      .select("slug,preview_url")
      .in("slug", SHOWCASE_SLUGS)
      .eq("status", "published");
    if (error) throw error;
    return SHOWCASE_SLUGS.flatMap((slug) => {
      const url = data.find((product) => product.slug === slug)?.preview_url;
      return url ? [url] : [];
    });
  },
});
