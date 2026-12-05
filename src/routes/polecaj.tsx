import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/polecaj")({
  beforeLoad: () => {
    throw redirect({ to: "/polecaj-i-zarabiaj", statusCode: 301 });
  },
});
