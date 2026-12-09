"use client";

import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Ear, Nut, RefreshCw, Sparkles, Wind, Zap } from "lucide-react";
import {
  DAILY_PRACTICE_NOTE,
  DailyRunCard,
  useDailyRun,
} from "@/components/games/daily-run";
import { GameOverModal } from "@/components/games/game-over-modal";
import GameScores, { type GameScoreStat } from "@/components/games/gameScores";
import { LazyScorePanel } from "@/components/games/lazy-score-panel";
import type { ScorePanelProps } from "@/components/games/score-panel";
import {
  buildGamePlayHref,
  createDailyScoreKey,
  formatDailyPuzzleDate,
  type PuzzlePlayMode,
} from "@/lib/games/daily";
import {
  ENERGY_PER_ACORN,
  GRID_COLS,
  HAZARDS,
  LISTENS_PER_RUN,
  MAX_ENERGY,
  SCORING,
  SNIFFS_PER_RUN,
  START_COL,
  cellValue,
  chamberPoints,
  createDailySeed,
  createRow,
  createRunSeed,
  describeLoot,
  formatStashFinderTime,
  layerForLevel,
  reachableCols,
  type BurrowRow,
  type Cell,
} from "@/lib/games/stash-finder";

const GAME_SLUG = "cave-diver"; // internal id: scores are stored under it
/** One grid cell in SVG units. */
const U = 60;
const VIEW_W = GRID_COLS * U;
/** The board shows at least this many rows, and zooms out up to the max. */
const MIN_ROWS = 6;
const MAX_ROWS = 12;
const DIG_MS = 650;
const ARRIVE_MS = 550;

const DIRECTIONS: Record<number, { name: string; key: string }> = {
  [-1]: { name: "down-left", key: "1" },
  0: { name: "straight down", key: "2" },
  1: { name: "down-right", key: "3" },
};

type Tool = "sniff" | "listen";
type Phase = "choosing" | "digging" | "arrived" | "ended";
type Pos = { row: number; col: number };
type Clues = Record<string, { sniffed?: boolean; listened?: boolean }>;

type Message = {
  tone: "neutral" | "good" | "bad";
  kicker: string;
  title: string;
  detail: string;
};

type CompletedRun = {
  runId: number;
  score: number;
  clearedChambers: number;
  acornsFound: number;
  goldenAcorns: number;
  elapsedSeconds: number;
  ending: string;
  title: string;
  description: string;
};

const introMessage: Message = {
  tone: "neutral",
  kicker: "How to play",
  title: "Dig down for buried acorns.",
  detail: `From your cell you can dig down-left, straight down or down-right. Sniff shows what's buried in a cell, and listen tells you if something dangerous is there. You get ${SNIFFS_PER_RUN} of each for the whole run.`,
};

const clueKey = (pos: Pos) => `${pos.row}:${pos.col}`;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function cellCenter(pos: Pos) {
  return { x: (pos.col + 0.5) * U, y: (pos.row + 0.5) * U };
}

/** Where the squirrel's feet go when it stands in a cell. */
function standPoint(pos: Pos) {
  return pos.row === 0
    ? { x: (pos.col + 0.5) * U, y: U - 12 }
    : { x: (pos.col + 0.5) * U, y: pos.row * U + U * 0.82 };
}

function formatScore(value: number) {
  return value.toLocaleString("en-US");
}

function lootClue(cell: Cell) {
  return cellValue(cell) === 0 ? "smells empty" : `smells like ${describeLoot(cell)}`;
}

function listenClue(cell: Cell) {
  return cell.hazard ? `you hear ${HAZARDS[cell.hazard].sound}` : "sounds quiet";
}

