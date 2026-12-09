"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { RefreshCcw, Shuffle } from "lucide-react";
import {
  DAILY_PRACTICE_NOTE,
  DailyRunCard,
  useDailyRun,
} from "@/components/games/daily-run";
import { GameOverModal } from "@/components/games/game-over-modal";
import { LazyScorePanel } from "@/components/games/lazy-score-panel";
import type { ScorePanelProps } from "@/components/games/score-panel";
import GameScores from "@/components/games/gameScores";
import {
  buildGamePlayHref,
  createDailyScoreKey,
  formatDailyPuzzleDate,
  type PuzzlePlayMode,
} from "@/lib/games/daily";
import {
  WAFFLE_MAX_SWAPS,
  calculateWaffleScore,
  cloneWaffleGrid,
  countCompletedWaffleWords,
  countCorrectWaffleTiles,
  createDailyWafflePuzzle,
  createWafflePuzzle,
  formatWaffleTime,
  getWaffleTileStatuses,
  isWaffleFillablePosition,
  isWaffleSolved,
  readWaffleColumnWord,
  readWaffleRowWord,
  swapWaffleLetters,
  type WafflePosition,
  type WafflePuzzle,
} from "@/lib/games/waffle";
import { getGameBySlug } from "@/lib/site";

const scoreHook = getGameBySlug("waffle")?.scoreHook;

const tileStatusWords = {
  correct: "correct",
  present: "in the wrong spot",
  absent: "not needed here",
  blank: "",
} as const;

type WaffleGameProps = {
  initialPuzzle: WafflePuzzle;
  mode?: PuzzlePlayMode;
  dayKey?: string | null;
};

type WaffleStatus = "playing" | "won" | "lost";

function getWaffleCellClassName(
  status: "correct" | "present" | "absent" | "blank",
) {
  if (status === "correct") {
    return "border-success bg-success text-success-content";
  }

  if (status === "present") {
    return "border-accent bg-accent text-accent-content";
  }

  if (status === "blank") {
    return "border-base-content/15 bg-surface text-base-content/50";
  }

  return "border-base-content/15 bg-base-200 text-base-content hover:border-base-content/35";
}

