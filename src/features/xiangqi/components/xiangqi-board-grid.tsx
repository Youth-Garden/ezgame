"use client";

interface StarMarkerProps {
  xPos: number;
  yPos: number;
  skipLeft?: boolean;
  skipRight?: boolean;
}

function StarMarker({
  xPos,
  yPos,
  skipLeft = false,
  skipRight = false,
}: StarMarkerProps) {
  const offset = 3.5;
  const armLength = 6;
  return (
    <g
      stroke="#5C3615"
      strokeWidth="1"
      className="dark:stroke-[#9A6B3D] opacity-90"
    >
      {!skipLeft && (
        <>
          <path
            d={`M ${xPos - offset - armLength} ${yPos - offset} L ${xPos - offset} ${yPos - offset} L ${xPos - offset} ${yPos - offset - armLength}`}
            fill="none"
          />
          <path
            d={`M ${xPos - offset - armLength} ${yPos + offset} L ${xPos - offset} ${yPos + offset} L ${xPos - offset} ${yPos + offset + armLength}`}
            fill="none"
          />
        </>
      )}
      {!skipRight && (
        <>
          <path
            d={`M ${xPos + offset + armLength} ${yPos - offset} L ${xPos + offset} ${yPos - offset} L ${xPos + offset} ${yPos - offset - armLength}`}
            fill="none"
          />
          <path
            d={`M ${xPos + offset + armLength} ${yPos + offset} L ${xPos + offset} ${yPos + offset} L ${xPos + offset} ${yPos + offset + armLength}`}
            fill="none"
          />
        </>
      )}
    </g>
  );
}

const CANNON_ROWS = [2, 7] as const;
const CANNON_COLS = [1, 7] as const;
const SOLDIER_ROWS = [3, 6] as const;
const SOLDIER_COLS = [0, 2, 4, 6, 8] as const;

export function XiangqiBoardGrid() {
  const riverTopY = 20 + (4 * 365) / 9;
  const riverBottomY = 20 + (5 * 365) / 9;
  const riverTextY = 20 + (4.65 * 365) / 9;

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 360 405"
    >
      {/* Outer Inset Shadow for Grid */}
      <rect
        x="16"
        y="16"
        width="328"
        height="373"
        fill="none"
        stroke="#A87242"
        strokeWidth="1.2"
        opacity="0.4"
        className="dark:stroke-[#9A6B3D]"
      />

      {/* Outer Border */}
      <rect
        x="20"
        y="20"
        width="320"
        height="365"
        fill="none"
        stroke="#5C3615"
        strokeWidth="2.5"
        className="dark:stroke-[#9A6B3D]"
      />

      {/* Horizontal Lines (10 lines total) */}
      {Array.from({ length: 10 }).map((_, rowIdx) => {
        const yPos = 20 + (rowIdx * 365) / 9;
        return (
          <line
            key={`h-${rowIdx}`}
            x1="20"
            y1={yPos}
            x2="340"
            y2={yPos}
            stroke="#5C3615"
            strokeWidth="1.5"
            className="dark:stroke-[#78532F]"
          />
        );
      })}

      {/* Vertical Lines (9 lines total, interrupted across the River in rows 4-5) */}
      {Array.from({ length: 9 }).map((_, colIdx) => {
        const xPos = 20 + (colIdx * 320) / 8;
        if (colIdx === 0 || colIdx === 8) {
          return (
            <line
              key={`v-${colIdx}`}
              x1={xPos}
              y1="20"
              x2={xPos}
              y2="385"
              stroke="#5C3615"
              strokeWidth="1.5"
              className="dark:stroke-[#78532F]"
            />
          );
        }
        return (
          <g key={`v-${colIdx}`}>
            <line
              x1={xPos}
              y1="20"
              x2={xPos}
              y2={riverTopY}
              stroke="#5C3615"
              strokeWidth="1.5"
              className="dark:stroke-[#78532F]"
            />
            <line
              x1={xPos}
              y1={riverBottomY}
              x2={xPos}
              y2="385"
              stroke="#5C3615"
              strokeWidth="1.5"
              className="dark:stroke-[#78532F]"
            />
          </g>
        );
      })}

      {/* Top Palace Diagonals */}
      <line
        x1={20 + (3 * 320) / 8}
        y1={20}
        x2={20 + (5 * 320) / 8}
        y2={20 + (2 * 365) / 9}
        stroke="#5C3615"
        strokeWidth="1.5"
        className="dark:stroke-[#78532F]"
      />
      <line
        x1={20 + (5 * 320) / 8}
        y1={20}
        x2={20 + (3 * 320) / 8}
        y2={20 + (2 * 365) / 9}
        stroke="#5C3615"
        strokeWidth="1.5"
        className="dark:stroke-[#78532F]"
      />

      {/* Bottom Palace Diagonals */}
      <line
        x1={20 + (3 * 320) / 8}
        y1={20 + (7 * 365) / 9}
        x2={20 + (5 * 320) / 8}
        y2={385}
        stroke="#5C3615"
        strokeWidth="1.5"
        className="dark:stroke-[#78532F]"
      />
      <line
        x1={20 + (5 * 320) / 8}
        y1={20 + (7 * 365) / 9}
        x2={20 + (3 * 320) / 8}
        y2={385}
        stroke="#5C3615"
        strokeWidth="1.5"
        className="dark:stroke-[#78532F]"
      />

      {/* Cannon Star Cross Markers */}
      {CANNON_ROWS.map((rowIdx) =>
        CANNON_COLS.map((colIdx) => (
          <StarMarker
            key={`cannon-star-${rowIdx}-${colIdx}`}
            xPos={20 + (colIdx * 320) / 8}
            yPos={20 + (rowIdx * 365) / 9}
          />
        )),
      )}

      {/* Soldier Star Cross Markers */}
      {SOLDIER_ROWS.map((rowIdx) =>
        SOLDIER_COLS.map((colIdx) => (
          <StarMarker
            key={`soldier-star-${rowIdx}-${colIdx}`}
            xPos={20 + (colIdx * 320) / 8}
            yPos={20 + (rowIdx * 365) / 9}
            skipLeft={colIdx === 0}
            skipRight={colIdx === 8}
          />
        )),
      )}

      {/* Traditional River Han-Chu Characters */}
      <text
        x="92"
        y={riverTextY}
        fill="#8B5A2B"
        fontSize="16"
        fontFamily="serif"
        fontWeight="900"
        letterSpacing="8"
        className="dark:fill-[#9A6B3D] opacity-75 select-none pointer-events-none drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)]"
      >
        楚 河
      </text>
      <text
        x="212"
        y={riverTextY}
        fill="#8B5A2B"
        fontSize="16"
        fontFamily="serif"
        fontWeight="900"
        letterSpacing="8"
        className="dark:fill-[#9A6B3D] opacity-75 select-none pointer-events-none drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)]"
      >
        漢 界
      </text>
    </svg>
  );
}
