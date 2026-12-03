import type { CSSProperties } from "react";
import { FLOW_STEP_MS, type Direction } from "@/lib/games/oilcap";

const edgePoint: Record<Direction, [number, number]> = {
  up: [50, 0],
  right: [100, 50],
  down: [50, 100],
  left: [0, 50],
};

// Flared collar at each open end, like a pipe fitting.
const flange: Record<Direction, { x: number; y: number; w: number; h: number }> = {
  up: { x: 28, y: 0, w: 44, h: 9 },
  right: { x: 91, y: 28, w: 9, h: 44 },
  down: { x: 28, y: 91, w: 44, h: 9 },
  left: { x: 0, y: 28, w: 9, h: 44 },
};

const HALF_STEP = FLOW_STEP_MS / 2;

type PipeGlyphProps = {
  connectors: Direction[];
  /** Oil animation: which side oil enters from and when it arrives. */
  flow?: { entry: Direction; startMs: number } | null;
  /** Show oil already filling the pipe, with no animation. */
  filled?: boolean;
  /** Open ends that spill once oil arrives. */
  spills?: Direction[];
  className?: string;
};

function segment(from: [number, number], to: [number, number]) {
  return `M ${from[0]} ${from[1]} L ${to[0]} ${to[1]}`;
}

function timing(delayMs: number, durationMs: number): CSSProperties {
  return {
    animationDelay: `${delayMs}ms`,
    animationDuration: `${durationMs}ms`,
  };
}

export function PipeGlyph({
  connectors,
  flow,
  filled = false,
  spills = [],
  className = "",
}: PipeGlyphProps) {
  const center: [number, number] = [50, 50];
  const oilStart = flow?.startMs ?? 0;

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      overflow="visible"
      className={className}
    >
      {/* Outline, then body on top, so joints read as one pipe. */}
      {connectors.map((d) => (
        <path
          key={`o-${d}`}
          d={segment(center, edgePoint[d])}
          className="pipe-outline"
          strokeWidth={34}
        />
      ))}
      <rect x={33} y={33} width={34} height={34} rx={6} className="pipe-outline" />
      {connectors.map((d) => (
        <path
          key={`b-${d}`}
          d={segment(center, edgePoint[d])}
          className="pipe-body"
          strokeWidth={24}
        />
      ))}
      <rect x={38} y={38} width={24} height={24} rx={4} className="pipe-body" />
      {connectors.map((d) => {
        const f = flange[d];

        return (
          <rect
            key={`f-${d}`}
            x={f.x}
            y={f.y}
            width={f.w}
            height={f.h}
            rx={2}
            className="pipe-body pipe-flange"
          />
        );
      })}

      {filled ? (
        <g>
          {connectors.map((d) => (
            <path
              key={`s-${d}`}
              d={segment(center, edgePoint[d])}
              className="oil"
              strokeWidth={12}
            />
          ))}
          <rect x={44} y={44} width={12} height={12} className="oil" />
        </g>
      ) : null}

      {flow ? (
        <g>
          {/* Oil runs in from the entry side to the centre... */}
          <path
            d={segment(edgePoint[flow.entry], center)}
            pathLength={1}
            className="oil oil-seg"
            strokeWidth={12}
            style={timing(oilStart, HALF_STEP)}
          />
          <rect
            x={44}
            y={44}
            width={12}
            height={12}
            className="oil oil-pop"
            style={timing(oilStart + HALF_STEP - 20, 40)}
          />
          {/* ...then out through every other side. */}
          {connectors
            .filter((d) => d !== flow.entry)
            .map((d) => (
              <path
                key={`f-${d}`}
                d={segment(center, edgePoint[d])}
                pathLength={1}
                className="oil oil-seg"
                strokeWidth={12}
                style={timing(oilStart + HALF_STEP, HALF_STEP)}
              />
            ))}
          {spills.map((d) => (
            <circle
              key={`spill-${d}`}
              cx={edgePoint[d][0]}
              cy={edgePoint[d][1]}
              r={13}
              className="oil oil-spill"
              style={timing(oilStart + FLOW_STEP_MS, 500)}
            />
          ))}
        </g>
      ) : null}
    </svg>
  );
}
