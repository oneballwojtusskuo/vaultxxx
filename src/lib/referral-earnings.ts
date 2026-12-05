// Browser-safe: what a referrer earns per sale, shown as a PLN amount next to the percentage.
export function referralEarning(price: number, pct: number): number {
  if (!(price > 0) || !(pct > 0)) return 0;
  return Math.round(price * pct) / 100;
}

export function formatPln(value: number): string {
  return `${value.toFixed(2).replace(".", ",")} zł`;
}
