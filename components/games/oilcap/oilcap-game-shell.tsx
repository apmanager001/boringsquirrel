"use client";

import dynamic from "next/dynamic";

const OilcapGame = dynamic(
  () =>
    import("@/components/games/oilcap/oilcap-game").then(
      (module) => module.OilcapGame,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="card-surface flex min-h-[28rem] items-center justify-center rounded-2xl p-8 text-sm text-base-content/60"
        role="status"
      >
        Loading Oilcap…
      </div>
    ),
  },
);

export function OilcapGameShell() {
  return <OilcapGame />;
}
