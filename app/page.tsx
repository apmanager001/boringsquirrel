import Link from "next/link";
import { ArrowRight, CalendarDays, Trophy } from "lucide-react";
import { GameTable } from "@/components/game-table";
import { PostCard } from "@/components/post-card";
import {
  buildGamePlayHref,
  createDailyScoreKey,
  formatDailyPuzzleDate,
  getCurrentDailyPuzzleDayKey,
} from "@/lib/games/daily";
import { getPopularPosts, getRecentPosts } from "@/lib/blog";
import {
  getGameLeaderboard,
  type SupportedScoreGameSlug,
} from "@/lib/game-scores";
import {
  buildMetadata,
  getGameBySlug,
  isListedGame,
  listedGameCatalog,
  siteConfig,
} from "@/lib/site";
import { JsonLd } from "@/components/json-ld";
import {
  gamesItemListJsonLd,
  jsonLdGraph,
  organizationJsonLd,
  websiteJsonLd,
} from "@/lib/structured-data";
import type { ReactNode } from "react";

const homepageLeaderboardGameSlugs: SupportedScoreGameSlug[] = [
  "sudoku",
  "cave-diver",
  "wordle",
  "waffle",
  "word-search",
  "oilcap",
  "acornsweeper",
];
const dailyPuzzleGameSlugs = ["wordle", "waffle", "word-search", "cave-diver"] as const;

type HomeLeaderboardSection = {
  game: NonNullable<ReturnType<typeof getGameBySlug>>;
  scoreboard: Awaited<ReturnType<typeof getGameLeaderboard>>;
};

type HomeDailySection = HomeLeaderboardSection & {
  href: string;
};

export const metadata = buildMetadata({
  title: "Boring Squirrel – Free Browser Games & Daily Puzzles",
  absoluteTitle: true,
  description: siteConfig.description,
  path: "/",
  image: false,
  keywords: siteConfig.defaultKeywords,
});

export const dynamic = "force-dynamic";

