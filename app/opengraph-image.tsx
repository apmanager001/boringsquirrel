import { ogContentType, ogSize, renderShareCard } from "@/lib/og";
import { siteConfig } from "@/lib/site";

export const alt = `${siteConfig.name}: free browser games and daily puzzles`;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return renderShareCard({
    kicker: "Free browser games",
    title: "Small games, daily puzzles and real leaderboards.",
    subtitle: "Play Sudoku, Nutcracker, KitSwitch, Word Search, AcornSweeper, Oilcap and more in your browser.",
  });
}
