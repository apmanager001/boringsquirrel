"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, useTransition } from "react";
import { BadgeCheck, LoaderCircle, MailCheck, Trophy, X } from "lucide-react";
import { useStableAuthSession } from "@/components/auth/use-stable-auth-session";
import { formatDailyPuzzleDate, parseScoreKey } from "@/lib/games/daily";
import {
  forgetPendingScore,
  parsePendingScores,
  readPendingScoresSnapshot,
  subscribePendingScores,
  type PendingScore,
} from "@/lib/games/pending-scores";
import { formatGameScoreDetails } from "@/lib/games/score-formatting";
import { getGameBySlug } from "@/lib/site";

// After a signed-out player logs in or registers, offer to save the runs they
// finished before (see lib/games/pending-scores.ts). Shown on every page, so
// it works wherever login, registration or email verification sends them.

function describeEntry(entry: PendingScore) {
  const name = getGameBySlug(entry.gameSlug)?.name ?? "Game";
  const scope = parseScoreKey(entry.scoreKey);

  return scope.mode === "daily" && scope.dayKey
    ? `Daily ${name} · ${formatDailyPuzzleDate(scope.dayKey)}`
    : name;
}

export function PendingScoresPrompt() {
  const { session } = useStableAuthSession();
  const raw = useSyncExternalStore(
    subscribePendingScores,
    readPendingScoresSnapshot,
    () => null,
  );
  const entries = parsePendingScores(raw);
  const [hidden, setHidden] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const user = session?.user;

  if (!user || hidden || (entries.length === 0 && !message)) {
    return null;
  }

  const verified = user.emailVerified === true;

  function save(entry: PendingScore) {
    const id = `${entry.gameSlug}|${entry.scoreKey}`;
    setSavingId(id);
    setMessage(null);

    startTransition(async () => {
      try {
        const response = await fetch(`/api/games/${entry.gameSlug}/scores`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            score: entry.score,
            scoreKey: entry.scoreKey,
            details: entry.details,
          }),
        });
        const data = (await response.json().catch(() => ({}))) as {
          message?: string | null;
        };

        // Saved, or a run the server will never take (already beaten, bad
        // data): either way there's nothing left to offer.
        if (response.ok || response.status === 400 || response.status === 404) {
          forgetPendingScore(entry);
        }

        setMessage(
          data.message ??
            (response.ok ? "Score saved." : "Could not save this score."),
        );
      } catch {
        setMessage("Could not save this score right now.");
      } finally {
        setSavingId(null);
      }
    });
  }

  return (
    <aside
      aria-label="Unsaved scores"
      className="fixed inset-x-3 bottom-[5.5rem] z-[60] sm:left-auto sm:right-4 sm:w-[24rem] lg:bottom-6"
    >
      <div className="rounded-2xl border border-base-content/15 bg-base-100 p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Trophy className="size-5 text-primary" />
            <p className="font-semibold">
              {entries.length === 0
                ? "Scores"
                : entries.length === 1
                  ? "You have an unsaved score"
                  : `You have ${entries.length} unsaved scores`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHidden(true)}
            className="btn btn-ghost btn-circle btn-sm"
            aria-label="Hide for now"
          >
            <X className="size-4" />
          </button>
        </div>

        {entries.length > 0 ? (
          <p className="mt-1 text-sm leading-6 text-base-content/70">
            {verified
              ? "You finished these before signing in. Save them to the leaderboard?"
              : "Verify your email to save the runs you finished before signing in."}
          </p>
        ) : null}

        <ul className="mt-3 space-y-2">
          {entries.map((entry) => {
            const id = `${entry.gameSlug}|${entry.scoreKey}`;
            const detailText = formatGameScoreDetails(
              entry.gameSlug,
              entry.details,
            );

            return (
              <li
                key={id}
                className="rounded-xl border border-base-content/12 bg-surface/60 p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={entry.path}
                      className="text-sm font-semibold hover:text-primary"
                    >
                      {describeEntry(entry)}
                    </Link>
                    {detailText ? (
                      <p className="mt-0.5 text-xs leading-5 text-base-content/60">
                        {detailText}
                      </p>
                    ) : null}
                  </div>
                  <span className="display-font text-xl font-semibold">
                    {entry.score}
                  </span>
                </div>
                <div className="mt-2 flex gap-2">
                  {verified ? (
                    <button
                      type="button"
                      onClick={() => save(entry)}
                      disabled={savingId !== null}
                      className="btn btn-primary btn-sm flex-1"
                    >
                      {savingId === id ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : (
                        <BadgeCheck className="size-4" />
                      )}
                      {savingId === id ? "Saving..." : "Save score"}
                    </button>
                  ) : (
                    <Link href="/settings" className="btn btn-secondary btn-sm flex-1">
                      <MailCheck className="size-4" />
                      Verify email
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => forgetPendingScore(entry)}
                    disabled={savingId === id}
                    className="btn btn-ghost btn-sm"
                  >
                    Discard
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        {message ? (
          <p
            role="status"
            className="mt-3 rounded-xl bg-base-200/70 px-3 py-2 text-sm leading-6 text-base-content/80"
          >
            {message}
          </p>
        ) : null}
      </div>
    </aside>
  );
}
