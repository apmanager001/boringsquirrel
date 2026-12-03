import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Trophy } from "lucide-react";
import { gamePath, type GameEntry } from "@/lib/site";

type GameCardProps = {
  game: GameEntry;
};

export function GameTable({ game }: GameCardProps) {
  return (
    <article className="h-full">
      <Link
        href={gamePath(game)}
        className="card-surface card-interactive group grid h-full grid-cols-[6rem_minmax(0,1fr)] gap-4 rounded-2xl p-3 sm:grid-cols-[7.5rem_minmax(0,1fr)]"
      >
        <div className="relative aspect-square overflow-hidden rounded-xl bg-base-200">
          <Image
            src={game.heroImage}
            alt={game.name}
            fill
            sizes="(max-width: 640px) 96px, 120px"
            className="object-cover transition duration-500 group-hover:scale-105"
            loading="eager"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-2 py-1 pr-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-base-content/50">
                {game.eyebrow}
              </p>
              <h3 className="display-font truncate text-lg font-semibold text-base-content">
                {game.name}
              </h3>
            </div>
            <ArrowUpRight className="mt-1 size-4 shrink-0 text-base-content/35 transition group-hover:text-primary" />
          </div>

          <p className="line-clamp-2 text-sm leading-6 text-base-content/65">
            {game.description}
          </p>

          <p className="mt-auto flex items-center gap-1.5 text-xs font-medium text-base-content/55">
            <Trophy className="size-3.5 shrink-0 text-primary" />
            <span className="truncate">{game.scoreHook}</span>
          </p>
        </div>
      </Link>
    </article>
  );
}