export default async function Home() {
  const todayDayKey = getCurrentDailyPuzzleDayKey();
  const todayDailyScoreKey = createDailyScoreKey(todayDayKey);
  const [topLikedPosts, latestPosts, leaderboardSections, dailySections] =
    await Promise.all([
      getPopularPosts(2),
      getRecentPosts(3),
      Promise.all(
        homepageLeaderboardGameSlugs.map(async (slug) => {
          const game = getGameBySlug(slug);

          if (!game || !isListedGame(game)) {
            return null;
          }

          return {
            game,
            scoreboard: await getGameLeaderboard(slug, 3),
          };
        }),
      ),
      Promise.all(
        dailyPuzzleGameSlugs.map(async (slug) => {
          const game = getGameBySlug(slug);

          if (!game || !isListedGame(game)) {
            return null;
          }

          return {
            game,
            href: buildGamePlayHref(slug, {
              mode: "daily",
              dayKey: todayDayKey,
            }),
            scoreboard: await getGameLeaderboard(
              slug,
              3,
              undefined,
              todayDailyScoreKey,
            ),
          };
        }),
      ),
    ]);

  const homeLeaderboardSections = leaderboardSections.filter(
    (section): section is HomeLeaderboardSection => Boolean(section),
  );
  const homeDailySections = dailySections.filter(
    (section): section is HomeDailySection => Boolean(section),
  );

  return (
    <main className="pb-16 sm:pb-24">
      <JsonLd
        data={jsonLdGraph(
          organizationJsonLd(),
          websiteJsonLd(),
          gamesItemListJsonLd(listedGameCatalog),
        )}
      />
      <section className="page-shell grid gap-10 pt-12 pb-16 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-center lg:gap-16">
        <div className="space-y-7">
          <p className="inline-flex items-center gap-2 rounded-full border border-base-content/10 bg-surface px-3 py-1 text-xs font-medium text-base-content/70">
            <span className="size-1.5 rounded-full bg-success" aria-hidden />
            Free to play · No account needed
          </p>
          <div className="space-y-5">
            <h1 className="display-font max-w-3xl text-4xl font-bold leading-[1.05] text-base-content sm:text-5xl lg:text-6xl">
              Small games, daily puzzles and{" "}
              <span className="text-primary">real leaderboards.</span>
            </h1>
            <p className="max-w-xl text-lg leading-8 text-base-content/65">
              Play quick browser games built right here, take on the same daily
              puzzle as everyone else, and read about game design, media and
              whatever else the squirrel drags in.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/games" className="btn btn-primary">
              Browse games
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/blog"
              className="btn btn-ghost border border-base-content/12 bg-surface"
            >
              Read the blog
            </Link>
          </div>
        </div>

        <aside className="card-surface rounded-2xl p-2">
          <div className="flex items-center justify-between gap-3 px-3 pt-2 pb-3">
            <h2 className="text-sm font-semibold">Today&apos;s puzzles</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-base-content/55">
              <CalendarDays className="size-3.5" />
              {formatDailyPuzzleDate(todayDayKey)}
            </span>
          </div>
          <ul className="grid gap-1">
            {homeDailySections.map(({ game, href, scoreboard }) => {
              const leader = scoreboard.available
                ? scoreboard.leaderboard[0]
                : undefined;

              return (
                <li key={`${game.slug}-hero`}>
                  <Link
                    href={href}
                    className="group flex items-center justify-between gap-4 rounded-xl px-3 py-3 hover:bg-base-200"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-base-content">
                        {game.name}
                      </p>
                      <p className="truncate text-sm text-base-content/55">
                        {leader
                          ? `${leader.username} leads with ${leader.score}`
                          : "No clears yet. Be the first."}
                      </p>
                    </div>
                    <span className="btn btn-sm btn-primary pointer-events-none">
                      Play
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="px-3 pt-2 pb-2 text-xs text-base-content/50">
            Everyone gets the same board. Resets daily at 00:00 UTC.
          </p>
        </aside>
      </section>

      <HomeSection
        kicker="Games"
        title="Pick something to play"
        action={{ href: "/games", label: "All games" }}
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {listedGameCatalog.map((game) => (
            <GameTable key={game.slug} game={game} />
          ))}
        </div>
      </HomeSection>

      <HomeSection
        kicker="Daily leaderboard"
        title="Today's top solvers"
        description="Verified scores on today's shared boards."
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {homeDailySections.map(({ game, href, scoreboard }) => (
            <ScoreboardCard
              key={`${game.slug}-daily`}
              title={`${game.name} daily`}
              scoreboard={scoreboard}
              emptyText="No verified daily clears yet."
              footer={
                <Link href={href} className="btn btn-sm btn-ghost w-full border border-base-content/10">
                  Play today&apos;s {game.name}
                  <ArrowRight className="size-3.5" />
                </Link>
              }
              gameSlug={game.slug}
            />
          ))}
        </div>
      </HomeSection>

      <HomeSection
        kicker="All-time leaderboard"
        title="Top 3 in every game"
        description="Every score here belongs to a verified player. Can you climb higher?"
        action={{ href: "/leaderboard", label: "Full leaderboard" }}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {homeLeaderboardSections.map(({ game, scoreboard }) => (
            <ScoreboardCard
              key={game.slug}
              title={game.name}
              scoreboard={scoreboard}
              emptyText="No verified scores yet."
              gameSlug={game.slug}
            />
          ))}
        </div>
      </HomeSection>

      {topLikedPosts.length > 0 ? (
        <HomeSection
          kicker="Popular"
          title="Most liked posts"
          action={{ href: "/blog/popular", label: "All posts" }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            {topLikedPosts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        </HomeSection>
      ) : null}

      {latestPosts.length > 0 ? (
        <HomeSection
          kicker="Latest"
          title="Recent posts"
          action={{ href: "/blog/recent", label: "See all" }}
        >
          <div className="grid gap-4 md:grid-cols-3">
            {latestPosts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        </HomeSection>
      ) : null}

      <section className="page-shell mt-20">
        <div className="card-surface flex flex-col items-start justify-between gap-6 rounded-2xl p-8 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <h2 className="display-font text-2xl font-semibold">
              Got an idea, a bug or a high score dispute?
            </h2>
            <p className="text-base-content/65">
              Send a message about the games, the blog or anything else.
            </p>
          </div>
          <Link href="/contact" className="btn btn-primary shrink-0">
            Get in touch
          </Link>
        </div>
      </section>
    </main>
  );
}

function HomeSection({
  kicker,
  title,
  description,
  action,
  children,
}: {
  kicker: string;
  title: string;
  description?: string;
  action?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section className="page-shell mt-20 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="section-kicker">{kicker}</p>
          <h2 className="display-font text-2xl font-semibold text-base-content sm:text-3xl">
            {title}
          </h2>
          {description ? (
            <p className="max-w-2xl text-base-content/65">{description}</p>
          ) : null}
        </div>
        {action ? (
          <Link
            href={action.href}
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-base-content/70 hover:text-primary"
          >
            {action.label}
            <ArrowRight className="size-4" />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function ScoreboardCard({
  title,
  scoreboard,
  emptyText,
  footer,
  gameSlug,
}: {
  title: string;
  scoreboard: HomeLeaderboardSection["scoreboard"];
  emptyText: string;
  footer?: ReactNode;
  gameSlug: string;
}) {
  return (
    <article className="card-surface flex flex-col rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-base-content">{title}</h3>
        <Trophy className="size-4 text-primary" />
      </div>

      {!scoreboard.available || scoreboard.leaderboard.length === 0 ? (
        <p className="mt-4 rounded-xl bg-base-200 px-4 py-3 text-sm text-base-content/60">
          {scoreboard.available ? emptyText : "Scores are unavailable right now."}
        </p>
      ) : (
        <ol className="mt-3 divide-y divide-base-content/8">
          {scoreboard.leaderboard.map((entry) => (
            <li
              key={`${gameSlug}-${entry.userId}`}
              className="flex items-center gap-3 py-2.5"
            >
              <span
                className={`inline-flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${
                  entry.rank === 1
                    ? "bg-primary text-primary-content"
                    : "bg-base-200 text-base-content/60"
                }`}
              >
                {entry.rank}
              </span>
              <Link
                href={`/profile/${encodeURIComponent(entry.userId)}`}
                className="min-w-0 flex-1 truncate text-sm font-medium text-base-content hover:text-primary"
              >
                {entry.username}
              </Link>
              <span className="font-mono text-sm font-semibold tabular-nums text-base-content">
                {entry.score}
              </span>
            </li>
          ))}
        </ol>
      )}

      {footer ? <div className="mt-auto pt-4">{footer}</div> : null}
    </article>
  );
}
