import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/polecaj")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/polecaj-i-zarabiaj", statusCode: 301 });
  },
});
