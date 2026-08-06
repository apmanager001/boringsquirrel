"use client";

import { useState } from "react";
import { Compass, RefreshCw, Trophy } from "lucide-react";
import { GameOverModal } from "@/components/games/game-over-modal";
import type { GameScoreStat } from "@/components/games/gameScores";
import type { ScorePanelProps } from "@/components/games/score-panel";

const PATH_NAMES = [
  "Basalt Slot",
  "Blue Sump",
  "Cold Rift",
  "Echo Notch",
  "Glass Tunnel",
  "Lantern Cut",
  "Low Arch",
  "Needle Fork",
  "Shale Run",
  "Slate Gate",
] as const;

const ROUTE_CODES = ["A", "B", "C", "D", "E", "F"] as const;
const ROUTE_COLORS = [
  "#54dcff",
  "#78ffd0",
  "#7bc6ff",
  "#d6ff7a",
  "#8df5ff",
  "#ffd884",
] as const;

const SAFE_OUTCOMES = [
  {
    title: "The branch stays open.",
    detail:
      "Stone closes around the diver for a second, then gives way into another chamber.",
  },
  {
    title: "The bend finally widens.",
    detail:
      "The tunnel feels wrong until a cold pocket opens just far enough to keep the run alive.",
  },
  {
    title: "The squeeze scrapes but holds.",
    detail:
      "You clip the wall, keep the tank moving, and slide into darker water on the far side.",
  },
] as const;

const FATAL_OUTCOMES = [
  {
    hazard: "Ceiling pinch",
    title: "The ceiling pinches shut.",
    detail:
      "The route folds down around the tank and there is no clean line back out.",
  },
  {
    hazard: "Silt bloom",
    title: "A silt bloom kills the line.",
    detail:
      "One wrong kick turns the chamber black and the exit disappears in the cloud.",
  },
  {
    hazard: "Side current",
    title: "A side current snaps the run sideways.",
    detail:
      "The branch turns violent without warning and slams the diver off the wall.",
  },
  {
    hazard: "Rockfall",
    title: "Loose rock shears off above you.",
    detail:
      "The branch sheds stone around the mask and seals the path before you can reverse.",
  },
  {
    hazard: "Blind drop",
    title: "The floor vanishes into black water.",
    detail:
      "What felt stable drops into a blind shaft and the chamber stops making sense.",
  },
] as const;

const MASTER_ROUTE_LAYOUTS = [
  {
    path: "M118 184C176 138 228 98 290 76C348 54 404 46 460 58",
    hotspotX: 460,
    hotspotY: 58,
  },
  {
    path: "M118 184C188 154 244 128 304 108C360 90 414 88 466 96",
    hotspotX: 466,
    hotspotY: 96,
  },
  {
    path: "M118 184C196 170 252 152 314 144C370 138 422 138 472 136",
    hotspotX: 472,
    hotspotY: 136,
  },
  {
    path: "M118 184C194 188 252 190 314 196C372 200 424 192 472 176",
    hotspotX: 472,
    hotspotY: 176,
  },
  {
    path: "M118 184C186 204 244 222 304 238C360 252 414 246 466 216",
    hotspotX: 466,
    hotspotY: 216,
  },
  {
    path: "M118 184C176 226 232 252 294 274C348 292 400 288 458 256",
    hotspotX: 458,
    hotspotY: 256,
  },
] as const;

const ROUTE_LAYOUT_INDEXES: Record<number, number[]> = {
  2: [1, 4],
  3: [0, 2, 5],
  4: [0, 1, 3, 5],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
};

type DiveOption = {
  id: string;
  code: string;
  label: string;
  reward: number;
  isSafe: boolean;
  hazard: string | null;
  title: string;
  detail: string;
  color: string;
  path: string;
  hotspotX: number;
  hotspotY: number;
};

type DiveRound = {
  level: number;
  depthMeters: number;
  pathCount: number;
  options: DiveOption[];
};

type DiveMessage = {
  tone: "neutral" | "success" | "danger";
  title: string;
  detail: string;
};

type CompletedDive = {
  runId: number;
  score: number;
  clearedChambers: number;
  depthMeters: number;
  elapsedSeconds: number;
  fatalHazard: string;
  title: string;
  description: string;
};

const initialMessage: DiveMessage = {
  tone: "neutral",
  title: "The cave hides what every branch is really doing.",
  detail:
    "Tap one glowing route inside the chamber. Widths stay hidden, silhouettes tell you nothing, and deeper runs add more exits plus more ways to die.",
};

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(items: readonly T[]) {
  const next = [...items];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }

  return next;
}

function pickRandom<T>(items: readonly T[]) {
  return items[randomInt(0, items.length - 1)];
}

