"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import {
  CheckCircle2,
  Droplets,
  RotateCcw,
  ShieldAlert,
  Undo2,
} from "lucide-react";
import { GameOverModal } from "@/components/games/game-over-modal";
import { ScorePanel, type ScorePanelProps } from "@/components/games/score-panel";
import { PipeGlyph } from "@/components/games/oilcap/pipe-glyph";
import {
  COLS,
  FLOW_STEP_MS,
  MAX_PLACEMENTS,
  ROWS,
  SCORING,
  START_ROW,
  analyzeBoard,
  cellKey,
  createRun,
  flowDurationMs,
  pieceDetails,
  placeSelectedPiece,
  scoreBreakdown,
  scoreRun,
  undoRun,
  type Direction,
  type RunState,
} from "@/lib/games/oilcap";

const directionWords: Record<Direction, string> = {
  up: "up",
  right: "right",
  down: "down",
  left: "left",
};

function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

function listWords(words: string[]) {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

export function OilcapGame() {
  const [run, setRun] = useState<RunState>(() => createRun());
  const [cursor, setCursor] = useState({ row: START_ROW, col: 0 });
  const [announcement, setAnnouncement] = useState({ id: 0, text: "" });
  const cellRefs = useRef<Array<Array<HTMLButtonElement | null>>>(
    Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
  );
  const queueRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const reducedMotion = usePrefersReducedMotion();

  const analysis = useMemo(
    () => analyzeBoard(run.board, run.targetRow),
    [run.board, run.targetRow],
  );
  const score = scoreRun(analysis, run.placementsRemaining);
  const breakdown = scoreBreakdown(analysis, run.placementsRemaining);
  const building = run.phase === "building";
  const showFlow = run.phase !== "building";
  const selectedPiece = run.queue[run.selectedQueueIndex];
  const leaksByCell = useMemo(() => {
    const map = new Map<string, Direction[]>();
    for (const leak of analysis.leaks) {
      const key = cellKey(leak.row, leak.col);
      map.set(key, [...(map.get(key) ?? []), leak.direction]);
    }
    return map;
  }, [analysis.leaks]);

  const announce = useCallback((text: string) => {
    setAnnouncement((current) => ({ id: current.id + 1, text }));
  }, []);

  // The valve is open: let the oil animation play, then score the delivery.
  useEffect(() => {
    if (run.phase !== "flowing") return;

    const runId = run.id;
    const finalScore = scoreRun(analysis, run.placementsRemaining);
    const timer = window.setTimeout(
      () => {
        setRun((current) =>
          current.id === runId && current.phase === "flowing"
            ? { ...current, phase: "done" }
            : current,
        );
        announce(
          analysis.goalConnected
            ? `Cap sealed. Final score ${finalScore}.`
            : "Out of moves. The oil never reached the cap, so this delivery scores 0.",
        );
      },
      reducedMotion ? 0 : flowDurationMs(analysis),
    );

    return () => window.clearTimeout(timer);
  }, [analysis, announce, reducedMotion, run.id, run.phase, run.placementsRemaining]);

  function describeCell(row: number, col: number) {
    const piece = run.board[row][col];
    const parts = [`Row ${row + 1}, column ${col + 1}`];

    if (piece) {
      parts.push(pieceDetails[piece].label);
      const onRoute = analysis.flow.has(cellKey(row, col));
      parts.push(onRoute ? "connected to the oil" : "not connected");
      const leaks = leaksByCell.get(cellKey(row, col));
      if (leaks?.length) {
        parts.push(`leaking ${listWords(leaks.map((d) => directionWords[d]))}`);
      }
    } else {
      parts.push("empty");
    }

    if (row === START_ROW && col === 0) parts.push("oil enters from the left");
    if (row === run.targetRow && col === COLS - 1) parts.push("cap is to the right");

    return parts.join(", ");
  }

  function focusCell(row: number, col: number) {
    setCursor({ row, col });
    cellRefs.current[row]?.[col]?.focus();
  }

  function selectQueue(index: number, focus = false) {
    if (!building || index < 0 || index >= run.queue.length) return;

    setRun((current) => ({ ...current, selectedQueueIndex: index }));
    if (focus) queueRefs.current[index]?.focus();
    announce(`Selected ${pieceDetails[run.queue[index]!].label}.`);
  }

  function placeAt(row: number, col: number) {
    setCursor({ row, col });

    if (!building) return;

    if (run.board[row][col]) {
      announce(`Row ${row + 1}, column ${col + 1} already has a pipe.`);
      return;
    }

    const next = placeSelectedPiece(run, row, col);
    if (!next) return;

    const placed = pieceDetails[run.queue[run.selectedQueueIndex]!].label;
    const nextAnalysis = analyzeBoard(next.board, next.targetRow);
    const onRoute = nextAnalysis.flow.has(cellKey(row, col));
    const messages = [
      `${placed} placed at row ${row + 1}, column ${col + 1}.`,
      onRoute ? "Connected to the oil." : "Not connected to the oil.",
    ];

    if (next.phase === "flowing") {
      messages.push("Out of moves. The valve is opening.");
    } else {
      if (nextAnalysis.goalConnected && !analysis.goalConnected) {
        messages.push(
          `The route reaches the cap. Open the valve with V to score ${scoreRun(nextAnalysis, next.placementsRemaining)}, or keep building.`,
        );
      }
      messages.push(`${next.placementsRemaining} moves left.`);
      messages.push(`Next pipe: ${pieceDetails[next.queue[next.selectedQueueIndex]!].label}.`);
    }

    setRun(next);
    announce(messages.join(" "));
  }

  function undo() {
    const previous = undoRun(run);
    if (!previous) return;

    setRun(previous);
    announce(`Move undone. ${previous.placementsRemaining} moves left.`);
  }

  function openValve() {
    if (!building || !analysis.goalConnected) return;

    setRun((current) => ({ ...current, phase: "flowing" }));
    announce("Valve open. Oil is flowing.");
  }

  function newDelivery() {
    const next = createRun();
    setRun(next);
    setCursor({ row: START_ROW, col: 0 });
    announce(
      `New delivery. Connect the oil on row ${START_ROW + 1} to the cap on row ${next.targetRow + 1}. ${MAX_PLACEMENTS} moves.`,
    );
  }

  // Game-wide shortcuts, active while focus is anywhere inside the game.
  function handleShortcuts(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if ((event.target as HTMLElement).closest("input, textarea, select")) return;

    const key = event.key.toLowerCase();

    if (["1", "2", "3"].includes(key)) {
      event.preventDefault();
      selectQueue(Number(key) - 1);
    } else if (key === "u") {
      event.preventDefault();
      undo();
    } else if (key === "v") {
      event.preventDefault();
      openValve();
    }
  }

  function handleGridKeys(event: KeyboardEvent<HTMLDivElement>) {
    const { row, col } = cursor;
    const moves: Record<string, [number, number]> = {
      ArrowUp: [Math.max(0, row - 1), col],
      ArrowDown: [Math.min(ROWS - 1, row + 1), col],
      ArrowLeft: [row, Math.max(0, col - 1)],
      ArrowRight: [row, Math.min(COLS - 1, col + 1)],
      Home: [row, 0],
      End: [row, COLS - 1],
    };
    const target = moves[event.key];

    if (target) {
      event.preventDefault();
      focusCell(target[0], target[1]);
    }
  }

  function handleQueueKeys(event: KeyboardEvent<HTMLDivElement>) {
    const step =
      event.key === "ArrowDown" || event.key === "ArrowRight"
        ? 1
        : event.key === "ArrowUp" || event.key === "ArrowLeft"
          ? -1
          : 0;

    if (!step) return;

    event.preventDefault();
    const length = run.queue.length;
    selectQueue((run.selectedQueueIndex + step + length) % length, true);
  }

  const statusTitle =
    run.phase === "done"
      ? analysis.goalConnected
        ? "Cap sealed"
        : "Spill"
      : run.phase === "flowing"
        ? "Oil flowing"
        : analysis.goalConnected
          ? "Route connected"
          : "Build the route";
  const statusBody =
    run.phase === "done"
      ? analysis.goalConnected
        ? `Oil reached the cap through ${analysis.routeCount} pipes with ${analysis.leakCount} ${analysis.leakCount === 1 ? "leak" : "leaks"} and ${run.placementsRemaining} moves to spare.`
        : "You ran out of moves before the oil reached the cap, so this delivery scores 0."
      : run.phase === "flowing"
        ? "The valve is open. Watch where the oil goes."
        : analysis.goalConnected
          ? `Open the valve now to score ${score}, or spend moves plugging leaks first. Every move you keep is worth ${SCORING.perMoveLeft} points.`
          : `Connect the oil on row ${START_ROW + 1} to the cap on row ${run.targetRow + 1}. The delivery only scores if oil reaches the cap.`;

  const scoreStats = [
    { label: "Route", value: analysis.routeCount },
    { label: "Leaks", value: analysis.leakCount },
    { label: "Unconnected", value: analysis.wasteCount },
    { label: "Moves left", value: run.placementsRemaining },
  ];
  const scorePanelProps = {
    gameSlug: "oilcap",
    score,
    details: {
      goalConnected: analysis.goalConnected,
      usefulCount: analysis.routeCount,
      isolatedCount: analysis.wasteCount,
      leakCount: analysis.leakCount,
      matchedConnections: analysis.matchedConnections,
      placementsRemaining: run.placementsRemaining,
    },
    canSubmit: run.phase === "done" && analysis.goalConnected && score > 0,
  } satisfies ScorePanelProps;

  const goalFlowStart = (analysis.goalStep + 1) * FLOW_STEP_MS;

  return (
    <div className="card-surface rounded-2xl p-3 sm:p-6" onKeyDown={handleShortcuts}>
      <GameOverModal
        isComplete={run.phase === "done"}
        completionKey={run.id}
        title={statusTitle}
        description={statusBody}
        gameLabel="Oilcap"
        score={score}
        stats={scoreStats}
        scorePanelProps={scorePanelProps}
        restartLabel="New delivery"
        onRestart={newDelivery}
      />

      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {/* Alternating trailing space makes repeated messages re-announce. */}
        {announcement.text}
        {announcement.id % 2 ? " " : ""}
      </p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="display-font text-xl font-semibold sm:text-2xl">
                {statusTitle}
              </h2>
              <p className="text-sm text-base-content/65">
                <span className="font-semibold text-base-content tabular-nums">
                  {run.placementsRemaining}
                </span>{" "}
                of {MAX_PLACEMENTS} moves left · Cap on row {run.targetRow + 1}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={undo}
                disabled={!building || run.history.length === 0}
                className="btn btn-sm btn-ghost border border-base-content/12"
                aria-keyshortcuts="U"
              >
                <Undo2 className="size-4" />
                Undo
              </button>
              <button
                type="button"
                onClick={newDelivery}
                className="btn btn-sm btn-ghost border border-base-content/12"
              >
                <RotateCcw className="size-4" />
                New delivery
              </button>
              <button
                type="button"
                onClick={openValve}
                disabled={!building || !analysis.goalConnected}
                className="btn btn-sm btn-primary"
                aria-keyshortcuts="V"
              >
                <Droplets className="size-4" />
                Open valve
                {building && analysis.goalConnected ? ` · ${score}` : ""}
              </button>
            </div>
          </div>

          <div
            role="grid"
            aria-label={`Pipe board, ${ROWS} rows by ${COLS} columns`}
            aria-describedby="oilcap-help"
            onKeyDown={handleGridKeys}
            className="grid grid-cols-[minmax(0,0.55fr)_repeat(6,minmax(0,1fr))_minmax(0,0.55fr)] gap-1 sm:gap-1.5"
          >
            {Array.from({ length: ROWS }, (_, row) => (
              <div key={row} role="row" className="contents">
                <div aria-hidden="true" className="flex items-center justify-end">
                  {row === START_ROW ? (
                    <div className="relative w-full">
                      <PipeGlyph connectors={["right"]} filled className="w-full" />
                      <span className="absolute inset-x-0 -top-1 text-center text-[0.6rem] font-semibold uppercase text-base-content/55 sm:text-xs">
                        Oil
                      </span>
                    </div>
                  ) : null}
                </div>

                {Array.from({ length: COLS }, (_, col) => {
                  const piece = run.board[row][col];
                  const key = cellKey(row, col);
                  const flowCell = analysis.flow.get(key);
                  const leaks = leaksByCell.get(key) ?? [];
                  const isActive = cursor.row === row && cursor.col === col;
                  const isEntry = row === START_ROW && col === 0;
                  const isExit = row === run.targetRow && col === COLS - 1;

                  return (
                    <button
                      key={key}
                      ref={(node) => {
                        cellRefs.current[row]![col] = node;
                      }}
                      type="button"
                      role="gridcell"
                      tabIndex={isActive ? 0 : -1}
                      aria-label={describeCell(row, col)}
                      aria-disabled={!building || Boolean(piece)}
                      onClick={() => placeAt(row, col)}
                      onFocus={() => setCursor({ row, col })}
                      className={`group relative aspect-square rounded-md border transition-colors ${
                        piece
                          ? flowCell
                            ? "border-primary/30 bg-primary/5"
                            : "border-base-content/12 bg-base-200/60"
                          : building
                            ? "cursor-pointer border-dashed border-base-content/20 hover:border-primary/50 hover:bg-primary/5"
                            : "border-dashed border-base-content/12"
                      } ${isEntry || isExit ? "ring-1 ring-primary/40" : ""}`}
                    >
                      {piece ? (
                        <PipeGlyph
                          connectors={pieceDetails[piece].connectors}
                          flow={
                            showFlow && flowCell
                              ? { entry: flowCell.entry, startMs: flowCell.step * FLOW_STEP_MS }
                              : null
                          }
                          spills={showFlow ? leaks : []}
                          className="absolute inset-0 size-full p-[3%]"
                        />
                      ) : building && selectedPiece ? (
                        // Preview of the selected pipe on hover / keyboard focus.
                        <PipeGlyph
                          connectors={pieceDetails[selectedPiece].connectors}
                          className="absolute inset-0 size-full p-[3%] opacity-0 transition-opacity group-hover:opacity-35 group-focus-visible:opacity-35"
                        />
                      ) : null}

                      {!piece && (isEntry || isExit) ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 flex items-center justify-center text-[0.6rem] font-semibold uppercase text-primary/80 group-hover:opacity-0 group-focus-visible:opacity-0 sm:text-xs"
                        >
                          {isEntry ? "In" : "Out"}
                        </span>
                      ) : null}

                      {building
                        ? leaks.map((direction) => (
                            <span
                              key={direction}
                              aria-hidden="true"
                              className={`absolute size-2 rounded-full bg-error ring-2 ring-surface ${
                                {
                                  up: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2",
                                  right: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2",
                                  down: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2",
                                  left: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2",
                                }[direction]
                              }`}
                            />
                          ))
                        : null}
                    </button>
                  );
                })}

                <div aria-hidden="true" className="flex items-center justify-start">
                  {row === run.targetRow ? (
                    <div className="relative w-full">
                      <PipeGlyph
                        connectors={["left"]}
                        flow={
                          showFlow && analysis.goalConnected
                            ? { entry: "left", startMs: goalFlowStart }
                            : null
                        }
                        className="w-full"
                      />
                      <span className="absolute inset-x-0 -top-1 text-center text-[0.6rem] font-semibold uppercase text-base-content/55 sm:text-xs">
                        Cap
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <p id="oilcap-help" className="text-xs leading-5 text-base-content/55">
            Click or tap an empty square to place the selected pipe. Keyboard:
            arrow keys move, Enter places, 1–3 pick a pipe, U undoes, V opens
            the valve. Red dots mark open ends that will leak.
          </p>
        </div>

        <aside className="space-y-4">
          <section className="rounded-xl border border-base-content/10 p-4">
            <h3 className="text-sm font-semibold" id="oilcap-queue-label">
              Next pipe
            </h3>
            <div
              role="radiogroup"
              aria-labelledby="oilcap-queue-label"
              onKeyDown={handleQueueKeys}
              className="mt-3 grid grid-cols-3 gap-2 lg:grid-cols-1"
            >
              {run.queue.map((piece, index) => {
                const selected = index === run.selectedQueueIndex;

                return (
                  <button
                    key={`${piece}-${index}`}
                    ref={(node) => {
                      queueRefs.current[index] = node;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    disabled={!building}
                    onClick={() => selectQueue(index)}
                    aria-keyshortcuts={String(index + 1)}
                    className={`flex flex-col items-center gap-2 rounded-lg border p-2 text-center transition lg:flex-row lg:gap-3 lg:text-left ${
                      selected
                        ? "border-primary bg-primary/8 ring-1 ring-primary"
                        : "border-base-content/10 hover:border-base-content/25"
                    } disabled:opacity-60`}
                  >
                    <span className="relative flex size-12 shrink-0 items-center justify-center">
                      <PipeGlyph
                        connectors={pieceDetails[piece].connectors}
                        className="size-full"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -left-1 -top-1 flex size-4 items-center justify-center rounded bg-base-200 text-[0.6rem] font-semibold text-base-content/70"
                      >
                        {index + 1}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold leading-tight text-base-content lg:text-sm">
                        {pieceDetails[piece].label}
                      </span>
                      <span className="hidden text-xs leading-5 text-base-content/60 lg:block">
                        {pieceDetails[piece].note}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-base-content/10 p-4">
            <div className="flex items-center gap-2">
              {run.phase === "done" ? (
                analysis.goalConnected ? (
                  <CheckCircle2 className="size-5 text-success" aria-hidden />
                ) : (
                  <ShieldAlert className="size-5 text-error" aria-hidden />
                )
              ) : (
                <Droplets className="size-5 text-primary" aria-hidden />
              )}
              <h3 className="text-sm font-semibold">
                {run.phase === "done" ? "Final score" : "Score if sealed now"}
              </h3>
              <p className="ml-auto font-mono text-2xl font-semibold tabular-nums">
                {analysis.goalConnected ? score : "–"}
              </p>
            </div>
            <p className="mt-2 text-sm leading-6 text-base-content/65">{statusBody}</p>

            {analysis.goalConnected ? (
              <dl className="mt-3 divide-y divide-base-content/8 text-sm">
                {breakdown.map((line) => (
                  <div key={line.label} className="flex justify-between gap-3 py-1.5">
                    <dt className="text-base-content/65">{line.label}</dt>
                    <dd className="font-mono tabular-nums">
                      {line.value > 0 ? `+${line.value}` : line.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                {scoreStats.map((stat) => (
                  <div key={stat.label} className="rounded-lg bg-base-200 px-3 py-2">
                    <dt className="text-xs text-base-content/55">{stat.label}</dt>
                    <dd className="font-semibold tabular-nums">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <ScorePanel {...scorePanelProps} />
        </aside>
      </div>
    </div>
  );
}
