import { JsonLd } from "@/components/json-ld";
import {
  breadcrumbJsonLd,
  gameJsonLd,
  jsonLdGraph,
} from "@/lib/structured-data";
import { gamePath, type GameEntry } from "@/lib/site";

/** Structured data for a game page: the game itself plus its breadcrumb trail. */
export function GameStructuredData({ game }: { game: GameEntry }) {
  return (
    <JsonLd
      data={jsonLdGraph(
        gameJsonLd(game),
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Games", path: "/games" },
          { name: game.name, path: gamePath(game) },
        ]),
      )}
    />
  );
}

/** Server-rendered rules, so search engines see real content even though the board loads client-side. */
export function GameHowToPlay({ game }: { game: GameEntry }) {
  return (
    <section
      aria-labelledby={`${game.slug}-how-to-play`}
      className="card-surface rounded-2xl p-6"
    >
      <h2
        id={`${game.slug}-how-to-play`}
        className="display-font text-xl font-semibold"
      >
        How to play {game.name}
      </h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-base-content/75">
        {game.howToPlay.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}
