import { BrainCircuit, Compass, Smartphone, Trophy } from "lucide-react";
import GameCards from "@/components/games/gameCards";
import { CaveDiverGameShell } from "@/components/games/caveDiver/cave-diver-game-shell";
import { buildGameMetadata, getGameBySlug } from "@/lib/site";
import { GameHowToPlay, GameStructuredData } from "@/components/game-how-to-play";

const game = getGameBySlug("cave-diver");
const featureCards = [
  {
    id: "blind-route-picks",
    icon: BrainCircuit,
    iconClassName: "text-primary",
    title: "Blind route picks",
    description:
      "Tunnel widths stay hidden and silhouettes do not telegraph safety, so every branch is a commit instead of a geometry read.",
  },
  {
    id: "tap-the-cave",
    icon: Smartphone,
    iconClassName: "text-accent",
    title: "Tap the cave",
    description:
      "Choose branches directly from the cave image with large glowing hotspots that still feel good on a phone screen.",
  },
  {
    id: "depth-pressure",
    icon: Trophy,
    iconClassName: "text-secondary",
    title: "Depth pressure",
    description:
      "The deeper you get, the more exits appear and the more hidden hazards can kill the run before the next chamber opens.",
  },
];

export const metadata = game ? buildGameMetadata(game) : {};

export default function CaveDiverPage() {
  if (!game) {
    return null;
  }

  return (
    <main className="page-shell py-14 sm:py-20">
      <GameStructuredData game={game} />
      <section className="grid sm:gap-8 xl:items-start">
        <div className="space-y-8">
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <p className="section-kicker">{game.eyebrow}</p>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
                <Compass className="size-4" />
                {game.status}
              </div>
            </div>
            <div className="space-y-4">
              <h1 className="display-font text-5xl font-bold leading-[0.96] text-base-content sm:text-6xl">
                {game.name}
              </h1>
              <p className="display-font text-2xl font-semibold leading-tight text-base-content/80">
                Tap a glowing branch and hope the cave lets you through.
              </p>
              <p className="max-w-3xl text-lg leading-8 text-base-content/80">
                {game.longDescription}
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-base-content/20 bg-base-100/70 px-4 py-2 text-sm text-base-content/72">
                <BrainCircuit className="size-4 text-secondary" />
                Claustrophobic neon prototype: no width tells, no silhouette reads, just blind route picks and bad water.
              </div>
            </div>
          </div>

          <GameCards items={featureCards} />

          <section className="hidden sm:block card-surface rounded-2xl p-6 sm:p-7">
            <p className="section-kicker before:w-5">How it scores</p>
            <div className="mt-4 space-y-3 text-sm leading-7 text-base-content/78">
              <p>{game.scoreHook}</p>
              <p>
                The dive starts with two blind exits and grows toward six. Each
                chamber you survive pays more than the last, while squeezes,
                silt blooms, rockfall, and violent current can end the run the
                moment you tap the wrong branch.
              </p>
            </div>
          </section>
        </div>

        <CaveDiverGameShell />
      </section>
      <div className="mt-10">
        <GameHowToPlay game={game} />
      </div>
    </main>
  );
}