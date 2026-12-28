/** Stable anchor for a Polish heading, e.g. "§ 1. Postanowienia ogólne" -> "1-postanowienia-ogolne". */
export function slugifyHeading(title: string): string {
  return title
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
