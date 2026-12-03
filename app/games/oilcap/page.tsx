import { OilcapGameShell } from "@/components/games/oilcap/oilcap-game-shell";
import { SCORING } from "@/lib/games/oilcap";
import { buildGameMetadata, getGameBySlug } from "@/lib/site";
import { GameHowToPlay, GameStructuredData } from "@/components/game-how-to-play";

const game = getGameBySlug("oilcap");

export const metadata = game ? buildGameMetadata(game) : {};

const scoringRows = [
  { label: "Sealing the cap", value: `+${SCORING.seal}` },
  { label: "Each move left over", value: `+${SCORING.perMoveLeft}` },
  { label: "Each pipe the oil flows through", value: `+${SCORING.perRoutePipe}` },
  { label: "Each leak (open end on the route)", value: `${SCORING.perLeak}` },
  { label: "Each pipe not connected to the oil", value: `${SCORING.perWastedPipe}` },
];

export default function OilcapPage() {
  if (!game) {
    return null;
  }

  return (
    <main className="page-shell space-y-10 py-6 sm:py-12">
      <GameStructuredData game={game} />
      <header className="max-w-3xl space-y-3">
        <p className="section-kicker">{game.eyebrow}</p>
        <h1 className="display-font text-4xl font-bold text-base-content sm:text-5xl">
          Oilcap
        </h1>
        <p className="text-lg leading-8 text-base-content/70">
          {game.longDescription}
        </p>
      </header>

      <OilcapGameShell />

      <section className="grid gap-6 md:grid-cols-2">
        <GameHowToPlay game={game} />

        <div className="card-surface rounded-2xl p-6">
          <h2 className="display-font text-xl font-semibold">Scoring</h2>
          <table className="mt-3 w-full text-sm">
            <caption className="sr-only">Oilcap scoring</caption>
            <tbody className="divide-y divide-base-content/8">
              {scoringRows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="py-2 text-left font-normal text-base-content/75">
                    {row.label}
                  </th>
                  <td className="py-2 text-right font-mono tabular-nums">
                    {row.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm leading-6 text-base-content/60">
            Keyboard: arrow keys move around the board, Enter places a pipe,
            1–3 pick from the queue, U undoes and V opens the valve.
          </p>
        </div>
      </section>
    </main>
  );
}
