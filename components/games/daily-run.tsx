"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { CalendarCheck, RefreshCcw } from "lucide-react";
import { ScorePanel } from "@/components/games/score-panel";
import {
  buildGamePlayHref,
  createDailyScoreKey,
  formatDailyPuzzleDate,
} from "@/lib/games/daily";
import type {
  GameScoreDetails,
  SupportedScoreGameSlug,
} from "@/lib/game-scores";

// One scored run per daily puzzle. The first finished run is kept in
// localStorage; after that the daily board opens on a summary card (which can
// still save that run, e.g. after logging in), and any further run is
// practice. The server also keeps only the first saved daily score.

/** What a finished daily run leaves behind. */
export type DailyRunRecord = {
  score: number;
  /** False when the run ended without a saveable score (e.g. a lost board). */
  canSubmit: boolean;
  details: GameScoreDetails;
  /** One or two sentences describing how the run went. */
  summary: string;
};

const CHANGE_EVENT = "bs-daily-run-change";

function storageKey(gameSlug: string, dayKey: string) {
  return `bs-daily:${gameSlug}:${dayKey}`;
}

function readRaw(key: string | null, legacyKey: string | null) {
  if (!key) return null;

  try {
    return (
      window.localStorage.getItem(key) ??
      (legacyKey ? window.localStorage.getItem(legacyKey) : null)
    );
  } catch {
    return null;
  }
}

function parseRecord(raw: string | null): DailyRunRecord | null {
  if (!raw) return null;

  try {
    const value = JSON.parse(raw) as Partial<DailyRunRecord>;

    return {
      score: typeof value.score === "number" ? value.score : 0,
      canSubmit: value.canSubmit === true,
      details:
        value.details && typeof value.details === "object" ? value.details : {},
      summary: typeof value.summary === "string" ? value.summary : "",
    };
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

type UseDailyRunOptions = {
  gameSlug: SupportedScoreGameSlug;
  /** Set only in daily mode. */
  dayKey: string | null;
  /** An older storage key that also counts as a finished run. */
  legacyStorageKey?: string | null;
};

export function useDailyRun({
  gameSlug,
  dayKey,
  legacyStorageKey = null,
}: UseDailyRunOptions) {
  const key = dayKey ? storageKey(gameSlug, dayKey) : null;
  const legacyKey = dayKey ? legacyStorageKey : null;
  // Server render (and hydration) sees no record; the stored one is read after.
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(key, legacyKey),
    () => null,
  );
  const record = useMemo(() => parseRecord(raw), [raw]);
  const [practice, setPractice] = useState(false);
  const [finishedHere, setFinishedHere] = useState(false);

  /** Call when a daily run ends. Only the first, non-practice run is kept. */
  const recordRun = useCallback(
    (run: DailyRunRecord) => {
      if (!key || practice) return;

      // The run that just ended stays on screen; the lock applies next visit.
      setFinishedHere(true);

      if (readRaw(key, legacyKey)) return;

      try {
        window.localStorage.setItem(key, JSON.stringify(run));
        window.dispatchEvent(new Event(CHANGE_EVENT));
      } catch {
        // Storage can be unavailable (private mode); the run still counts.
      }
    },
    [key, legacyKey, practice],
  );

  /** Later runs of the daily board can't be saved. */
  const startPractice = useCallback(() => {
    if (key) setPractice(true);
  }, [key]);

  return {
    /** The earlier finished run, if this daily puzzle was already played. */
    record,
    /** Show the summary card instead of the board. */
    locked: Boolean(record) && !practice && !finishedHere,
    practice: Boolean(key) && practice,
    recordRun,
    startPractice,
  };
}

/** Note for the score panel during a practice run. */
export const DAILY_PRACTICE_NOTE =
  "This is a practice run. Daily puzzles count your first finished run only.";

type DailyRunCardProps = {
  gameSlug: SupportedScoreGameSlug;
  gameName: string;
  dayKey: string;
  record: DailyRunRecord;
  freePlayLabel: string;
  onPractice: () => void;
};

export function DailyRunCard({
  gameSlug,
  gameName,
  dayKey,
  record,
  freePlayLabel,
  onPractice,
}: DailyRunCardProps) {
  const dailyLabel = formatDailyPuzzleDate(dayKey);

  return (
    <div className="card-surface rounded-2xl p-6 sm:p-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start">
        <div>
          <p className="section-kicker before:w-6">Daily · {dailyLabel}</p>
          <div className="mt-3 flex items-start gap-3">
            <CalendarCheck className="mt-1 size-7 shrink-0 text-primary" />
            <h2 className="display-font text-3xl font-semibold">
              You&apos;ve already played today&apos;s {gameName}.
            </h2>
          </div>
          {record.summary ? (
            <p className="mt-4 max-w-2xl leading-7 text-base-content/80">
              {record.summary}
            </p>
          ) : null}
          <p className="mt-3 max-w-2xl text-sm leading-7 text-base-content/65">
            Everyone gets one scored run at each daily puzzle. A new one opens
            at midnight UTC. You can play this one again for practice, but
            practice runs can&apos;t be saved.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={buildGamePlayHref(gameSlug)} className="btn btn-primary">
              {freePlayLabel}
            </Link>
            <button type="button" className="btn btn-ghost" onClick={onPractice}>
              <RefreshCcw className="size-4" />
              Play again (practice)
            </button>
          </div>
        </div>

        <ScorePanel
          gameSlug={gameSlug}
          score={record.score}
          details={record.details}
          canSubmit={record.canSubmit}
          scoreKey={createDailyScoreKey(dayKey)}
          callbackPath={buildGamePlayHref(gameSlug, { mode: "daily", dayKey })}
          scopeLabel={`the ${dailyLabel} ${gameName} puzzle`}
          submitNote={`This daily run ended without a score to save.`}
        />
      </div>
    </div>
  );
}