function Rock({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d="M-20 10C-24 0 -18 -14 -6 -17C6 -20 20 -12 21 0C22 10 14 16 0 16C-10 16 -17 15 -20 10Z"
        fill="#6f665e"
      />
      <path d="M-12 -8C-6 -13 4 -14 10 -9" stroke="#9a9087" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M-20 10C-10 15 10 16 21 3" stroke="#4a433d" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Small original squirrel, facing right, origin at its feet. */
function Squirrel({ flip = false, idle = false }: { flip?: boolean; idle?: boolean }) {
  return (
    <g transform={flip ? "scale(-1 1)" : undefined}>
      <g className={idle ? "squirrel-idle" : undefined}>
        <path
          d="M-6 -4C-26 -2 -34 -22 -26 -36C-20 -46 -4 -46 -2 -34C-1 -27 -9 -25 -13 -29C-10 -19 -8 -11 -6 -4Z"
          fill="#d0773a"
        />
        <path
          d="M-22 -34C-18 -40 -9 -40 -7 -34"
          stroke="#f2c48d"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
          opacity="0.7"
        />
        <ellipse cx="3" cy="-9" rx="11" ry="9" fill="#b45a24" />
        <ellipse cx="7" cy="-6" rx="6" ry="5" fill="#f2c48d" />
        <circle cx="13" cy="-21" r="8" fill="#b45a24" />
        <path d="M8 -27L10 -36L15 -28Z" fill="#b45a24" />
        <path d="M9.6 -28.5L10.6 -33L13 -29Z" fill="#f2a27a" />
        <circle cx="16.5" cy="-22" r="1.7" fill="#1c1917" />
        <circle cx="21" cy="-19" r="1.4" fill="#3b1d0e" />
        <ellipse cx="13" cy="-4" rx="3" ry="2" fill="#8f4519" />
        <ellipse cx="-2" cy="-1" rx="4" ry="2" fill="#8f4519" />
      </g>
    </g>
  );
}

function AcornGlyph({ golden = false, size = 14 }: { golden?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M3.5 7.5h9c0 4-2.2 7-4.5 7.5C5.7 14.5 3.5 11.5 3.5 7.5Z"
        fill={golden ? "#facc15" : "#d97706"}
      />
      <path
        d="M2.5 7.8c0-2.6 2.4-4.3 5.5-4.3s5.5 1.7 5.5 4.3Z"
        fill={golden ? "#a16207" : "#6b3a1a"}
      />
      <path d="M8 3.6V1.5" stroke={golden ? "#a16207" : "#6b3a1a"} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function StatBox({
  label,
  children,
  sub,
}: {
  label: string;
  children: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-amber-100/10 bg-amber-50/5 p-4">
      <p className="text-xs uppercase tracking-[0.22em] text-amber-100/55">{label}</p>
      <div className="display-font mt-1.5 text-2xl font-semibold text-amber-50">{children}</div>
      {sub ? <div className="mt-1.5 text-sm text-amber-100/65">{sub}</div> : null}
    </div>
  );
}


function buildScoreDetails(
  run: CompletedRun | null,
  sniffsUsed: number,
  listensUsed: number,
) {
  return {
    clearedChambers: run?.clearedChambers ?? 0,
    acornsFound: run?.acornsFound ?? 0,
    goldenAcorns: run?.goldenAcorns ?? 0,
    elapsedSeconds: run?.elapsedSeconds ?? 0,
    ending: run?.ending ?? null,
    sniffsUsed,
    listensUsed,
  };
}

type StashFinderGameProps = {
  mode?: PuzzlePlayMode;
  dayKey?: string | null;
};

export function StashFinderGame({ mode = "classic", dayKey = null }: StashFinderGameProps) {
  const isDaily = mode === "daily" && Boolean(dayKey);
  const dailyLabel = isDaily && dayKey ? formatDailyPuzzleDate(dayKey) : null;

  const daily = useDailyRun({
    gameSlug: GAME_SLUG,
    dayKey: isDaily ? dayKey : null,
    // Where daily runs were kept before every game shared useDailyRun.
    legacyStorageKey: dayKey ? `bs-stash-finder-daily:${dayKey}` : null,
  });
  const [seed, setSeed] = useState(() =>
    isDaily && dayKey ? createDailySeed(dayKey) : createRunSeed(),
  );
  const [runId, setRunId] = useState(1);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [pos, setPos] = useState<Pos>({ row: 0, col: START_COL });
  const [visited, setVisited] = useState<Pos[]>([{ row: 0, col: START_COL }]);
  const [energy, setEnergy] = useState(MAX_ENERGY);
  const [acorns, setAcorns] = useState(0);
  const [goldens, setGoldens] = useState(0);
  const [acornsFound, setAcornsFound] = useState(0);
  const [depthPoints, setDepthPoints] = useState(0);
  const [sniffsLeft, setSniffsLeft] = useState(SNIFFS_PER_RUN);
  const [listensLeft, setListensLeft] = useState(LISTENS_PER_RUN);
  const [tool, setTool] = useState<Tool | null>(null);
  const [clues, setClues] = useState<Clues>({});
  const [phase, setPhase] = useState<Phase>("choosing");
  const [digTarget, setDigTarget] = useState<Cell | null>(null);
  const [gain, setGain] = useState<{ pos: Pos; amount: number; id: number } | null>(null);
  const [message, setMessage] = useState<Message>(introMessage);
  const [completed, setCompleted] = useState<CompletedRun | null>(null);
  const [bestScore, setBestScore] = useState(0);
  // Daily runs after the first finished one (or after a restart) are practice:
  // they can't be saved to the daily leaderboard.
  const practice = daily.practice;

  const timeoutsRef = useRef<number[]>([]);

  const level = pos.row;
  // Rows on screen: the board grows as the squirrel digs, then zooms out, and
  // past MAX_ROWS the oldest rows scroll off the top.
  const lastRow = Math.max(MIN_ROWS - 1, level + 2);
  const firstRow = Math.max(0, lastRow - MAX_ROWS + 1);
  const rowCount = lastRow - firstRow + 1;

  const rows = useMemo(() => {
    const list: (BurrowRow | null)[] = [null];
    for (let row = 1; row <= lastRow; row += 1) list.push(createRow(seed, row));
    return list;
  }, [seed, lastRow]);

  const nextRow = rows[level + 1];
  const reachable = (nextRow?.cells ?? []).filter(
    (cell) => reachableCols(pos.col).includes(cell.col) && !cell.rock,
  );
  const dangersInReach = reachable.filter((cell) => cell.hazard).length;
  const nextLayer = layerForLevel(level + 1);
  const digCost = nextLayer.digCost;
  const tooTired = energy < digCost;
  const busy = phase !== "choosing";
  const score = acorns * SCORING.acorn + goldens * SCORING.golden + depthPoints;

  useEffect(
    () => () => {
      timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  function later(fn: () => void, ms: number) {
    timeoutsRef.current.push(window.setTimeout(fn, ms));
  }

  function endRun(details: {
    ending: string;
    title: string;
    story: string;
    cleared: number;
    finalScore: number;
    finalAcornsFound: number;
    finalGoldens: number;
  }) {
    const elapsedSeconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
    const run: CompletedRun = {
      runId,
      score: details.finalScore,
      clearedChambers: details.cleared,
      acornsFound: details.finalAcornsFound,
      goldenAcorns: details.finalGoldens,
      elapsedSeconds,
      ending: details.ending,
      title: details.title,
      description: `${details.story} You dug ${details.cleared} row${details.cleared === 1 ? "" : "s"} deep, found ${details.finalAcornsFound} acorn${details.finalAcornsFound === 1 ? "" : "s"}${details.finalGoldens ? ` and ${details.finalGoldens} golden` : ""}, and finished with ${formatScore(details.finalScore)} points.`,
    };

    setPhase("ended");
    setTool(null);
    setCompleted(run);
    setBestScore((best) => Math.max(best, run.score));

    daily.recordRun({
      score: run.score,
      canSubmit: run.score > 0,
      details: buildScoreDetails(run, SNIFFS_PER_RUN - sniffsLeft, LISTENS_PER_RUN - listensLeft),
      summary: `You scored ${formatScore(run.score)} points, dug ${run.clearedChambers} row${
        run.clearedChambers === 1 ? "" : "s"
      } deep and ended with: ${run.ending.toLowerCase()}.`,
    });
  }

  function finishDig(cell: Cell) {
    const spent = energy - digCost;

    if (cell.hazard) {
      const hazard = HAZARDS[cell.hazard];
      setEnergy(spent);
      setMessage({
        tone: "bad",
        kicker: "Run over",
        title: `${hazard.name}!`,
        detail: `${hazard.ending} You keep the ${formatScore(score)} points you'd already stashed.`,
      });
      endRun({
        ending: hazard.name,
        title: `${hazard.name}!`,
        story: hazard.ending,
        cleared: level,
        finalScore: score,
        finalAcornsFound: acornsFound,
        finalGoldens: goldens,
      });
      return;
    }

    const bonus = chamberPoints(cell.row);
    const nextAcorns = acorns + cell.acorns;
    const nextGoldens = goldens + (cell.golden ? 1 : 0);
    const nextFound = acornsFound + cell.acorns;
    const nextDepth = depthPoints + bonus;
    const nextScore = nextAcorns * SCORING.acorn + nextGoldens * SCORING.golden + nextDepth;
    const gained = cellValue(cell) + bonus;
    const nextCost = layerForLevel(cell.row + 1).digCost;

    setEnergy(spent);
    setAcorns(nextAcorns);
    setGoldens(nextGoldens);
    setAcornsFound(nextFound);
    setDepthPoints(nextDepth);
    setPos({ row: cell.row, col: cell.col });
    setVisited((path) => [...path, { row: cell.row, col: cell.col }]);
    setDigTarget(null);
    setGain({ pos: { row: cell.row, col: cell.col }, amount: gained, id: Date.now() });
    setPhase("arrived");
    setMessage({
      tone: "good",
      kicker: `Depth ${cell.row}`,
      title: cellValue(cell) === 0 ? "Nothing here, but it's safe." : `Found ${describeLoot(cell)}!`,
      detail: `+${gained} points (${bonus} for the depth). ${
        spent < nextCost && nextAcorns > 0
          ? "You're low on energy, so eat an acorn before the next dig."
          : ""
      }`.trim(),
    });

    later(
      () => {
        if (spent < nextCost && nextAcorns === 0) {
          const story = "Out of energy with no acorns left to eat, the squirrel curls up for a nap.";
          setMessage({ tone: "neutral", kicker: "Run over", title: "Too tired to dig.", detail: story });
          endRun({
            ending: "Out of energy",
            title: "Too tired to dig",
            story,
            cleared: cell.row,
            finalScore: nextScore,
            finalAcornsFound: nextFound,
            finalGoldens: nextGoldens,
          });
          return;
        }
        setPhase("choosing");
      },
      prefersReducedMotion() ? 0 : ARRIVE_MS,
    );
  }

  function dig(cell: Cell) {
    if (busy || tooTired) return;

    setTool(null);
    setGain(null);
    setDigTarget(cell);
    setPhase("digging");
    later(() => finishDig(cell), prefersReducedMotion() ? 0 : DIG_MS);
  }

  function applyTool(kind: Tool, cell: Cell) {
    const key = clueKey(cell);
    const clue = clues[key] ?? {};
    const where = DIRECTIONS[cell.col - pos.col].name;
    const Where = where[0].toUpperCase() + where.slice(1);

    if (kind === "sniff") {
      if (clue.sniffed || sniffsLeft === 0) return;
      const left = sniffsLeft - 1;
      setSniffsLeft(left);
      setClues((current) => ({ ...current, [key]: { ...clue, sniffed: true } }));
      setMessage({
        tone: "neutral",
        kicker: "Sniff",
        title: `${Where} ${lootClue(cell)}.`,
        detail: `A good smell doesn't mean it's safe: hazards guard stashes too. ${left} sniff${left === 1 ? "" : "s"} left.`,
      });
    } else {
      if (clue.listened || listensLeft === 0) return;
      const left = listensLeft - 1;
      setListensLeft(left);
      setClues((current) => ({ ...current, [key]: { ...clue, listened: true } }));
      setMessage({
        tone: cell.hazard ? "bad" : "good",
        kicker: "Listen",
        title: cell.hazard
          ? `${Where}: you hear ${HAZARDS[cell.hazard].sound}.`
          : `${Where} sounds quiet.`,
        detail: `${cell.hazard ? "Something dangerous is in there." : "Nothing dangerous in that cell."} ${left} listen${left === 1 ? "" : "s"} left.`,
      });
    }

    setTool(null);
  }

  function handleCell(cell: Cell) {
    if (busy) return;
    if (tool) {
      applyTool(tool, cell);
      return;
    }
    dig(cell);
  }

  function handleDirection(offset: number) {
    const cell = reachable.find((candidate) => candidate.col === pos.col + offset);
    if (cell) handleCell(cell);
  }

  function toggleTool(kind: Tool) {
    if (busy) return;
    if (kind === "sniff" && sniffsLeft === 0) return;
    if (kind === "listen" && listensLeft === 0) return;
    setTool((current) => (current === kind ? null : kind));
  }

  function eatAcorn() {
    if (busy || acorns === 0 || energy >= MAX_ENERGY) return;
    const nextEnergy = Math.min(MAX_ENERGY, energy + ENERGY_PER_ACORN);
    setAcorns(acorns - 1);
    setEnergy(nextEnergy);
    setMessage({
      tone: "neutral",
      kicker: "Snack",
      title: "Crunch. Energy restored.",
      detail: `Energy is ${nextEnergy}/${MAX_ENERGY}. That acorn is no longer in your stash (−${SCORING.acorn} points).`,
    });
  }

  function restart() {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
    if (isDaily) daily.startPractice();
    setSeed(isDaily && dayKey ? createDailySeed(dayKey) : createRunSeed());
    setRunId((id) => id + 1);
    setStartedAt(Date.now());
    setPos({ row: 0, col: START_COL });
    setVisited([{ row: 0, col: START_COL }]);
    setEnergy(MAX_ENERGY);
    setAcorns(0);
    setGoldens(0);
    setAcornsFound(0);
    setDepthPoints(0);
    setSniffsLeft(SNIFFS_PER_RUN);
    setListensLeft(LISTENS_PER_RUN);
    setTool(null);
    setClues({});
    setPhase("choosing");
    setDigTarget(null);
    setGain(null);
    setMessage(introMessage);
    setCompleted(null);
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const el = event.target as HTMLElement | null;
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      el?.closest("input, textarea, select, [role='dialog'], dialog")
    ) {
      return;
    }

    const key = event.key.toLowerCase();

    if (key === "1" || key === "arrowleft") handleDirection(-1);
    else if (key === "2" || key === "arrowdown") handleDirection(0);
    else if (key === "3" || key === "arrowright") handleDirection(1);
    else if (key === "s") toggleTool("sniff");
    else if (key === "l") toggleTool("listen");
    else if (key === "e") eatAcorn();
    else if (key === "escape" && tool) setTool(null);
    else return;

    event.preventDefault();
  });

  useEffect(() => {
    if (daily.locked) return;
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [daily.locked]);

  if (daily.locked && daily.record && dayKey) {
    return (
      <DailyRunCard
        gameSlug={GAME_SLUG}
        gameName="Stash Finder"
        dayKey={dayKey}
        record={daily.record}
        freePlayLabel="Play free dig"
        onPractice={daily.startPractice}
      />
    );
  }

  const scoreStats: GameScoreStat[] = completed
    ? [
        { label: "Depth", value: completed.clearedChambers },
        { label: "Acorns", value: completed.acornsFound },
        { label: "Golden", value: completed.goldenAcorns },
        { label: "Time", value: formatStashFinderTime(completed.elapsedSeconds) },
      ]
    : [
        { label: "Depth", value: level },
        { label: "Acorns", value: acornsFound },
        { label: "Golden", value: goldens },
        { label: "Energy", value: `${energy}/${MAX_ENERGY}` },
      ];

  const scorePanelProps = {
    gameSlug: GAME_SLUG,
    score: completed?.score ?? 0,
    scoreKey: isDaily && dayKey ? createDailyScoreKey(dayKey) : undefined,
    callbackPath:
      isDaily && dayKey ? buildGamePlayHref(GAME_SLUG, { mode: "daily", dayKey }) : undefined,
    scopeLabel: dailyLabel ? `the ${dailyLabel} burrow` : undefined,
    details: buildScoreDetails(
      completed,
      SNIFFS_PER_RUN - sniffsLeft,
      LISTENS_PER_RUN - listensLeft,
    ),
    canSubmit: Boolean(completed) && (completed?.score ?? 0) > 0 && !practice,
    submitNote: practice ? DAILY_PRACTICE_NOTE : undefined,
  } satisfies ScorePanelProps;

  const toolHint =
    tool === "sniff"
      ? "Sniffing: pick a cell"
      : tool === "listen"
        ? "Listening: pick a cell"
        : null;
  const messageClass =
    message.tone === "bad"
      ? "border-red-300/25 bg-red-400/10"
      : message.tone === "good"
        ? "border-lime-300/25 bg-lime-300/10"
        : "border-amber-100/10 bg-amber-50/5";
  const squirrelSpot = standPoint(digTarget ?? pos);
  const facingLeft = digTarget ? digTarget.col < pos.col : false;
  const visibleRows = [...Array(rowCount).keys()].map((i) => firstRow + i);
  // The dug path, plus the tunnel being dug right now.
  const pathPoints = visited.map(cellCenter);
  const surface = { x: (START_COL + 0.5) * U, y: U - 8 };
  const tunnelD = [surface, ...pathPoints.slice(1)]
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`)
    .join("");
  const digFrom = pos.row === 0 ? surface : cellCenter(pos);
  const digTo = digTarget ? cellCenter(digTarget) : null;
  const boardStyle: CSSProperties = {
    aspectRatio: `${GRID_COLS} / ${rowCount}`,
    width: `min(100%, calc(min(68vh, 760px) * ${GRID_COLS} / ${rowCount}))`,
  };

  return (
    <div className="card-surface rounded-2xl p-3 sm:p-6">
      <GameOverModal
        isComplete={Boolean(completed)}
        completionKey={completed?.runId ?? runId}
        title={completed?.title ?? "Run over"}
        description={completed?.description ?? ""}
        gameLabel={isDaily ? "Daily Stash Finder" : "Stash Finder"}
        score={formatScore(completed?.score ?? 0)}
        stats={scoreStats}
        scorePanelProps={scorePanelProps}
        restartLabel={isDaily ? "Dig again (practice)" : "Dig again"}
        onRestart={restart}
      />

      <div className="flex flex-col gap-6 xl:flex-row">
        <div className="min-w-0 flex-1 rounded-2xl border border-amber-950/40 bg-[#1d130c] p-3 text-amber-50 shadow-[0_24px_60px_rgba(28,16,8,0.35)] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-amber-100/55">
                {isDaily ? `Daily burrow · ${dailyLabel}` : "Free dig"}
                {isDaily && practice ? " · practice" : ""}
              </p>
              <h2 className="display-font mt-1 text-2xl font-semibold sm:text-3xl">
                Depth {level} · {nextLayer.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={restart}
              className="btn btn-sm border-amber-100/20 bg-amber-50/10 text-amber-50 hover:border-amber-100/35 hover:bg-amber-50/15"
            >
              <RefreshCw className="size-4" aria-hidden />
              {isDaily ? "Restart" : "New burrow"}
            </button>
          </div>

          <div className="mt-4 grid gap-4">
            <div>
              <div className="flex justify-center rounded-xl border border-amber-950/50 bg-[#140c07]">
                <div
                  className="relative overflow-hidden rounded-xl transition-[width] duration-500"
                  style={boardStyle}
                >
                  <svg
                    viewBox={`0 ${firstRow * U} ${VIEW_W} ${rowCount * U}`}
                    className="absolute inset-0 block size-full"
                    aria-hidden="true"
                  >
                    {visibleRows.map((row) => {
                      if (row === 0) {
                        return (
                          <g key="surface">
                            <rect x="0" y="0" width={VIEW_W} height={U} fill="#2b2230" />
                            <rect x="0" y={U - 12} width={VIEW_W} height="12" fill="#5f7a3a" />
                            <rect x="0" y={U - 3} width={VIEW_W} height="3" fill="#3f5626" />
                          </g>
                        );
                      }
                      const data = rows[row];
                      const layer = layerForLevel(row);
                      const startsLayer = row === 1 || layerForLevel(row - 1).name !== layer.name;
                      const fogged = row > level + 2;

                      return (
                        <g key={`row-${row}`}>
                          <rect x="0" y={row * U} width={VIEW_W} height={U} fill={layer.colors[0]} />
                          <rect x="0" y={row * U} width={VIEW_W} height={U} fill={layer.colors[1]} opacity={(row % 3) * 0.25} />
                          {[...Array(GRID_COLS).keys()].map((col) => (
                            <rect
                              key={col}
                              x={col * U}
                              y={row * U}
                              width={U}
                              height={U}
                              fill="#000"
                              fillOpacity={(row + col) % 2 ? 0.08 : 0}
                              stroke="#000"
                              strokeOpacity="0.22"
                            />
                          ))}
                          {startsLayer ? (
                            <text
                              x={VIEW_W - 6}
                              y={row * U + 13}
                              textAnchor="end"
                              fontSize="10"
                              fontWeight="600"
                              fill="#fde7c7"
                              opacity="0.5"
                            >
                              {layer.name.toUpperCase()}
                            </text>
                          ) : null}
                          {!fogged && data
                            ? data.cells
                                .filter((cell) => cell.rock)
                                .map((cell) => {
                                  const c = cellCenter(cell);
                                  return <Rock key={`rock-${cell.col}`} x={c.x} y={c.y} />;
                                })
                            : null}
                          {fogged ? (
                            <rect x="0" y={row * U} width={VIEW_W} height={U} fill="#000" opacity="0.4" />
                          ) : null}
                        </g>
                      );
                    })}

                    {/* Dug tunnel and chambers */}
                    <ellipse cx={surface.x} cy={surface.y + 2} rx="18" ry="6" fill="#0f0905" />
                    <path d={tunnelD} fill="none" stroke="#120a05" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
                    {pathPoints.slice(1).map((p, i) => (
                      <ellipse key={i} cx={p.x} cy={p.y + 6} rx="24" ry="17" fill="#120a05" />
                    ))}
                    {digTo ? (
                      <path
                        key={`${digTo.x}-${digTo.y}`}
                        className={phase === "digging" ? "burrow-dig" : undefined}
                        d={`M${digFrom.x} ${digFrom.y}L${digTo.x} ${digTo.y}`}
                        pathLength={1}
                        fill="none"
                        stroke="#120a05"
                        strokeWidth="20"
                        strokeLinecap="round"
                      />
                    ) : null}

                    {/* Reachable cells glow softly */}
                    {phase === "choosing"
                      ? reachable.map((cell) => {
                          const c = cellCenter(cell);
                          return (
                            <rect
                              key={`reach-${cell.col}`}
                              x={c.x - U / 2 + 3}
                              y={c.y - U / 2 + 3}
                              width={U - 6}
                              height={U - 6}
                              rx="8"
                              fill="#fbbf24"
                              opacity="0.12"
                            />
                          );
                        })
                      : null}

                    {/* Hazard reveal */}
                    {phase === "ended" && digTarget?.hazard ? (
                      <g>
                        <circle cx={cellCenter(digTarget).x} cy={cellCenter(digTarget).y} r="24" fill="#7f1d1d" opacity="0.9" />
                        <text
                          x={cellCenter(digTarget).x}
                          y={cellCenter(digTarget).y + 4}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="700"
                          fill="#fecaca"
                        >
                          {HAZARDS[digTarget.hazard].name.split(" ")[0]}!
                        </text>
                      </g>
                    ) : null}

                    {gain ? (
                      <text
                        key={gain.id}
                        className="stash-float"
                        x={cellCenter(gain.pos).x}
                        y={cellCenter(gain.pos).y - 22}
                        textAnchor="middle"
                        fontSize="16"
                        fontWeight="800"
                        fill="#fde68a"
                      >
                        +{gain.amount}
                      </text>
                    ) : null}

                    <g
                      style={{
                        transform: `translate(${squirrelSpot.x}px, ${squirrelSpot.y}px)`,
                        transition: `transform ${DIG_MS}ms ease-in-out`,
                      }}
                    >
                      {phase === "digging" ? (
                        <g>
                          {[-12, 10, -4].map((dx, index) => (
                            <circle
                              key={index}
                              className="dirt-fly"
                              cx={dx / 2}
                              cy={-2}
                              r="3"
                              fill="#a4723f"
                              style={{ "--dx": `${dx}px` } as CSSProperties}
                            />
                          ))}
                        </g>
                      ) : null}
                      <g transform="scale(0.85)">
                        <Squirrel flip={facingLeft} idle={phase === "choosing"} />
                      </g>
                    </g>
                  </svg>

                  {phase === "choosing"
                    ? reachable.map((cell) => {
                        const offset = cell.col - pos.col;
                        const direction = DIRECTIONS[offset];
                        const clue = clues[clueKey(cell)] ?? {};
                        const clueText = [
                          clue.sniffed ? lootClue(cell) : null,
                          clue.listened ? listenClue(cell) : null,
                        ]
                          .filter(Boolean)
                          .join(", ");
                        const usedTool =
                          tool === "sniff" ? clue.sniffed : tool === "listen" ? clue.listened : false;
                        const action = tool === "sniff" ? "Sniff" : tool === "listen" ? "Listen" : "Dig";
                        const ring = clue.listened
                          ? cell.hazard
                            ? "border-red-400 bg-red-950/70"
                            : "border-lime-300 bg-lime-950/60"
                          : tool
                            ? "border-amber-200 bg-amber-300/85 text-[#2a1708]"
                            : "border-amber-200/80 bg-[#2a1708]/75";

                        return (
                          <button
                            key={`cell-${cell.col}`}
                            type="button"
                            onClick={() => handleCell(cell)}
                            disabled={Boolean(usedTool) || (!tool && tooTired)}
                            aria-label={`${action} ${direction.name}${clueText ? `, ${clueText}` : ""}`}
                            aria-keyshortcuts={direction.key}
                            className={`absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-xl border-2 text-amber-50 transition hover:scale-105 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-not-allowed disabled:opacity-55 ${ring} ${tool && !usedTool ? "animate-pulse" : ""}`}
                            style={{
                              left: `${((cell.col + 0.5) / GRID_COLS) * 100}%`,
                              top: `${((cell.row - firstRow + 0.5) / rowCount) * 100}%`,
                              width: `${88 / GRID_COLS}%`,
                              height: `${88 / rowCount}%`,
                            }}
                          >
                            <span className="text-sm font-bold leading-none" aria-hidden="true">
                              {direction.key}
                            </span>
                            {clue.sniffed ? (
                              <span
                                className="mt-0.5 inline-flex items-center gap-0.5 text-[0.65rem] font-semibold leading-none"
                                aria-hidden="true"
                              >
                                {cell.golden ? <AcornGlyph golden size={10} /> : <AcornGlyph size={10} />}
                                {cell.acorns + (cell.golden ? "+" : "")}
                              </span>
                            ) : null}
                          </button>
                        );
                      })
                    : null}

                  <div className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/50 px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-amber-100/85">
                    {toolHint ??
                      `${reachable.length} way${reachable.length === 1 ? "" : "s"} down · ${dangersInReach} danger${dangersInReach === 1 ? "" : "s"}`}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Squirrel senses">
                <button
                  type="button"
                  onClick={() => toggleTool("sniff")}
                  disabled={busy || sniffsLeft === 0}
                  aria-pressed={tool === "sniff"}
                  aria-keyshortcuts="S"
                  className={`btn btn-sm ${
                    tool === "sniff"
                      ? "border-amber-200 bg-amber-300 text-[#2a1708] hover:bg-amber-200"
                      : "border-amber-100/20 bg-amber-50/10 text-amber-50 hover:bg-amber-50/15"
                  }`}
                >
                  <Wind className="size-4" aria-hidden />
                  Sniff ({sniffsLeft})
                </button>
                <button
                  type="button"
                  onClick={() => toggleTool("listen")}
                  disabled={busy || listensLeft === 0}
                  aria-pressed={tool === "listen"}
                  aria-keyshortcuts="L"
                  className={`btn btn-sm ${
                    tool === "listen"
                      ? "border-amber-200 bg-amber-300 text-[#2a1708] hover:bg-amber-200"
                      : "border-amber-100/20 bg-amber-50/10 text-amber-50 hover:bg-amber-50/15"
                  }`}
                >
                  <Ear className="size-4" aria-hidden />
                  Listen ({listensLeft})
                </button>
                <button
                  type="button"
                  onClick={eatAcorn}
                  disabled={busy || acorns === 0 || energy >= MAX_ENERGY}
                  aria-keyshortcuts="E"
                  className={`btn btn-sm ${
                    tooTired && acorns > 0
                      ? "border-amber-200 bg-amber-300 text-[#2a1708] hover:bg-amber-200"
                      : "border-amber-100/20 bg-amber-50/10 text-amber-50 hover:bg-amber-50/15"
                  }`}
                >
                  <Nut className="size-4" aria-hidden />
                  Eat an acorn (+{ENERGY_PER_ACORN} energy)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatBox label="Score" sub={bestScore > 0 ? `Best this visit ${formatScore(bestScore)}` : undefined}>
                {formatScore(score)}
              </StatBox>
              <StatBox label="Energy" sub={`Digging here costs ${digCost}`}>
                <div className="flex items-center gap-2">
                  <Zap className="size-5 text-amber-300" aria-hidden />
                  <span>
                    {energy}
                    <span className="text-base text-amber-100/50">/{MAX_ENERGY}</span>
                  </span>
                </div>
                <div
                  role="meter"
                  aria-label="Energy"
                  aria-valuemin={0}
                  aria-valuemax={MAX_ENERGY}
                  aria-valuenow={energy}
                  className="mt-2 h-2 overflow-hidden rounded-full bg-black/40"
                >
                  <div
                    className={`h-full rounded-full transition-[width] ${tooTired ? "bg-red-400" : "bg-amber-300"}`}
                    style={{ width: `${(energy / MAX_ENERGY) * 100}%` }}
                  />
                </div>
              </StatBox>
              <StatBox label="Stash" sub={`${acorns * SCORING.acorn + goldens * SCORING.golden} pts of acorns`}>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <AcornGlyph size={20} />
                    {acorns}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <AcornGlyph golden size={20} />
                    {goldens}
                  </span>
                </div>
              </StatBox>
              <StatBox label="Senses" sub="Each lasts the whole run">
                <div className="flex items-center gap-3 text-xl">
                  <span className="inline-flex items-center gap-1">
                    <Wind className="size-4 text-amber-200" aria-hidden />
                    <span className="sr-only">Sniffs left</span>
                    {sniffsLeft}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Ear className="size-4 text-amber-200" aria-hidden />
                    <span className="sr-only">Listens left</span>
                    {listensLeft}
                  </span>
                </div>
              </StatBox>
            </div>
          </div>

          <div className={`mt-4 rounded-xl border p-4 ${messageClass}`} aria-live="polite" aria-atomic="true">
            <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-amber-100/60">
              {message.tone === "good" ? <Sparkles className="size-3.5" aria-hidden /> : null}
              {message.kicker}
            </p>
            <h3 className="display-font mt-1.5 text-xl font-semibold text-amber-50">{message.title}</h3>
            <p className="mt-1.5 text-sm leading-6 text-amber-100/80">{message.detail}</p>
          </div>

          <p className="mt-3 text-sm leading-6 text-amber-100/60">
            Keyboard: 1, 2, 3 or the arrow keys dig down-left, down and down-right. S sniffs, L
            listens, E eats an acorn. Rocks can&apos;t be dug, and you can see them two rows ahead.
            {tooTired && acorns > 0 ? " You're too tired to dig, so eat an acorn first." : ""}
          </p>
        </div>

        <aside className="w-full space-y-4 xl:max-w-sm">
          <div className="hidden sm:block">
            <GameScores score={formatScore(completed?.score ?? score)} stats={scoreStats} />
          </div>
          <LazyScorePanel {...scorePanelProps} />
        </aside>
      </div>
    </div>
  );
}
