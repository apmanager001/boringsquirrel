"use client";

import dynamic from "next/dynamic";
import type { PuzzlePlayMode } from "@/lib/games/daily";

const StashFinderGame = dynamic(
  () =>
    import("@/components/games/stash-finder/stash-finder-game").then(
      (module) => module.StashFinderGame,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="card-surface rounded-2xl p-4 sm:p-6">
        <div className="flex min-h-[32rem] items-center justify-center rounded-2xl bg-[#1d130c] p-8 text-center text-amber-50">
          <div className="max-w-md space-y-2">
            <p className="text-xs uppercase tracking-[0.24em] text-amber-100/60">Loading burrow</p>
            <p className="display-font text-2xl font-semibold">Sniffing out the first chamber…</p>
          </div>
        </div>
      </div>
    ),
  },
);

type StashFinderGameShellProps = {
  mode?: PuzzlePlayMode;
  dayKey?: string | null;
};

export function StashFinderGameShell({ mode = "classic", dayKey = null }: StashFinderGameShellProps) {
  // Remount when switching between free dig and a daily burrow.
  return <StashFinderGame key={`${mode}:${dayKey ?? ""}`} mode={mode} dayKey={dayKey} />;
}
