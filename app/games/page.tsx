import { GameCard } from "@/components/game-card";
import { JsonLd } from "@/components/json-ld";
import {
  breadcrumbJsonLd,
  gamesItemListJsonLd,
  jsonLdGraph,
} from "@/lib/structured-data";
import { buildMetadata, listedGameCatalog } from "@/lib/site";

const gameNames = listedGameCatalog.map((game) => game.name);

export const metadata = buildMetadata({
  title: "Free Online Games – No Sign-Up",
  description: `Play free browser games: ${gameNames.slice(0, -1).join(", ")} and ${gameNames.at(-1)}. No download or account needed. Sign in only to save scores.`,
  path: "/games",
  keywords: [
    "free online games",
    "browser games",
    "no sign-up games",
    ...listedGameCatalog.flatMap((game) => game.keywords.slice(0, 2)),
  ],
});

export default function GamesPage() {
  return (
    <main className="page-shell py-14 sm:py-20">
      <JsonLd
        data={jsonLdGraph(
          gamesItemListJsonLd(listedGameCatalog),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Games", path: "/games" },
          ]),
        )}
      />
      <section className="space-y-6">
        <p className="section-kicker">Games</p>
        <div className="space-y-4">
          <h1 className="display-font text-4xl font-bold text-base-content sm:text-5xl">
            Free online games, no sign-up needed
          </h1>
          <p className="max-w-3xl text-lg leading-8 text-base-content/70">
            Every game runs in your browser on desktop or mobile. Play as a
            guest, or create a free account to save your scores and compete on
            the leaderboards.
          </p>
        </div>
      </section>

      <section className="mt-12 grid gap-6 lg:grid-cols-3">
        {listedGameCatalog.map((game) => (
          <GameCard key={game.slug} game={game} />
        ))}
      </section>
    </main>
  );
}
