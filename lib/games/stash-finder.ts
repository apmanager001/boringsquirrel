import { createSeededRandom } from "@/lib/games/daily";

/**
 * Stash Finder: a squirrel digs down a grid burrow looking for buried acorns.
 * From its cell it can dig down-left, down or down-right. Cells hold acorns,
 * nothing, rock, or a hazard that ends the run. Sniffing shows what a cell
 * holds; listening tells you whether something dangerous is in it.
 *
 * Rows are generated from the seed, so a daily seed gives every player the
 * same burrow.
 */

export const SNIFFS_PER_RUN = 3;
export const LISTENS_PER_RUN = 3;
export const MAX_ENERGY = 10;
export const ENERGY_PER_ACORN = 3;

export const SCORING = {
  acorn: 10,
  golden: 50,
  /** Each chamber cleared pays this many points times the chamber number. */
  chamberPerLevel: 5,
} as const;

export type HazardKind = "snake" | "flood" | "cave-in" | "badger";

export const HAZARDS: Record<
  HazardKind,
  { name: string; sound: string; ending: string }
> = {
  snake: {
    name: "Snake den",
    sound: "a slow hiss",
    ending: "A snake was curled around that stash, and it was not sharing.",
  },
  flood: {
    name: "Flooded tunnel",
    sound: "dripping water",
    ending: "The tunnel opened into groundwater and the squirrel scrambled back up, soaked.",
  },
  "cave-in": {
    name: "Cave-in",
    sound: "creaking soil",
    ending: "The roof gave way. The squirrel got out, but the burrow is gone.",
  },
  badger: {
    name: "Badger sett",
    sound: "deep snoring",
    ending: "That tunnel led straight into a sleeping badger, who woke up.",
  },
};

export type SoilLayer = {
  name: string;
  /** Energy one dig costs in this layer. */
  digCost: number;
  /** Top and bottom colors for the cross-section. */
  colors: [string, string];
};

export const LAYERS: SoilLayer[] = [
  { name: "Topsoil", digCost: 1, colors: ["#5b3a22", "#3f2716"] },
  { name: "Clay", digCost: 1, colors: ["#7a4528", "#552d18"] },
  { name: "Root tangle", digCost: 2, colors: ["#4a3320", "#2f1f13"] },
  { name: "Gravel", digCost: 2, colors: ["#57493b", "#383026"] },
  { name: "Bedrock seam", digCost: 3, colors: ["#3d3631", "#24201d"] },
];

export function layerIndexForLevel(level: number) {
  return Math.min(Math.floor((level - 1) / 3), LAYERS.length - 1);
}

export function layerForLevel(level: number) {
  return LAYERS[layerIndexForLevel(level)];
}

/** Burrow width in cells. The squirrel starts above the middle column. */
export const GRID_COLS = 7;
export const START_COL = 3;

export type Cell = {
  row: number;
  col: number;
  /** Rock can't be dug through. */
  rock: boolean;
  /** Regular acorns buried in this cell. */
  acorns: number;
  golden: boolean;
  hazard: HazardKind | null;
};

export type BurrowRow = {
  level: number;
  layer: SoilLayer;
  cells: Cell[];
};

export function hazardCountForLevel(level: number) {
  if (level <= 3) return 1;
  if (level <= 6) return 2;
  if (level <= 10) return 3;
  return 4;
}

function rockCountForLevel(level: number, random: () => number) {
  const layerIndex = layerIndexForLevel(level);
  const base = [0, 1, 1, 2, 2][layerIndex];
  return base + (random() < 0.5 ? 1 : 0);
}

export function chamberPoints(level: number) {
  return SCORING.chamberPerLevel * level;
}

export function cellValue(cell: Pick<Cell, "acorns" | "golden">) {
  return cell.acorns * SCORING.acorn + (cell.golden ? SCORING.golden : 0);
}

/** Columns the squirrel can dig into from `col`: down-left, down, down-right. */
export function reachableCols(col: number) {
  return [col - 1, col, col + 1].filter((c) => c >= 0 && c < GRID_COLS);
}

function isSafeDirt(cell: Cell) {
  return !cell.rock && !cell.hazard;
}

/**
 * Row `level` of the burrow (row 0 is the surface). Each row comes from its
 * own seeded stream, so the burrow is the same whatever path a player takes.
 */
export function createRow(seed: string, level: number): BurrowRow {
  const random = createSeededRandom(`${seed}:row:${level}`);
  const randomInt = (min: number, max: number) =>
    Math.floor(random() * (max - min + 1)) + min;

  const layerIndex = layerIndexForLevel(level);
  const order = [...Array(GRID_COLS).keys()];

  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const hazardCount = hazardCountForLevel(level);
  const rockCount = rockCountForLevel(level, random);
  const hazardCols = new Set(order.slice(0, hazardCount));
  const rockCols = new Set(order.slice(hazardCount, hazardCount + rockCount));
  const hazardKinds = Object.keys(HAZARDS) as HazardKind[];
  // Deeper rows hide bigger stashes. Hazards guard stashes too, so a good
  // smell alone doesn't mean a cell is safe.
  const maxAcorns = 2 + layerIndex;
  const goldenChance = 0.1 + layerIndex * 0.05;

  const cells: Cell[] = [...Array(GRID_COLS).keys()].map((col) => {
    const rock = rockCols.has(col);
    const hazard = hazardCols.has(col)
      ? hazardKinds[randomInt(0, hazardKinds.length - 1)]
      : null;
    const empty = rock || random() < 0.22;
    const acorns = empty ? 0 : randomInt(1, maxAcorns);
    const golden = !empty && random() < goldenChance;

    return { row: level, col, rock, acorns, golden, hazard };
  });

  // Wherever the squirrel is, at least one cell below it must be safe.
  for (let col = 0; col < GRID_COLS; col += 1) {
    const reach = reachableCols(col).map((c) => cells[c]);
    if (!reach.some(isSafeDirt)) {
      const fix = reach[Math.min(1, reach.length - 1)];
      fix.rock = false;
      fix.hazard = null;
      if (cellValue(fix) === 0) fix.acorns = 1;
    }
  }

  return { level, layer: LAYERS[layerIndex], cells };
}

export function createRunSeed() {
  return `free:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`;
}

export function createDailySeed(dayKey: string) {
  return `stash-finder:${dayKey}`;
}

export function describeLoot(tunnel: Pick<Cell, "acorns" | "golden">) {
  const parts: string[] = [];

  if (tunnel.golden) parts.push("a golden acorn");
  if (tunnel.acorns > 0) {
    parts.push(`${tunnel.acorns} acorn${tunnel.acorns === 1 ? "" : "s"}`);
  }

  return parts.length ? parts.join(" and ") : "nothing";
}

export function formatStashFinderTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");

  return `${minutes}:${seconds}`;
}
