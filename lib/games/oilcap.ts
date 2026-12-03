export type Direction = "up" | "right" | "down" | "left";
export type PieceId =
  | "horizontalStraight"
  | "verticalStraight"
  | "leftToDown"
  | "leftToUp"
  | "rightToDown"
  | "rightToUp"
  | "cross";

export type Board = Array<Array<PieceId | null>>;

/**
 * building: the player places pipes.
 * flowing:  the valve is open and oil is animating through the route.
 * done:     the delivery is over and scored.
 */
export type Phase = "building" | "flowing" | "done";

type Snapshot = {
  board: Board;
  queue: PieceId[];
  selectedQueueIndex: number;
  placementsRemaining: number;
};

export type RunState = Snapshot & {
  id: number;
  targetRow: number;
  phase: Phase;
  history: Snapshot[];
};

export const ROWS = 5;
export const COLS = 6;
export const START_ROW = 2;
export const MAX_PLACEMENTS = 12;
export const QUEUE_LENGTH = 3;
const TARGET_ROW_OPTIONS = [0, 1, 3, 4] as const;

/** Oil takes this long to cross one cell; half to reach the centre, half to leave. */
export const FLOW_STEP_MS = 180;
export const SPILL_MS = 600;

export const SCORING = {
  seal: 100,
  perMoveLeft: 20,
  perRoutePipe: 10,
  perLeak: -15,
  perWastedPipe: -10,
} as const;

export const directionOffsets: Record<Direction, [number, number]> = {
  up: [-1, 0],
  right: [0, 1],
  down: [1, 0],
  left: [0, -1],
};

export const oppositeDirection: Record<Direction, Direction> = {
  up: "down",
  right: "left",
  down: "up",
  left: "right",
};

export const pieceDetails: Record<
  PieceId,
  { label: string; connectors: Direction[]; note: string }
> = {
  horizontalStraight: {
    label: "Straight, left to right",
    connectors: ["left", "right"],
    note: "Carries oil across a row.",
  },
  verticalStraight: {
    label: "Straight, up to down",
    connectors: ["up", "down"],
    note: "Climbs or drops between rows.",
  },
  leftToDown: {
    label: "Bend, left to down",
    connectors: ["left", "down"],
    note: "Turns a route coming from the left downward.",
  },
  leftToUp: {
    label: "Bend, left to up",
    connectors: ["left", "up"],
    note: "Turns a route coming from the left upward.",
  },
  rightToDown: {
    label: "Bend, right to down",
    connectors: ["right", "down"],
    note: "Joins the right side to the cell below.",
  },
  rightToUp: {
    label: "Bend, right to up",
    connectors: ["right", "up"],
    note: "Joins the right side to the cell above.",
  },
  cross: {
    label: "Cross, all four sides",
    connectors: ["up", "right", "down", "left"],
    note: "Connects everything, but every unused side leaks.",
  },
};

const piecePool = Object.keys(pieceDetails) as PieceId[];

export function cellKey(row: number, col: number) {
  return `${row}:${col}`;
}

export function isInsideBoard(row: number, col: number) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS;
}

function createEmptyBoard(): Board {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => null),
  );
}

function copyBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

function drawPiece(excludedPieces: PieceId[] = []) {
  const available = piecePool.filter((piece) => !excludedPieces.includes(piece));
  const source = available.length > 0 ? available : piecePool;

  return source[Math.floor(Math.random() * source.length)]!;
}

function createQueue(length: number) {
  const queue: PieceId[] = [];

  while (queue.length < length) {
    queue.push(drawPiece(queue));
  }

  return queue;
}

export function createRun(): RunState {
  return {
    id: Date.now() + Math.floor(Math.random() * 1000),
    board: createEmptyBoard(),
    queue: createQueue(QUEUE_LENGTH),
    selectedQueueIndex: 0,
    placementsRemaining: MAX_PLACEMENTS,
    targetRow:
      TARGET_ROW_OPTIONS[Math.floor(Math.random() * TARGET_ROW_OPTIONS.length)]!,
    phase: "building",
    history: [],
  };
}

/** Places the selected queue piece. Returns null when the move is not allowed. */
export function placeSelectedPiece(
  run: RunState,
  row: number,
  col: number,
): RunState | null {
  const piece = run.queue[run.selectedQueueIndex];

  if (
    run.phase !== "building" ||
    run.placementsRemaining === 0 ||
    run.board[row][col] ||
    !piece
  ) {
    return null;
  }

  const board = copyBoard(run.board);
  board[row][col] = piece;
  const queue = run.queue.filter((_, index) => index !== run.selectedQueueIndex);
  queue.push(drawPiece(queue));
  const placementsRemaining = run.placementsRemaining - 1;

  return {
    ...run,
    board,
    queue,
    placementsRemaining,
    // Keep the same slot selected so repeated placements feel predictable.
    selectedQueueIndex: Math.min(run.selectedQueueIndex, queue.length - 1),
    // Out of moves: the valve opens on its own.
    phase: placementsRemaining === 0 ? "flowing" : "building",
    history: [
      ...run.history,
      {
        board: run.board,
        queue: run.queue,
        selectedQueueIndex: run.selectedQueueIndex,
        placementsRemaining: run.placementsRemaining,
      },
    ],
  };
}

