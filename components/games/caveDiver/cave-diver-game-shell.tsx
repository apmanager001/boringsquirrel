"use client";

import dynamic from "next/dynamic";

const CaveDiverGame = dynamic(
  () =>
    import("@/components/games/caveDiver/cave-diver-game").then(
      (module) => module.CaveDiverGame,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="card-surface rounded-2xl p-4 sm:p-6">
        <div className="flex min-h-[36rem] items-center justify-center rounded-2xl border border-base-content/15 bg-surface/35 p-8 text-center">
          <div className="max-w-md space-y-3">
            <p className="section-kicker before:hidden">Loading dive</p>
            <h2 className="display-font text-3xl font-semibold">
              Scouting the next chamber
            </h2>
            <p className="text-sm leading-7 text-base-content/78">
              Building a fresh branching cave so the diver has a new set of
              route choices to read.
            </p>
          </div>
        </div>
      </div>
    ),
  },
);

export function CaveDiverGameShell() {
  return <CaveDiverGame />;
}