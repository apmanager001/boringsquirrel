import { ogContentType, ogSize, renderGameShareCard } from "@/lib/og";
import { getGameBySlug } from "@/lib/site";

const game = getGameBySlug("word-search")!;

export const alt = `${game.name}: ${game.description}`;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return renderGameShareCard(game);
}