function getLayouts(pathCount: number) {
  return ROUTE_LAYOUT_INDEXES[pathCount].map(
    (index) => MASTER_ROUTE_LAYOUTS[index],
  );
}

function getSafeCount(pathCount: number) {
  return pathCount <= 3 ? 1 : 2;
}

function createRound(level: number): DiveRound {
  const pathCount = Math.min(2 + Math.floor(level / 2), 6);
  const depthMeters = 22 + (level - 1) * 17;
  const labels = shuffle(PATH_NAMES).slice(0, pathCount);
  const layouts = getLayouts(pathCount);
  const safeCount = getSafeCount(pathCount);
  const safeIndexes = new Set(shuffle([...Array(pathCount).keys()]).slice(0, safeCount));

  const options = labels.map((label, index) => {
    const isSafe = safeIndexes.has(index);
    const outcome = isSafe
      ? pickRandom(SAFE_OUTCOMES)
      : pickRandom(FATAL_OUTCOMES);
    const layout = layouts[index];

    return {
      id: `${level}-${label.toLowerCase().replace(/\s+/g, "-")}`,
      code: ROUTE_CODES[index],
      label,
      reward: 140 + (level - 1) * 70,
      isSafe,
      hazard: "hazard" in outcome ? outcome.hazard : null,
      title: outcome.title,
      detail: outcome.detail,
      color: ROUTE_COLORS[index],
      path: layout.path,
      hotspotX: layout.hotspotX,
      hotspotY: layout.hotspotY,
    };
  });

  return {
    level,
    depthMeters,
    pathCount,
    options: shuffle(options),
  };
}

function formatScore(value: number) {
  return value.toLocaleString("en-US");
}

function formatDiveTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");

  return `${minutes}:${seconds}`;
}

function getCurrentTimestamp() {
  return Date.now();
}

