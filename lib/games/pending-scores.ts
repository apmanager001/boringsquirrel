// Scores finished by a signed-out (or unverified) player, kept in localStorage
// so they can be saved once the player logs in, registers or verifies their
// email. PendingScoresPrompt (root layout) offers to save them.
//
// Client-only: every function is a no-op on the server.

import type { GameScoreDetails, SupportedScoreGameSlug } from "@/lib/game-scores";
import { CLASSIC_SCORE_KEY } from "@/lib/games/daily";

export type PendingScore = {
  gameSlug: SupportedScoreGameSlug;
  scoreKey: string;
  score: number;
  details: GameScoreDetails;
  /** Page to go back to, e.g. the daily board the run was on. */
  path: string;
  savedAt: number;
};

const STORAGE_KEY = "bs-pending-scores";
const CHANGE_EVENT = "bs-pending-scores-change";
/** Long enough to wait for a verification email. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function entryId(entry: Pick<PendingScore, "gameSlug" | "scoreKey">) {
  return `${entry.gameSlug}|${entry.scoreKey}`;
}

function isPendingScore(value: unknown): value is PendingScore {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<PendingScore>;

  return (
    typeof entry.gameSlug === "string" &&
    typeof entry.scoreKey === "string" &&
    typeof entry.score === "number" &&
    typeof entry.path === "string" &&
    typeof entry.savedAt === "number" &&
    Boolean(entry.details) &&
    typeof entry.details === "object"
  );
}

/** The raw stored string, so React can compare snapshots cheaply. */
export function readPendingScoresSnapshot(): string | null {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function parsePendingScores(raw: string | null): PendingScore[] {
  if (!raw) return [];

  try {
    const list = JSON.parse(raw) as unknown;
    const now = Date.now();

    return Array.isArray(list)
      ? list.filter(
          (entry): entry is PendingScore =>
            isPendingScore(entry) && now - entry.savedAt < MAX_AGE_MS,
        )
      : [];
  } catch {
    return [];
  }
}

function writePendingScores(list: PendingScore[]) {
  try {
    if (list.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage can be unavailable (private mode); nothing to keep then.
  }
}

/**
 * Keep a finished run for later. One entry per game and score scope: a
 * classic run replaces a lower one, a daily run keeps the first (daily
 * puzzles count one run).
 */
export function rememberPendingScore(entry: Omit<PendingScore, "savedAt">) {
  if (typeof window === "undefined" || entry.score <= 0) return;

  const list = parsePendingScores(readPendingScoresSnapshot());
  const id = entryId(entry);
  const existing = list.find((item) => entryId(item) === id);

  if (existing) {
    const isDaily = entry.scoreKey !== CLASSIC_SCORE_KEY;
    if (isDaily || existing.score >= entry.score) return;
  }

  writePendingScores([
    ...list.filter((item) => entryId(item) !== id),
    { ...entry, savedAt: Date.now() },
  ]);
}

export function forgetPendingScore(
  entry: Pick<PendingScore, "gameSlug" | "scoreKey">,
) {
  if (typeof window === "undefined") return;

  const list = parsePendingScores(readPendingScoresSnapshot());
  const id = entryId(entry);

  if (list.some((item) => entryId(item) === id)) {
    writePendingScores(list.filter((item) => entryId(item) !== id));
  }
}

export function subscribePendingScores(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
