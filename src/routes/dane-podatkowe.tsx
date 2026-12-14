import { createFileRoute, redirect } from "@tanstack/react-router";

// Legacy tax-data page removed: VLND sells digital files only, so no DAC7 data is collected.
export const Route = createFileRoute("/dane-podatkowe")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/dashboard", statusCode: 301 });
  },
});
