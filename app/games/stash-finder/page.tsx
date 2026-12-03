import Link from "next/link";
import { CalendarDays, Ear, Nut, Shovel, Wind } from "lucide-react";
import GameCards from "@/components/games/gameCards";
import { StashFinderGameShell } from "@/components/games/stash-finder/stash-finder-game-shell";
import {
  buildGamePlayHref,
  formatDailyPuzzleDate,
  normalizeDayKey,
  parsePuzzlePlayMode,
} from "@/lib/games/daily";
import {
  ENERGY_PER_ACORN,
  LISTENS_PER_RUN,
  MAX_ENERGY,
  SCORING,
  SNIFFS_PER_RUN,
} from "@/lib/games/stash-finder";
import { buildGameMetadata, getGameBySlug } from "@/lib/site";
import { GameHowToPlay, GameStructuredData } from "@/components/game-how-to-play";

const game = getGameBySlug("cave-diver");
const featureCards = [
  {
    id: "sniff",
    icon: Wind,
    iconClassName: "text-primary",
    title: `${SNIFFS_PER_RUN} sniffs`,
    description:
      "Smell what's buried in a cell before you dig into it. Hazards guard stashes too, so a good smell isn't a promise.",
  },
  {
    id: "listen",
    icon: Ear,
    iconClassName: "text-accent",
    title: `${LISTENS_PER_RUN} listens`,
    description:
      "Press an ear to the soil to hear a hissing snake, dripping water or a snoring badger, or nothing at all.",
  },
  {
    id: "energy",
    icon: Nut,
    iconClassName: "text-secondary",
    title: "Snack or save",
    description: `Digging costs energy, more in the deeper layers. Eating an acorn restores ${ENERGY_PER_ACORN} energy but takes it out of your stash.`,
  },
];

export const metadata = game ? buildGameMetadata(game) : {};

type StashFinderPageProps = {
  searchParams: Promise<{
    mode?: string | string[];
    day?: string | string[];
  }>;
};

export default async function StashFinderPage({ searchParams }: StashFinderPageProps) {
  if (!game) {
    return null;
  }

  const params = await searchParams;
  const mode = parsePuzzlePlayMode(params.mode);
  const dayKey = mode === "daily" ? normalizeDayKey(params.day) : null;
  const dailyLabel = dayKey ? formatDailyPuzzleDate(dayKey) : null;
  const freeHref = buildGamePlayHref("cave-diver");
  const dailyHref = buildGamePlayHref("cave-diver", { mode: "daily", dayKey });

  return (
    <main className="page-shell py-14 sm:py-20">
      <GameStructuredData game={game} />
      <section className="grid sm:gap-8 xl:items-start">
        <div className="space-y-8">
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <p className="section-kicker">{game.eyebrow}</p>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
                {mode === "daily" ? (
                  <CalendarDays className="size-4" />
                ) : (
                  <Shovel className="size-4" />
                )}
                {mode === "daily" && dailyLabel ? `Daily · ${dailyLabel}` : game.status}
              </div>
            </div>
            <div className="space-y-4">
              <h1 className="display-font text-5xl font-bold leading-[0.96] text-base-content sm:text-6xl">
                {mode === "daily" ? `Daily ${game.name}` : game.name}
              </h1>
              <p className="display-font text-2xl font-semibold leading-tight text-base-content/80">
                {mode === "daily"
                  ? "Everyone digs the same burrow today. You get one scored run."
                  : "Dig for buried acorns. Sniff, listen, and don't wake the badger."}
              </p>
              <p className="max-w-3xl text-lg leading-8 text-base-content/80">
                {game.longDescription}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={freeHref}
                  className={`btn ${mode === "classic" ? "btn-primary" : "btn-secondary"}`}
                >
                  Free dig
                </Link>
                <Link
                  href={dailyHref}
                  className={`btn ${mode === "daily" ? "btn-primary" : "btn-secondary"}`}
                >
                  Daily burrow
                </Link>
              </div>
            </div>
          </div>

          <GameCards items={featureCards} />
        </div>

        <StashFinderGameShell mode={mode} dayKey={dayKey} />
      </section>

      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <GameHowToPlay game={game} />

        <div className="card-surface rounded-2xl p-6">
          <h2 className="display-font text-xl font-semibold">Scoring</h2>
          <table className="mt-3 w-full text-sm">
            <caption className="sr-only">Stash Finder scoring</caption>
            <tbody className="divide-y divide-base-content/8">
              {[
                { label: "Each acorn in your stash", value: `+${SCORING.acorn}` },
                { label: "Each golden acorn", value: `+${SCORING.golden}` },
                {
                  label: "Reaching depth N",
                  value: `+${SCORING.chamberPerLevel} × N`,
                },
                { label: "Eating an acorn", value: `−${SCORING.acorn}` },
              ].map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="py-2 text-left font-normal text-base-content/75">
                    {row.label}
                  </th>
                  <td className="py-2 text-right font-mono tabular-nums">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm leading-6 text-base-content/60">
            You start with {MAX_ENERGY} energy. A dig costs 1 in topsoil and clay,
            2 in roots and gravel, and 3 in bedrock. Hit a hazard and the run ends
            with what you&apos;ve stashed. Keyboard: 1, 2, 3 or the arrow keys dig
            down-left, down and down-right. S sniffs, L listens, E eats an acorn.
          </p>
        </div>
      </section>
    </main>
  );
}
