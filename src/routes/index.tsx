import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LDKS SMANDA — Web Master Panitia" },
      {
        name: "description",
        content: "Masuk ke web master LDKS SMANDA untuk penilaian, leaderboard, dan Gold Coin.",
      },
      { property: "og:title", content: "LDKS SMANDA — Web Master Panitia" },
      {
        property: "og:description",
        content: "Masuk ke web master LDKS SMANDA untuk penilaian, leaderboard, dan Gold Coin.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