export function WaffleGame({
  initialPuzzle,
  mode = "classic",
  dayKey,
}: WaffleGameProps) {
  const [runId, setRunId] = useState(0);
  const [puzzle, setPuzzle] = useState(initialPuzzle);
  const [grid, setGrid] = useState(() =>
    cloneWaffleGrid(initialPuzzle.startGrid),
  );
  const [selectedCell, setSelectedCell] = useState<WafflePosition | null>(null);
  const [swapsUsed, setSwapsUsed] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [status, setStatus] = useState<WaffleStatus>("playing");
  const [feedback, setFeedback] = useState<string | null>(
    "Select one tile, then another tile to swap them.",
  );
  const [score, setScore] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const isDailyMode = mode === "daily" && Boolean(dayKey);
  const dailyLabel =
    isDailyMode && dayKey ? formatDailyPuzzleDate(dayKey) : null;
  const daily = useDailyRun({
    gameSlug: "waffle",
    dayKey: isDailyMode ? (dayKey ?? null) : null,
  });

  useEffect(() => {
    if (status !== "playing") {
      return;
    }

    const intervalId = window.setInterval(() => {
      setElapsedSeconds((current) => current + 1);
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [status, puzzle.startGrid]);

  function resetGame() {
    // Any run after the first on a daily board is practice.
    if (isDailyMode) {
      daily.startPractice();
    }

    startTransition(() => {
      setRunId((current) => current + 1);
      const nextPuzzle =
        isDailyMode && dayKey
          ? createDailyWafflePuzzle(dayKey)
          : createWafflePuzzle();

      setPuzzle(nextPuzzle);
      setGrid(cloneWaffleGrid(nextPuzzle.startGrid));
      setSelectedCell(null);
      setSwapsUsed(0);
      setElapsedSeconds(0);
      setStatus("playing");
      setFeedback("Select one tile, then another tile to swap them.");
      setScore(null);
    });
  }

  function handleCellSelection(row: number, col: number) {
    if (status !== "playing" || !isWaffleFillablePosition(row, col)) {
      return;
    }

    if (!selectedCell) {
      setSelectedCell({ row, col });
      setFeedback(
        `${(grid[row]?.[col] ?? "").toUpperCase()} selected. Pick a second tile to swap with.`,
      );
      return;
    }

    if (selectedCell.row === row && selectedCell.col === col) {
      setSelectedCell(null);
      setFeedback("Selection cleared. Pick any tile to start the swap.");
      return;
    }

    if (grid[selectedCell.row]?.[selectedCell.col] === grid[row]?.[col]) {
      setSelectedCell(null);
      setFeedback("Those tiles already match. Pick a different letter pair.");
      return;
    }

    const nextGrid = swapWaffleLetters(grid, selectedCell, { row, col });
    const nextSwapsUsed = swapsUsed + 1;
    const solved = isWaffleSolved(nextGrid, puzzle.solutionGrid);

    setGrid(nextGrid);
    setSelectedCell(null);
    setSwapsUsed(nextSwapsUsed);

    if (solved) {
      const nextScore = calculateWaffleScore({
        elapsedSeconds,
        swapsUsed: nextSwapsUsed,
      });

      const swapsLeft = Math.max(0, WAFFLE_MAX_SWAPS - nextSwapsUsed);

      setStatus("won");
      setScore(nextScore);
      daily.recordRun({
        score: nextScore,
        canSubmit: true,
        details: {
          swapsRemaining: swapsLeft,
          elapsedSeconds,
          completedWords: 6,
        },
        summary: `You solved the board in ${formatWaffleTime(elapsedSeconds)} with ${swapsLeft} swap${
          swapsLeft === 1 ? "" : "s"
        } left, for ${nextScore} points.`,
      });
      setFeedback(
        `Board solved with ${Math.max(0, WAFFLE_MAX_SWAPS - nextSwapsUsed)} swap${
          WAFFLE_MAX_SWAPS - nextSwapsUsed === 1 ? "" : "s"
        } left.`,
      );
      return;
    }

    if (nextSwapsUsed >= puzzle.maxSwaps) {
      const wordsInPlace = countCompletedWaffleWords(
        nextGrid,
        puzzle.horizontalWords,
        puzzle.verticalWords,
      );

      setStatus("lost");
      daily.recordRun({
        score: 0,
        canSubmit: false,
        details: {},
        summary: `You ran out of swaps with ${wordsInPlace} of 6 words in place.`,
      });
      setFeedback("Swap budget spent. Start a new board to keep climbing.");
      return;
    }

    const firstLetter = (grid[selectedCell.row]?.[selectedCell.col] ?? "").toUpperCase();
    const secondLetter = (grid[row]?.[col] ?? "").toUpperCase();
    setFeedback(
      `Swapped ${firstLetter} and ${secondLetter}. ${Math.max(0, puzzle.maxSwaps - nextSwapsUsed)} swaps left.`,
    );
  }

  const tileStatuses = useMemo(
    () => getWaffleTileStatuses(grid, puzzle.solutionGrid),
    [grid, puzzle.solutionGrid],
  );
  const rowWords = useMemo(
    () => [0, 2, 4].map((row) => readWaffleRowWord(grid, row).toUpperCase()),
    [grid],
  );
  const columnWords = useMemo(
    () => [0, 2, 4].map((col) => readWaffleColumnWord(grid, col).toUpperCase()),
    [grid],
  );
  const completedWords = useMemo(
    () =>
      countCompletedWaffleWords(
        grid,
        puzzle.horizontalWords,
        puzzle.verticalWords,
      ),
    [grid, puzzle.horizontalWords, puzzle.verticalWords],
  );
  const correctTiles = useMemo(
    () => countCorrectWaffleTiles(grid, puzzle.solutionGrid),
    [grid, puzzle.solutionGrid],
  );
  const scorePreview = useMemo(
    () => calculateWaffleScore({ elapsedSeconds, swapsUsed }),
    [elapsedSeconds, swapsUsed],
  );
  const scoreStats = useMemo(
    () => [
      {
        label: "Time",
        value: formatWaffleTime(elapsedSeconds),
      },
      {
        label: "Swaps left",
        value: Math.max(0, puzzle.maxSwaps - swapsUsed),
      },
      {
        label: "Words",
        value: `${completedWords}/6`,
      },
      {
        label: "Correct tiles",
        value: `${correctTiles}/21`,
      },
    ],
    [completedWords, correctTiles, elapsedSeconds, puzzle.maxSwaps, swapsUsed],
  );
  const statusTitle =
    status === "won"
      ? "Crossword locked"
      : status === "lost"
        ? "Budget spent"
        : isDailyMode
          ? "Daily board"
          : "Swap phase";
  const statusBody =
    status === "won"
      ? isDailyMode && dailyLabel
        ? `The shared ${dailyLabel} board is solved. ${scoreHook ?? ""}`
        : `Six crossing words are now in place. ${scoreHook ?? ""}`
      : status === "lost"
        ? isDailyMode && dailyLabel
          ? `This ${dailyLabel} daily board used all fifteen swaps before the full grid clicked together.`
          : "This run used all fifteen swaps before the full grid clicked together."
        : isDailyMode && dailyLabel
          ? `Everyone gets the same ${dailyLabel} crossings. Green letters are in the right spot. Gold letters belong somewhere else in that word. Gray letters aren't needed in that word.`
          : "Green letters are in the right spot. Gold letters belong somewhere else in that word. Gray letters aren't needed in that word.";
  const scorePanelProps = {
    gameSlug: "waffle",
    score: score ?? 0,
    scoreKey: isDailyMode && dayKey ? createDailyScoreKey(dayKey) : undefined,
    callbackPath:
      isDailyMode && dayKey
        ? buildGamePlayHref("waffle", {
            mode: "daily",
            dayKey,
          })
        : undefined,
    scopeLabel:
      isDailyMode && dailyLabel ? `the ${dailyLabel} KitSwitch board` : undefined,
    details: {
      swapsRemaining: Math.max(0, WAFFLE_MAX_SWAPS - swapsUsed),
      elapsedSeconds,
      completedWords,
    },
    canSubmit: status === "won" && !daily.practice,
    submitNote: daily.practice ? DAILY_PRACTICE_NOTE : undefined,
  } satisfies ScorePanelProps;

  if (daily.locked && daily.record && dayKey) {
    return (
      <DailyRunCard
        gameSlug="waffle"
        gameName="KitSwitch"
        dayKey={dayKey}
        record={daily.record}
        freePlayLabel="Play a classic board"
        onPractice={daily.startPractice}
      />
    );
  }

  return (
    <div className="card-surface rounded-2xl p-4 sm:p-6">
      <GameOverModal
        isComplete={status === "won" || status === "lost"}
        completionKey={runId}
        title={statusTitle}
        description={statusBody}
        gameLabel="KitSwitch"
        score={score ?? scorePreview}
        stats={scoreStats}
        scorePanelProps={scorePanelProps}
        restartLabel={isDailyMode ? "Play again (practice)" : "New board"}
        onRestart={resetGame}
      />
      <div className="flex flex-col gap-6 xl:flex-row">
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="section-kicker">
                {isDailyMode ? "Daily puzzle" : "Free play"}
              </p>
              <h2 className="display-font text-2xl font-semibold">
                Untangle the crossings
              </h2>
              <p className="text-sm text-base-content/65">
                <span className="font-semibold tabular-nums text-base-content">
                  {Math.max(0, puzzle.maxSwaps - swapsUsed)}
                </span>{" "}
                of {puzzle.maxSwaps} swaps left
              </p>
            </div>

            <button
              type="button"
              onClick={resetGame}
              className="btn btn-ghost border border-base-content/12"
            >
              <RefreshCcw className="size-4" />
              {isPending
                ? isDailyMode
                  ? "Resetting..."
                  : "Mixing..."
                : isDailyMode
                  ? "Restart (practice)"
                  : "New board"}
            </button>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="rounded-2xl border border-base-content/15 bg-base-100/55 p-4">
              <p aria-live="polite" className="sr-only">
                {feedback}
              </p>
              <div
                role="group"
                aria-label="Letter grid. Select two tiles to swap them."
                className="mx-auto grid max-w-lg grid-cols-5 gap-2 sm:gap-3"
              >
                {Array.from({ length: 5 }, (_, row) =>
                  Array.from({ length: 5 }, (_, col) => {
                    if (!isWaffleFillablePosition(row, col)) {
                      return (
                        <div
                          key={`${row}-${col}`}
                          aria-hidden="true"
                          className="aspect-square"
                        />
                      );
                    }

                    const tileStatus = tileStatuses[row]![col]!;
                    const letter = grid[row]?.[col] ?? "";
                    const selected =
                      selectedCell?.row === row && selectedCell?.col === col;

                    return (
                      <button
                        key={`${row}-${col}`}
                        type="button"
                        onClick={() => handleCellSelection(row, col)}
                        aria-pressed={selected}
                        aria-label={`Row ${row + 1}, column ${col + 1}: ${letter.toUpperCase()}, ${tileStatusWords[tileStatus]}`}
                        disabled={status !== "playing"}
                        className={`flex aspect-square items-center justify-center rounded-xl border text-2xl font-semibold uppercase transition sm:text-3xl ${getWaffleCellClassName(
                          tileStatus,
                        )} ${selected ? "ring-3 ring-primary ring-offset-2 ring-offset-base-100" : ""} disabled:cursor-default`}
                      >
                        {grid[row]?.[col]}
                      </button>
                    );
                  }),
                )}
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <div className="rounded-xl bg-base-100/72 p-4">
                  <p className="text-xs uppercase tracking-[0.28em] text-base-content/42">
                    Rows
                  </p>
                  <div className="mt-3 space-y-2 font-semibold uppercase tracking-[0.18em] text-base-content/78">
                    {rowWords.map((word, index) => (
                      <p key={`row-${index}`}>{word}</p>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-base-100/72 p-4">
                  <p className="text-xs uppercase tracking-[0.28em] text-base-content/42">
                    Columns
                  </p>
                  <div className="mt-3 space-y-2 font-semibold uppercase tracking-[0.18em] text-base-content/78">
                    {columnWords.map((word, index) => (
                      <p key={`col-${index}`}>{word}</p>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-base-content/15 bg-surface/40 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="section-kicker before:w-4">Run status</p>
                  <h3 className="display-font text-2xl font-semibold">
                    {statusTitle}
                  </h3>
                </div>
                <Shuffle className="size-6 text-primary" />
              </div>

              <p className="mt-4 text-sm leading-7 text-base-content/78">
                {statusBody}
              </p>

              {feedback ? (
                <div className="mt-4 rounded-xl border border-base-content/15 bg-base-100/75 px-4 py-3 text-sm leading-7 text-base-content/75">
                  {feedback}
                </div>
              ) : null}

              <div className="mt-4 rounded-xl bg-base-100/72 p-4 text-sm leading-7 text-base-content/72">
                <p className="text-xs uppercase tracking-[0.3em] text-base-content/42">
                  Scoring note
                </p>
                <p className="mt-2">
                  {scoreHook ??
                    "Every swap left on the board becomes bonus room for the leaderboard."}
                </p>
              </div>
            </div>
          </div>
        </div>

        <aside className="w-full space-y-4 xl:max-w-sm">
          <GameScores score={score ?? scorePreview} stats={scoreStats} />
          <LazyScorePanel {...scorePanelProps} />
        </aside>
      </div>
    </div>
  );
}