export function undoRun(run: RunState): RunState | null {
  const previous = run.history.at(-1);

  if (run.phase !== "building" || !previous) {
    return null;
  }

  return { ...run, ...previous, history: run.history.slice(0, -1) };
}

export type Leak = { row: number; col: number; direction: Direction };
export type FlowCell = { step: number; entry: Direction };

export function analyzeBoard(board: Board, targetRow: number) {
  const flow = new Map<string, FlowCell>();
  const queue: Array<[number, number]> = [];
  const startPiece = board[START_ROW][0];
  let placedCount = 0;
  let matchedEdges = 0;
  let goalConnected = false;
  let goalStep = -1;

  for (const row of board) {
    for (const piece of row) {
      if (piece) placedCount += 1;
    }
  }

  if (startPiece && pieceDetails[startPiece].connectors.includes("left")) {
    flow.set(cellKey(START_ROW, 0), { step: 0, entry: "left" });
    queue.push([START_ROW, 0]);
  }

  // Breadth-first from the source, so `step` is each pipe's distance from it.
  while (queue.length > 0) {
    const [row, col] = queue.shift()!;
    const piece = board[row][col]!;
    const { step } = flow.get(cellKey(row, col))!;

    for (const direction of pieceDetails[piece].connectors) {
      if (row === targetRow && col === COLS - 1 && direction === "right") {
        goalConnected = true;
        goalStep = step;
      }

      const [dRow, dCol] = directionOffsets[direction];
      const nextRow = row + dRow;
      const nextCol = col + dCol;

      if (!isInsideBoard(nextRow, nextCol)) continue;

      const nextPiece = board[nextRow][nextCol];

      if (
        !nextPiece ||
        !pieceDetails[nextPiece].connectors.includes(oppositeDirection[direction])
      ) {
        continue;
      }

      matchedEdges += 1;
      const nextKey = cellKey(nextRow, nextCol);

      if (!flow.has(nextKey)) {
        flow.set(nextKey, { step: step + 1, entry: oppositeDirection[direction] });
        queue.push([nextRow, nextCol]);
      }
    }
  }

  const leaks: Leak[] = [];
  let maxStep = -1;

  for (const [key, { step }] of flow) {
    const [row, col] = key.split(":").map(Number) as [number, number];
    const piece = board[row][col]!;
    maxStep = Math.max(maxStep, step);

    for (const direction of pieceDetails[piece].connectors) {
      if (row === START_ROW && col === 0 && direction === "left") continue;
      if (row === targetRow && col === COLS - 1 && direction === "right") continue;

      const [dRow, dCol] = directionOffsets[direction];
      const nextRow = row + dRow;
      const nextCol = col + dCol;
      const nextPiece = isInsideBoard(nextRow, nextCol)
        ? board[nextRow][nextCol]
        : null;

      if (
        !nextPiece ||
        !pieceDetails[nextPiece].connectors.includes(oppositeDirection[direction])
      ) {
        leaks.push({ row, col, direction });
      }
    }
  }

  const routeCount = flow.size;

  return {
    flow,
    leaks,
    goalConnected,
    goalStep,
    maxStep,
    placedCount,
    routeCount,
    wasteCount: Math.max(0, placedCount - routeCount),
    leakCount: leaks.length,
    matchedConnections: Math.floor(matchedEdges / 2),
  };
}

export type BoardAnalysis = ReturnType<typeof analyzeBoard>;

export function scoreBreakdown(
  analysis: BoardAnalysis,
  placementsRemaining: number,
) {
  return [
    { label: "Cap sealed", value: SCORING.seal },
    {
      label: `${placementsRemaining} moves left`,
      value: placementsRemaining * SCORING.perMoveLeft,
    },
    {
      label: `${analysis.routeCount} pipes on the route`,
      value: analysis.routeCount * SCORING.perRoutePipe,
    },
    {
      label: `${analysis.leakCount} leaks`,
      value: analysis.leakCount * SCORING.perLeak,
    },
    {
      label: `${analysis.wasteCount} unconnected pipes`,
      value: analysis.wasteCount * SCORING.perWastedPipe,
    },
  ];
}

/** A delivery only scores if oil reaches the cap. */
export function scoreRun(analysis: BoardAnalysis, placementsRemaining: number) {
  if (!analysis.goalConnected) {
    return 0;
  }

  const total = scoreBreakdown(analysis, placementsRemaining).reduce(
    (sum, line) => sum + line.value,
    0,
  );

  return Math.max(0, total);
}

/** How long the valve animation runs before the delivery is scored. */
export function flowDurationMs(analysis: BoardAnalysis) {
  return (analysis.maxStep + 1) * FLOW_STEP_MS + SPILL_MS;
}