export function CaveDiverGame() {
  const [runId, setRunId] = useState(1);
  const [runStartedAt, setRunStartedAt] = useState(() => getCurrentTimestamp());
  const [round, setRound] = useState(() => createRound(1));
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [bestDepth, setBestDepth] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [completedDive, setCompletedDive] = useState<CompletedDive | null>(null);
  const [message, setMessage] = useState<DiveMessage>(initialMessage);

  const diveProgress = Math.min((round.level - 1) / 10, 1);
  const diverX = 96 + diveProgress * 90;
  const diverY = 184 - Math.min(round.level - 1, 6) * 6;
  const depthLabel = `${round.depthMeters}m`;

  function handleRestart() {
    setRunId((current) => current + 1);
    setRunStartedAt(getCurrentTimestamp());
    setRound(createRound(1));
    setScore(0);
    setGameOver(false);
    setCompletedDive(null);
    setMessage(initialMessage);
  }

  function handleChoose(option: DiveOption) {
    if (gameOver) {
      return;
    }

    if (!option.isSafe) {
      const clearedDepth = Math.max(round.level - 1, 0);
      const elapsedSeconds = Math.max(
        0,
        Math.floor((getCurrentTimestamp() - runStartedAt) / 1000),
      );
      const nextCompletedDive = {
        runId,
        score,
        clearedChambers: clearedDepth,
        depthMeters: round.depthMeters,
        elapsedSeconds,
        fatalHazard: option.hazard ?? "Unknown hazard",
        title: `Route ${option.code} dies inside ${option.label}.`,
        description: `${option.title} ${option.detail} You cleared ${clearedDepth} chamber${clearedDepth === 1 ? "" : "s"}, reached ${round.depthMeters}m, and lasted ${formatDiveTime(elapsedSeconds)}.`,
      } satisfies CompletedDive;

      setGameOver(true);
      setCompletedDive(nextCompletedDive);
      setBestScore((current) => Math.max(current, score));
      setBestDepth((current) => Math.max(current, clearedDepth));
      setMessage({
        tone: "danger",
        title: nextCompletedDive.title,
        detail: `${option.title} ${option.detail} The dive ends here with ${formatScore(score)} points banked.`,
      });
      return;
    }

    const nextLevel = round.level + 1;
    const nextScore = score + option.reward;

    setScore(nextScore);
    setBestScore((current) => Math.max(current, nextScore));
    setBestDepth((current) => Math.max(current, round.level));
    setRound(createRound(nextLevel));
    setMessage({
      tone: "success",
      title: `Route ${option.code} survives ${option.label}.`,
      detail: `${option.title} ${option.detail} Chamber ${nextLevel} opens and adds ${formatScore(option.reward)} points.`,
    });
  }

  const scoreStats: GameScoreStat[] = completedDive
    ? [
        {
          label: "Cleared",
          value: completedDive.clearedChambers,
        },
        {
          label: "Depth",
          value: `${completedDive.depthMeters}m`,
        },
        {
          label: "Elapsed",
          value: formatDiveTime(completedDive.elapsedSeconds),
        },
        {
          label: "Hazard",
          value: completedDive.fatalHazard,
        },
      ]
    : [];
  const scorePanelProps = {
    gameSlug: "cave-diver",
    score: completedDive?.score ?? 0,
    details: {
      clearedChambers: completedDive?.clearedChambers ?? 0,
      depthMeters: completedDive?.depthMeters ?? 0,
      elapsedSeconds: completedDive?.elapsedSeconds ?? 0,
      fatalHazard: completedDive?.fatalHazard ?? null,
    },
    canSubmit: Boolean(completedDive),
  } satisfies ScorePanelProps;

  const messageClassName =
    message.tone === "danger"
      ? "border-rose-300/20 bg-rose-400/10"
      : message.tone === "success"
        ? "border-cyan-300/20 bg-cyan-400/10"
        : "border-white/10 bg-white/5";

  return (
    <div className="card-surface rounded-4xl p-4 sm:p-6">
      <GameOverModal
        isComplete={Boolean(completedDive)}
        completionKey={completedDive?.runId ?? runId}
        title={completedDive?.title ?? "Dive ended"}
        description={
          completedDive?.description ??
          "The cave sealed the run before the leaderboard save screen could open."
        }
        gameLabel="Cave Diver"
        score={formatScore(completedDive?.score ?? 0)}
        stats={scoreStats}
        scorePanelProps={scorePanelProps}
        restartLabel="Dive again"
        onRestart={handleRestart}
      />
      <div className="rounded-[1.8rem] border border-base-300/15 bg-[#04070d] p-4 text-white shadow-[0_32px_80px_rgba(0,0,0,0.45)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-white/55">
              Blind dive
            </p>
            <h2 className="display-font mt-2 text-3xl font-semibold sm:text-4xl">
              Cave Diver
            </h2>
          </div>
          <div className="flex flex-col sm:flex-row items-end gap-2">
            <button
              type="button"
              onClick={handleRestart}
              className="btn btn-secondary rounded-full"
            >
              <RefreshCw className="size-4" />
              Restart run
            </button>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/7 px-4 py-2 text-sm font-semibold text-white/82">
              <Compass className="size-4 text-cyan-300" />
              Chamber {round.level}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_14rem]">
          <div className="overflow-hidden rounded-[1.6rem] border border-white/10 bg-[#050a12] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.26em] text-white/50">
                  Dive depth
                </p>
                <p className="mt-2 display-font text-3xl font-semibold">
                  {depthLabel}
                </p>
              </div>

              <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-sm font-semibold text-cyan-100">
                Pick one glowing branch
              </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-[1.4rem] border border-white/8 bg-[#02050b] p-3">
              <div className="relative">
                <svg
                  viewBox="0 0 540 320"
                  className="w-full"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="cave-bg" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#02050a" />
                      <stop offset="100%" stopColor="#091423" />
                    </linearGradient>
                    <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
                      <stop offset="55%" stopColor="#000000" stopOpacity="0" />
                      <stop
                        offset="100%"
                        stopColor="#000000"
                        stopOpacity="0.82"
                      />
                    </radialGradient>
                  </defs>
                  <rect width="540" height="320" rx="30" fill="url(#cave-bg)" />
                  <path
                    d="M0 0H540V46C476 90 428 112 368 116C296 120 260 90 200 96C138 102 92 136 0 210V0Z"
                    fill="#0c1727"
                  />
                  <path
                    d="M0 320V248C70 220 114 196 166 190C232 182 292 214 356 218C430 222 478 204 540 154V320H0Z"
                    fill="#07111c"
                  />
                  <path
                    d="M0 110C86 138 154 132 214 104C252 86 294 70 356 66C418 62 476 76 540 44V0H0V110Z"
                    fill="#101e31"
                    opacity="0.9"
                  />
                  <path
                    d="M0 320V240C58 212 112 196 166 196C238 196 290 226 356 232C434 240 492 214 540 186V320H0Z"
                    fill="#06101a"
                    opacity="0.95"
                  />
                  {round.options.map((option) => (
                    <g key={option.id}>
                      <path
                        d={option.path}
                        fill="none"
                        stroke={option.color}
                        strokeWidth="18"
                        strokeLinecap="round"
                        opacity="0.18"
                      />
                      <path
                        d={option.path}
                        fill="none"
                        stroke={option.color}
                        strokeWidth="7"
                        strokeLinecap="round"
                        opacity="0.95"
                      />
                    </g>
                  ))}
                  <image
                    href="/games/scuba-diver.svg"
                    x={diverX - 35}
                    y={diverY - 35}
                    width={48}
                    height={48}
                    preserveAspectRatio="xMidYMid meet"
                    opacity={0.98}
                  />
                  {/* <g transform={`translate(${diverX} ${diverY})`}>
                    <rect
                      x="-24"
                      y="-13"
                      width="14"
                      height="26"
                      rx="4"
                      fill="#b7cadf"
                    />
                    <rect
                      x="-21"
                      y="-9"
                      width="8"
                      height="18"
                      rx="3"
                      fill="#8ea5bd"
                    />
                    <path
                      d="M-10 -4C-4 -10 7 -11 14 -6C19 -2 18 6 10 10L0 13C-8 14 -15 8 -14 0Z"
                      fill="#182735"
                    />
                    <circle cx="10" cy="-10" r="6.5" fill="#ffd7af" />
                    <circle cx="12" cy="-10" r="5.5" fill="#7be9ff" />
                    <path
                      d="M16 -10H25"
                      stroke="#7be9ff"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      opacity="0.85"
                    />
                    <path
                      d="M4 4L14 10"
                      stroke="#22384d"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <path d="M-6 7L-18 14L-7 15Z" fill="#233a4f" />
                    <path d="M1 8L-13 19L1 17Z" fill="#233a4f" />
                  </g> */}
                  <path
                    d={`M${diverX + 10} ${diverY - 5}L${diverX + 112} ${diverY - 36}L${diverX + 112} ${diverY + 14}Z`}
                    fill="#74ecff"
                    opacity="0.58"
                  />
                  <rect
                    width="540"
                    height="320"
                    rx="30"
                    fill="url(#vignette)"
                  />
                </svg>
                {round.options.map((option) => (
                  <button
                    key={`${option.id}-hotspot`}
                    type="button"
                    onClick={() => handleChoose(option)}
                    disabled={gameOver}
                    aria-label={`Choose route ${option.code}`}
                    className="absolute z-10 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-[#07111d]/88 text-sm font-semibold text-white transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60 sm:size-11"
                    style={{
                      left: `${(option.hotspotX / 540) * 100}%`,
                      top: `${(option.hotspotY / 320) * 100}%`,
                      borderColor: `${option.color}`,
                      boxShadow: `0 0 26px ${option.color}66`,
                    }}
                  >
                    {option.code}
                  </button>
                ))}
                <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/10 bg-black/40 px-3 py-1 text-[0.68rem] uppercase tracking-[0.22em] text-white/72">
                  No visible tells
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            <div className="rounded-[1.4rem] border border-white/10 bg-white/6 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-white/48">
                Score
              </p>
              <p className="display-font mt-2 text-3xl font-semibold text-white">
                {formatScore(score)}
              </p>
            </div>

            <div className="rounded-[1.4rem] border border-white/10 bg-white/6 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-white/48">
                Best run
              </p>
              <p className="display-font mt-2 text-3xl font-semibold text-white">
                {formatScore(bestScore)}
              </p>
            </div>

            <div className="rounded-[1.4rem] border border-white/10 bg-white/6 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-white/48">
                Branches open
              </p>
              <p className="display-font mt-2 text-3xl font-semibold text-white">
                {round.pathCount}
              </p>
              <p className="mt-2 text-sm leading-6 text-white/64">
                Best chamber {bestDepth}
              </p>
            </div>
          </div>
        </div>

        <div className={`mt-4 rounded-[1.4rem] border p-4 ${messageClassName}`}>
          <p className="text-xs uppercase tracking-[0.26em] text-white/55">
            {message.tone === "danger"
              ? "Dive ended"
              : message.tone === "success"
                ? "Cleared chamber"
                : "How to play"}
          </p>
          <h3 className="display-font mt-2 text-2xl font-semibold text-white">
            {message.title}
          </h3>
          <p className="mt-2 text-sm leading-7 text-white/78">
            {message.detail}
          </p>
        </div>

        <div className="mt-4 rounded-[1.4rem] border border-white/10 bg-white/6 p-4 text-sm leading-7 text-white/72">
          Hidden hazards in the pool: squeezes, silt blooms, side current,
          rockfall, and blind drops. Deeper chambers add more branches, not more
          certainty.
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-base-300/15 bg-white/55 px-4 py-2 text-sm text-base-content/72">
          <Trophy className="size-4 text-secondary" />
          Every cleared chamber pays more than the last. The only real strategy
          is deciding when to risk one more blind pick.
        </div>
      </div>
    </div>
  );
}