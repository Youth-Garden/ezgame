import { BidaBall } from "../types";
import type { AimGuides } from "./bida-aim";
import {
  BALL_RADIUS,
  PLAY_AREA,
  POCKETS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "./bida-physics";

// View coordinates match the old 3D camera framing: the table's visual outer
// frame (~930x530) fills the viewport, the 840x440 play area sits centered
// inside it with a 50-unit margin on every side.
export const VIEW_WIDTH = 940;
export const VIEW_HEIGHT = 540;
// Wood bleed around the table: the offscreen canvas is bigger than the view
// so wood fills the container's letterbox bars instead of black.
export const TABLE_BLEED = 200;
const PLAY_OFFSET_X = (VIEW_WIDTH - TABLE_WIDTH) / 2;
const PLAY_OFFSET_Y = (VIEW_HEIGHT - TABLE_HEIGHT) / 2;

const CUE_LENGTH = 480;
const GRIP_START = 360;

interface BallShade {
  color: string;
  dark: string;
  stripe: boolean;
}

// Same spec as generate-bida-assets.ts (BALL_CONFIG).
const BALL_SHADES: Record<number, BallShade> = {
  0: { color: "#f8fafc", dark: "#cbd5e1", stripe: false },
  1: { color: "#fbbf24", dark: "#d97706", stripe: false },
  2: { color: "#2563eb", dark: "#1d4ed8", stripe: false },
  3: { color: "#ef4444", dark: "#b91c1c", stripe: false },
  4: { color: "#9333ea", dark: "#7e22ce", stripe: false },
  5: { color: "#f97316", dark: "#c2410c", stripe: false },
  6: { color: "#16a34a", dark: "#15803d", stripe: false },
  7: { color: "#991b1b", dark: "#7f1d1d", stripe: false },
  8: { color: "#18181b", dark: "#09090b", stripe: false },
  9: { color: "#fbbf24", dark: "#d97706", stripe: true },
  10: { color: "#2563eb", dark: "#1d4ed8", stripe: true },
  11: { color: "#ef4444", dark: "#b91c1c", stripe: true },
  12: { color: "#9333ea", dark: "#7e22ce", stripe: true },
  13: { color: "#f97316", dark: "#c2410c", stripe: true },
  14: { color: "#16a34a", dark: "#15803d", stripe: true },
  15: { color: "#991b1b", dark: "#7f1d1d", stripe: true },
};

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Visual cushion and pocket-cap geometry (physics coordinates).
//
// The collision trapezoids in bida-cushions.ts are built for ball bounce,
// not for looks: their slanted ends stop short of the pocket circles, so
// copying them (the previous approach) left the holes exposed as black
// discs pasted on the cloth. The drawing here builds its own geometry
// from POCKETS + PLAY_AREA instead:
//
// - Each cushion is one continuous strip per rail segment between two
//   pockets. Its back edge lies on the play-area (cushion face) line and
//   its nose edge one ball radius inside the bed; the ends are bevelled
//   at 45 degrees so each bevel starts exactly at a jaw point - where
//   the pocket circle meets the face line, the same jaw definition the
//   aim guide uses for pocket mouths in bida-aim.ts. The bevel therefore
//   always intersects its pocket circle instead of stopping short of it.
// - Pockets are drawn last, over every static layer, as plain black
//   circles seated in a thin dark leather ring - the standard 2D pool
//   look. Nothing covers any part of the circle: the hole reads as
//   bored into the rail right at the cushion junction.
// ---------------------------------------------------------------------------

const CUSHION_BAND = BALL_RADIUS;

type PocketSpec = (typeof POCKETS)[number];

interface JawPoint {
  x: number;
  y: number;
}

/** Jaw point where a pocket circle meets a horizontal cushion face line. */
function jawOnHorizontalEdge(
  pocket: PocketSpec,
  edgeY: number,
  towardX: number,
): JawPoint {
  const dy = edgeY - pocket.y;
  const halfChord = Math.sqrt(Math.max(0, pocket.radius ** 2 - dy * dy));
  return { x: pocket.x + Math.sign(towardX - pocket.x) * halfChord, y: edgeY };
}

/** Jaw point where a pocket circle meets a vertical cushion face line. */
function jawOnVerticalEdge(
  pocket: PocketSpec,
  edgeX: number,
  towardY: number,
): JawPoint {
  const dx = edgeX - pocket.x;
  const halfChord = Math.sqrt(Math.max(0, pocket.radius ** 2 - dx * dx));
  return { x: edgeX, y: pocket.y + Math.sign(towardY - pocket.y) * halfChord };
}

function pocketById(id: string): PocketSpec {
  const pocket = POCKETS.find((candidate) => candidate.id === id);
  if (!pocket) {
    throw new Error(`Unknown pocket id: ${id}`);
  }
  return pocket;
}

interface CushionStrip {
  points: Array<[number, number]>;
  nose: [[number, number], [number, number]];
  gradFrom: [number, number];
  gradTo: [number, number];
}

/** Cushion strip on a horizontal rail between two pockets. */
function horizontalStrip(
  leftPocket: PocketSpec,
  rightPocket: PocketSpec,
  edgeY: number,
  inward: 1 | -1,
): CushionStrip {
  const jawLeft = jawOnHorizontalEdge(leftPocket, edgeY, rightPocket.x);
  const jawRight = jawOnHorizontalEdge(rightPocket, edgeY, leftPocket.x);
  const noseY = edgeY + inward * CUSHION_BAND;
  const noseLeft: [number, number] = [jawLeft.x + CUSHION_BAND, noseY];
  const noseRight: [number, number] = [jawRight.x - CUSHION_BAND, noseY];
  return {
    points: [[jawLeft.x, edgeY], [jawRight.x, edgeY], noseRight, noseLeft],
    nose: [noseLeft, noseRight],
    gradFrom: [0, edgeY],
    gradTo: [0, noseY],
  };
}

/** Cushion strip on a vertical rail between two pockets. */
function verticalStrip(
  topPocket: PocketSpec,
  bottomPocket: PocketSpec,
  edgeX: number,
  inward: 1 | -1,
): CushionStrip {
  const jawTop = jawOnVerticalEdge(topPocket, edgeX, bottomPocket.y);
  const jawBottom = jawOnVerticalEdge(bottomPocket, edgeX, topPocket.y);
  const noseX = edgeX + inward * CUSHION_BAND;
  const noseTop: [number, number] = [noseX, jawTop.y + CUSHION_BAND];
  const noseBottom: [number, number] = [noseX, jawBottom.y - CUSHION_BAND];
  return {
    points: [[edgeX, jawTop.y], [edgeX, jawBottom.y], noseBottom, noseTop],
    nose: [noseTop, noseBottom],
    gradFrom: [edgeX, 0],
    gradTo: [noseX, 0],
  };
}

const CUSHION_STRIPS: CushionStrip[] = [
  horizontalStrip(pocketById("TL"), pocketById("TC"), PLAY_AREA.top, 1),
  horizontalStrip(pocketById("TC"), pocketById("TR"), PLAY_AREA.top, 1),
  horizontalStrip(pocketById("BL"), pocketById("BC"), PLAY_AREA.bottom, -1),
  horizontalStrip(pocketById("BC"), pocketById("BR"), PLAY_AREA.bottom, -1),
  verticalStrip(pocketById("TL"), pocketById("BL"), PLAY_AREA.left, 1),
  verticalStrip(pocketById("TR"), pocketById("BR"), PLAY_AREA.right, -1),
];

/**
 * Fills the six cushion strips. Each strip's bevelled end starts at
 * its jaw point on the pocket circle, so the cushions meet every hole
 * exactly at its rim (the holes themselves are drawn over the strips).
 */
function drawCushionStrips(ctx: CanvasRenderingContext2D): void {
  for (const strip of CUSHION_STRIPS) {
    const fill = ctx.createLinearGradient(
      PLAY_OFFSET_X + strip.gradFrom[0],
      PLAY_OFFSET_Y + strip.gradFrom[1],
      PLAY_OFFSET_X + strip.gradTo[0],
      PLAY_OFFSET_Y + strip.gradTo[1],
    );
    fill.addColorStop(0, "#55a267");
    fill.addColorStop(1, "#3f7d49");
    ctx.fillStyle = fill;
    ctx.beginPath();
    strip.points.forEach(([pointX, pointY], pointIndex) => {
      if (pointIndex === 0) {
        ctx.moveTo(PLAY_OFFSET_X + pointX, PLAY_OFFSET_Y + pointY);
      } else {
        ctx.lineTo(PLAY_OFFSET_X + pointX, PLAY_OFFSET_Y + pointY);
      }
    });
    ctx.closePath();
    ctx.fill();

    // Contact shadow where the cushion nose meets the bed cloth.
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(
      PLAY_OFFSET_X + strip.nose[0][0],
      PLAY_OFFSET_Y + strip.nose[0][1],
    );
    ctx.lineTo(
      PLAY_OFFSET_X + strip.nose[1][0],
      PLAY_OFFSET_Y + strip.nose[1][1],
    );
    ctx.stroke();
  }
}

/**
 * One pocket in view coordinates: a thin dark leather seat ring, the
 * black hole itself (symmetric radial gradient - no arcs, no caps), and
 * a thin closed rim so the mouth edge stays crisp. Used for the static
 * table and redrawn over a sinking ball during the pocket fall.
 */
function drawPocketHole(
  ctx: CanvasRenderingContext2D,
  viewX: number,
  viewY: number,
  radius: number,
): void {
  ctx.fillStyle = "#17100b";
  ctx.beginPath();
  ctx.arc(viewX, viewY, radius + 2.5, 0, Math.PI * 2);
  ctx.fill();

  const hole = ctx.createRadialGradient(
    viewX,
    viewY,
    radius * 0.15,
    viewX,
    viewY,
    radius,
  );
  hole.addColorStop(0, "#000000");
  hole.addColorStop(0.7, "#030303");
  hole.addColorStop(1, "#101010");
  ctx.fillStyle = hole;
  ctx.beginPath();
  ctx.arc(viewX, viewY, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.arc(viewX, viewY, radius - 0.75, 0, Math.PI * 2);
  ctx.stroke();
}

/** All six pockets, drawn over every other static table layer. */
function drawPockets(ctx: CanvasRenderingContext2D): void {
  for (const pocket of POCKETS) {
    drawPocketHole(
      ctx,
      PLAY_OFFSET_X + pocket.x,
      PLAY_OFFSET_Y + pocket.y,
      pocket.radius,
    );
  }
}

/** Draws the static table (wood frame, felt, cushions, pockets, diamonds, spots) in view coordinates. */
export function drawTable(ctx: CanvasRenderingContext2D): void {
  // Wood slab: fills the whole bleed area, so the frame reads as one even
  // wooden surround with no black bars at the table ends.
  const wood = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  wood.addColorStop(0, "#8d7c67");
  wood.addColorStop(0.5, "#7d6d59");
  wood.addColorStop(1, "#6a5a48");
  ctx.fillStyle = wood;
  ctx.fillRect(
    -TABLE_BLEED,
    -TABLE_BLEED,
    VIEW_WIDTH + TABLE_BLEED * 2,
    VIEW_HEIGHT + TABLE_BLEED * 2,
  );

  // Wood grain runs along each rail: horizontal on the long rails, vertical
  // on the short rails, light and dark streaks so the frame reads as sawn
  // wood instead of flat paint.
  const woodRand = mulberry32(11);
  const grainLine = (dark: boolean) => {
    const a = 0.1 + woodRand() * 0.16;
    ctx.strokeStyle = dark
      ? `rgba(74,58,40,${a + 0.08})`
      : `rgba(216,198,170,${a})`;
    ctx.lineWidth = 1 + woodRand() * 1.6;
  };
  for (let i = 0; i < 9; i++) {
    grainLine(woodRand() > 0.5);
    for (const y of [5 + woodRand() * 40, VIEW_HEIGHT - 5 - woodRand() * 40]) {
      ctx.beginPath();
      ctx.moveTo(-TABLE_BLEED + 12, y);
      ctx.bezierCurveTo(
        VIEW_WIDTH * 0.3,
        y + (woodRand() - 0.5) * 14,
        VIEW_WIDTH * 0.7,
        y + (woodRand() - 0.5) * 14,
        VIEW_WIDTH + TABLE_BLEED - 12,
        y + (woodRand() - 0.5) * 8,
      );
      ctx.stroke();
    }
  }
  for (let i = 0; i < 6; i++) {
    grainLine(woodRand() > 0.5);
    for (const x of [5 + woodRand() * 40, VIEW_WIDTH - 5 - woodRand() * 40]) {
      ctx.beginPath();
      ctx.moveTo(x, -TABLE_BLEED + 12);
      ctx.bezierCurveTo(
        x + (woodRand() - 0.5) * 14,
        VIEW_HEIGHT * 0.3,
        x + (woodRand() - 0.5) * 14,
        VIEW_HEIGHT * 0.7,
        x + (woodRand() - 0.5) * 8,
        VIEW_HEIGHT + TABLE_BLEED - 12,
      );
      ctx.stroke();
    }
  }

  // Bevelled outer frame: light catches the top edge, the bottom edge falls
  // into shadow, so the table reads as a solid object.
  const frameEdge = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  frameEdge.addColorStop(0, "rgba(255,255,255,0.22)");
  frameEdge.addColorStop(0.5, "rgba(255,255,255,0.03)");
  frameEdge.addColorStop(1, "rgba(0,0,0,0.3)");
  ctx.strokeStyle = frameEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 1.5, 1.5, VIEW_WIDTH - 3, VIEW_HEIGHT - 3, 20);
  ctx.stroke();

  // Rail joints: a dark diagonal seam from each felt corner out to the
  // table corner, where the rails meet.
  const miters: Array<[number, number, number, number]> = [
    [PLAY_OFFSET_X, PLAY_OFFSET_Y, 0, 0],
    [PLAY_OFFSET_X + TABLE_WIDTH, PLAY_OFFSET_Y, VIEW_WIDTH, 0],
    [PLAY_OFFSET_X, PLAY_OFFSET_Y + TABLE_HEIGHT, 0, VIEW_HEIGHT],
    [
      PLAY_OFFSET_X + TABLE_WIDTH,
      PLAY_OFFSET_Y + TABLE_HEIGHT,
      VIEW_WIDTH,
      VIEW_HEIGHT,
    ],
  ];
  for (const [x1, y1, x2, y2] of miters) {
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Felt (full play area) with overhead-light shading
  const felt = ctx.createLinearGradient(
    0,
    PLAY_OFFSET_Y,
    0,
    PLAY_OFFSET_Y + TABLE_HEIGHT,
  );
  felt.addColorStop(0, "#5cab72");
  felt.addColorStop(0.55, "#54a064");
  felt.addColorStop(1, "#478a55");
  ctx.fillStyle = felt;
  roundRect(ctx, PLAY_OFFSET_X, PLAY_OFFSET_Y, TABLE_WIDTH, TABLE_HEIGHT, 10);
  ctx.fill();

  // Soft light pool in the middle of the felt
  const glow = ctx.createRadialGradient(
    PLAY_OFFSET_X + TABLE_WIDTH / 2,
    PLAY_OFFSET_Y + TABLE_HEIGHT * 0.42,
    40,
    PLAY_OFFSET_X + TABLE_WIDTH / 2,
    PLAY_OFFSET_Y + TABLE_HEIGHT * 0.42,
    TABLE_WIDTH * 0.55,
  );
  glow.addColorStop(0, "rgba(255,255,255,0.13)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(PLAY_OFFSET_X, PLAY_OFFSET_Y, TABLE_WIDTH, TABLE_HEIGHT);

  // Continuous cushion strips: each strip's bevelled ends start at
  // the jaw points on the pocket circle, so the cushions meet every
  // hole exactly at its rim instead of stopping short of it.
  drawCushionStrips(ctx);

  // Cloth grain + vignette so the felt reads as cloth, not flat color
  ctx.save();
  roundRect(ctx, PLAY_OFFSET_X, PLAY_OFFSET_Y, TABLE_WIDTH, TABLE_HEIGHT, 10);
  ctx.clip();
  const grain = mulberry32(7);
  // Uneven cloth: large soft tonal patches so the felt is not one flat green
  for (let i = 0; i < 12; i++) {
    const mx = PLAY_OFFSET_X + grain() * TABLE_WIDTH;
    const my = PLAY_OFFSET_Y + grain() * TABLE_HEIGHT;
    const mr = 90 + grain() * 110;
    const patch = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
    patch.addColorStop(
      0,
      grain() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.05)",
    );
    patch.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = patch;
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  }
  // Cloth nap: short horizontal streaks along the table so the weave has a
  // direction instead of uniform dots
  for (let i = 0; i < 500; i++) {
    const sx = PLAY_OFFSET_X + grain() * TABLE_WIDTH;
    const sy = PLAY_OFFSET_Y + grain() * TABLE_HEIGHT;
    ctx.fillStyle =
      grain() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.035)";
    ctx.fillRect(sx, sy, 8 + grain() * 18, 1.2);
  }
  for (let i = 0; i < 1400; i++) {
    const gx = PLAY_OFFSET_X + grain() * TABLE_WIDTH;
    const gy = PLAY_OFFSET_Y + grain() * TABLE_HEIGHT;
    ctx.fillStyle =
      grain() > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.03)";
    ctx.fillRect(gx, gy, 1.4, 1.4);
  }
  const vignette = ctx.createRadialGradient(
    PLAY_OFFSET_X + TABLE_WIDTH / 2,
    PLAY_OFFSET_Y + TABLE_HEIGHT / 2,
    TABLE_HEIGHT * 0.32,
    PLAY_OFFSET_X + TABLE_WIDTH / 2,
    PLAY_OFFSET_Y + TABLE_HEIGHT / 2,
    TABLE_WIDTH * 0.62,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.17)");
  ctx.fillStyle = vignette;
  ctx.fillRect(PLAY_OFFSET_X, PLAY_OFFSET_Y, TABLE_WIDTH, TABLE_HEIGHT);
  ctx.restore();

  // Shadow where the rail meets the felt, then the darker cushion seam
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 2;
  roundRect(
    ctx,
    PLAY_OFFSET_X - 2.5,
    PLAY_OFFSET_Y - 2.5,
    TABLE_WIDTH + 5,
    TABLE_HEIGHT + 5,
    12,
  );
  ctx.stroke();
  ctx.strokeStyle = "#3f7d49";
  ctx.lineWidth = 3;
  roundRect(
    ctx,
    PLAY_OFFSET_X + 1.5,
    PLAY_OFFSET_Y + 1.5,
    TABLE_WIDTH - 3,
    TABLE_HEIGHT - 3,
    9,
  );
  ctx.stroke();

  // Head + foot spots
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (const spotX of [TABLE_WIDTH * 0.25, TABLE_WIDTH * 0.68]) {
    ctx.beginPath();
    ctx.arc(
      PLAY_OFFSET_X + spotX,
      PLAY_OFFSET_Y + TABLE_HEIGHT / 2,
      2.2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Diamond sights (mother-of-pearl) on the rails
  ctx.fillStyle = "rgba(232,224,200,0.85)";
  const longRailX = [105, 210, 315, 420, 525, 630, 735];
  for (const x of longRailX) {
    drawDiamond(ctx, PLAY_OFFSET_X + x, PLAY_OFFSET_Y / 2, 5);
    drawDiamond(ctx, PLAY_OFFSET_X + x, VIEW_HEIGHT - PLAY_OFFSET_Y / 2, 5);
  }
  for (const y of [110, 220, 330]) {
    drawDiamond(ctx, PLAY_OFFSET_X / 2, PLAY_OFFSET_Y + y, 5);
    drawDiamond(ctx, VIEW_WIDTH - PLAY_OFFSET_X / 2, PLAY_OFFSET_Y + y, 5);
  }

  // Pockets last, over the cushions and the rail seam: clean black
  // holes seated at the cushion junctions, as on a real table.
  drawPockets(ctx);
}

/** Renders the static table once to a 2x offscreen canvas for per-frame blitting. */
export function createTableCanvas(): HTMLCanvasElement {
  const offscreen = document.createElement("canvas");
  offscreen.width = (VIEW_WIDTH + TABLE_BLEED * 2) * 2;
  offscreen.height = (VIEW_HEIGHT + TABLE_BLEED * 2) * 2;
  const offCtx = offscreen.getContext("2d");
  if (offCtx) {
    offCtx.scale(2, 2);
    offCtx.translate(TABLE_BLEED, TABLE_BLEED);
    drawTable(offCtx);
  }
  return offscreen;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export interface BallRollState {
  phase: number;
  dirX: number;
  dirY: number;
}

// Visual roll state per ball, kept across frames. vx/vy are px per 60fps
// frame, so the speed magnitude is the distance travelled this frame and
// phase advances by that distance / radius. A stopped ball keeps its last
// phase and heading, so its face stays where the roll left it.
const ballRollStates = new Map<number, BallRollState>();

export function updateBallRoll(ball: BidaBall): BallRollState {
  let state = ballRollStates.get(ball.id);
  if (!state) {
    state = { phase: 0, dirX: 1, dirY: 0 };
    ballRollStates.set(ball.id, state);
  }
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 0.01) {
    state.phase += speed / BALL_RADIUS;
    state.dirX = ball.vx / speed;
    state.dirY = ball.vy / speed;
  }
  return state;
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size, y);
  ctx.closePath();
  ctx.fill();
}

/** Draws one ball at its play coordinates. The face (number disc, stripe
 * band, cue-ball dots) tumbles with the roll state from updateBallRoll:
 * it slides along the roll direction by sin(phase) and foreshortens by
 * |cos(phase)|, while the specular highlight and cast shadow stay fixed
 * to the overhead light. */
export function drawBall(
  ctx: CanvasRenderingContext2D,
  ball: BidaBall,
  scale = 1,
  alpha = 1,
): void {
  const shade = BALL_SHADES[ball.id] ?? {
    color: ball.color,
    dark: ball.color,
    stripe: false,
  };
  const radius = BALL_RADIUS * scale;
  const cx = PLAY_OFFSET_X + ball.x;
  const cy = PLAY_OFFSET_Y + ball.y;
  if (radius <= 0.5 || alpha <= 0.01) return;

  const roll = updateBallRoll(ball);
  const rollAngle = Math.atan2(roll.dirY, roll.dirX);
  const faceShift = Math.sin(roll.phase) * radius * 0.42;
  const faceCos = Math.cos(roll.phase);
  const faceSquash = 0.3 + 0.7 * Math.abs(faceCos);
  const faceAlpha = faceCos >= 0 ? 1 : 0.35;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Soft cast shadow so the ball sits on the felt instead of floating
  const shadow = ctx.createRadialGradient(
    cx + 3,
    cy + 4,
    radius * 0.2,
    cx + 3,
    cy + 4,
    radius * 1.15,
  );
  shadow.addColorStop(0, "rgba(0,0,0,0.34)");
  shadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(cx + 3, cy + 4, radius * 1.15, radius * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sphere body clipped to the ball circle
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  if (ball.id === 0) {
    fillWhiteSphere(ctx, cx, cy, radius);
  } else if (shade.stripe) {
    fillWhiteSphere(ctx, cx, cy, radius);
    // Color waist band, tumbling with the face: in the roll frame it is a
    // strip across the perpendicular axis, offset along the roll direction
    // by the face shift.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rollAngle);
    ctx.fillStyle = shade.color;
    ctx.fillRect(faceShift - radius * 0.5, -radius, radius, radius * 2);
    ctx.restore();
    // Spherical shading over the band (fixed to the light, not the roll)
    ctx.fillStyle = sphereGradient(ctx, cx, cy, radius, shade);
    ctx.globalAlpha = alpha * 0.32;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.globalAlpha = alpha;
  } else {
    ctx.fillStyle = sphereGradient(ctx, cx, cy, radius, shade);
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

  // Number disc + number, tumbling with the roll: the disc rides along
  // the roll direction and foreshortens as it goes over the top.
  if (ball.id !== 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rollAngle);
    ctx.translate(faceShift, 0);
    ctx.scale(faceSquash, 1);
    ctx.globalAlpha = alpha * faceAlpha;
    const discRadius = radius * 0.4;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, discRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 0.5;
    ctx.stroke();
    ctx.fillStyle = "#0a0a0c";
    ctx.font = `900 ${ball.id >= 10 ? radius * 0.42 : radius * 0.5}px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(ball.id), 0, radius * 0.03);
    if (ball.id === 6 || ball.id === 9) {
      ctx.strokeStyle = "#0a0a0c";
      ctx.lineWidth = radius * 0.045;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-radius * 0.18, radius * 0.23);
      ctx.lineTo(radius * 0.18, radius * 0.23);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Cue ball red dots, tumbling on the same mechanism as the number
    // disc: each dot orbits with its own phase offset at a fixed offset
    // across the roll axis, so the cue ball's roll stays readable.
    ctx.fillStyle = "#dc2626";
    const dotPerps = [-0.3, 0.05, 0.34];
    for (let i = 0; i < dotPerps.length; i++) {
      const dotPhase = roll.phase + i * 2.1;
      const dotCos = Math.cos(dotPhase);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rollAngle);
      ctx.translate(Math.sin(dotPhase) * radius * 0.5, dotPerps[i] * radius);
      ctx.scale(0.3 + 0.7 * Math.abs(dotCos), 1);
      ctx.globalAlpha = alpha * (dotCos >= 0 ? 1 : 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Top-down specular highlight (fixed to the overhead light, not the roll)
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(
    cx - radius * 0.27,
    cy - radius * 0.43,
    radius * 0.23,
    radius * 0.13,
    -0.44,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.arc(cx - radius * 0.33, cy - radius * 0.5, radius * 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Outer ring
  ctx.strokeStyle = "rgba(0,0,0,0.15)";
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 0.25, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function fillWhiteSphere(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
): void {
  const g = ctx.createRadialGradient(
    cx - radius * 0.17,
    cy - radius * 0.26,
    radius * 0.1,
    cx,
    cy,
    radius * 1.05,
  );
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.5, "#f8fafc");
  g.addColorStop(0.85, "#cbd5e1");
  g.addColorStop(1, "#94a3b8");
  ctx.fillStyle = g;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

function sphereGradient(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  shade: BallShade,
): CanvasGradient {
  const g = ctx.createRadialGradient(
    cx - radius * 0.17,
    cy - radius * 0.26,
    radius * 0.1,
    cx,
    cy,
    radius * 1.32,
  );
  g.addColorStop(0, "rgba(255,255,255,0.85)");
  g.addColorStop(0.35, shade.color);
  g.addColorStop(0.82, shade.dark);
  g.addColorStop(1, "rgba(2,6,23,0.7)");
  return g;
}

/** Draws the cue stick behind the cue ball. angle/power/english use the same numbers as the 3D cue. */
export function drawCue(
  ctx: CanvasRenderingContext2D,
  cueBall: BidaBall,
  angle: number,
  power: number,
  english: { x: number; y: number },
): void {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const pullOffset = BALL_RADIUS + 4 + power * 0.85;
  const perpX = -sinA * (english.x * 7);
  const perpY = cosA * (english.x * 7);
  const tipX = PLAY_OFFSET_X + cueBall.x - cosA * pullOffset + perpX;
  const tipY = PLAY_OFFSET_Y + cueBall.y - sinA * pullOffset + perpY;
  // Cue points from the ball backwards along the aim direction.
  const dirX = -cosA;
  const dirY = -sinA;

  // Soft shadow under the cue so it lifts off the felt
  ctx.save();
  ctx.translate(3, 4);
  drawCueSegment(
    ctx,
    tipX,
    tipY,
    dirX,
    dirY,
    0,
    CUE_LENGTH,
    1.9,
    4.2,
    "rgba(0,0,0,0.22)",
  );
  ctx.restore();

  drawCueSegment(ctx, tipX, tipY, dirX, dirY, 0, 8, 1.9, 1.9, "#38bdf8");
  drawCueSegment(ctx, tipX, tipY, dirX, dirY, 8, 20, 1.9, 2.1, "#efe9dc");
  drawCueSegment(
    ctx,
    tipX,
    tipY,
    dirX,
    dirY,
    20,
    GRIP_START,
    2.0,
    3.8,
    "#d4a373",
  );
  drawCueSegment(
    ctx,
    tipX,
    tipY,
    dirX,
    dirY,
    GRIP_START,
    CUE_LENGTH,
    3.7,
    4.2,
    "#1c1917",
  );

  // Center highlight along the shaft
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(tipX + dirX * 22, tipY + dirY * 22);
  ctx.lineTo(tipX + dirX * (CUE_LENGTH - 4), tipY + dirY * (CUE_LENGTH - 4));
  ctx.stroke();
}

function drawCueSegment(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  dirX: number,
  dirY: number,
  from: number,
  to: number,
  halfWidthStart: number,
  halfWidthEnd: number,
  color: string,
): void {
  const nx = -dirY;
  const ny = dirX;
  const x1 = tipX + dirX * from;
  const y1 = tipY + dirY * from;
  const x2 = tipX + dirX * to;
  const y2 = tipY + dirY * to;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * halfWidthStart, y1 + ny * halfWidthStart);
  ctx.lineTo(x2 + nx * halfWidthEnd, y2 + ny * halfWidthEnd);
  ctx.lineTo(x2 - nx * halfWidthEnd, y2 - ny * halfWidthEnd);
  ctx.lineTo(x1 - nx * halfWidthStart, y1 - ny * halfWidthStart);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

/** Draws the aim line, ghost ball, target guide, tangent line and foul marker. */
export function drawAimGuides(
  ctx: CanvasRenderingContext2D,
  guides: AimGuides,
  cueBall: BidaBall,
): void {
  const toView = (p: { x: number; y: number }) => ({
    x: PLAY_OFFSET_X + p.x,
    y: PLAY_OFFSET_Y + p.y,
  });

  // Aim line starts at the cue ball edge (the ball itself occludes the rest)
  const aimStart = toView({
    x:
      cueBall.x +
      Math.cos(
        Math.atan2(
          guides.aimLine.end.y - guides.aimLine.start.y,
          guides.aimLine.end.x - guides.aimLine.start.x,
        ),
      ) *
        BALL_RADIUS,
    y:
      cueBall.y +
      Math.sin(
        Math.atan2(
          guides.aimLine.end.y - guides.aimLine.start.y,
          guides.aimLine.end.x - guides.aimLine.start.x,
        ),
      ) *
        BALL_RADIUS,
  });
  const aimEnd = toView(guides.aimLine.end);
  ctx.save();
  ctx.globalAlpha = guides.aimLine.opacity;
  ctx.strokeStyle = guides.aimLine.color;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(aimStart.x, aimStart.y);
  ctx.lineTo(aimEnd.x, aimEnd.y);
  ctx.stroke();

  // Target guide polyline
  if (guides.targetGuide) {
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = guides.targetGuide.color;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    guides.targetGuide.points.forEach((p, i) => {
      const v = toView(p);
      if (i === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.stroke();
  }

  // Cue-ball tangent line
  if (guides.cueTangent) {
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = guides.cueTangent.color;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    guides.cueTangent.points.forEach((p, i) => {
      const view = toView(p);
      if (i === 0) ctx.moveTo(view.x, view.y);
      else ctx.lineTo(view.x, view.y);
    });
    ctx.stroke();
  }
  ctx.restore();

  // Ghost ball (dashed circle) drawn on top so it stays visible over the target ball
  if (guides.ghostBall) {
    const ghost = toView(guides.ghostBall);
    ctx.save();
    ctx.globalAlpha = guides.ghostBall.opacity;
    ctx.strokeStyle = guides.ghostBall.color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Foul ban marker (red circle + diagonal slash, same drawing as the old ban texture)
  if (guides.foulMarker) {
    const marker = toView(guides.foulMarker);
    const r = 10;
    ctx.save();
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(marker.x, marker.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    const offset = r - 1.5;
    const angle = Math.PI / 4;
    ctx.moveTo(
      marker.x - offset * Math.cos(angle),
      marker.y - offset * Math.sin(angle),
    );
    ctx.lineTo(
      marker.x + offset * Math.cos(angle),
      marker.y + offset * Math.sin(angle),
    );
    ctx.stroke();
    ctx.restore();
  }
}

/** Nominal slide-phase length of the pocket fall (the component adjusts it per ball). */
export const FALL_PHASE_1_MS = 120;
/** Sink-phase length of the pocket fall. */
export const FALL_PHASE_2_MS = 130;

export interface FallingBallAnimation {
  ballId: number;
  ball: BidaBall;
  startX: number;
  startY: number;
  pocketX: number;
  pocketY: number;
  pocketRadius: number;
  phase1Duration: number;
  startTime: number;
  duration: number;
}

/**
 * Two-phase pocket fall. Phase 1: the ball accelerates (cubic ease-in)
 * from the capture point to the pocket centre at full size. Phase 2: it
 * sinks - clipped to the mouth circle, shrinking to ~0.82 and darkening
 * under a redrawn rim, instead of dissolving in place.
 */
export function drawFallingBall(
  ctx: CanvasRenderingContext2D,
  anim: FallingBallAnimation,
  now: number,
): void {
  const elapsed = now - anim.startTime;
  if (elapsed < anim.phase1Duration) {
    const t = Math.max(0, elapsed / anim.phase1Duration);
    const eased = t * t * t;
    const x = anim.startX + (anim.pocketX - anim.startX) * eased;
    const y = anim.startY + (anim.pocketY - anim.startY) * eased;
    drawBall(ctx, { ...anim.ball, x, y });
    return;
  }

  const t = Math.min(1, (elapsed - anim.phase1Duration) / FALL_PHASE_2_MS);
  const sink = t * t;
  const scale = 1 - 0.18 * sink;
  const alpha = 1 - 0.55 * sink;
  const viewX = PLAY_OFFSET_X + anim.pocketX;
  const viewY = PLAY_OFFSET_Y + anim.pocketY;

  ctx.save();
  ctx.beginPath();
  ctx.arc(viewX, viewY, anim.pocketRadius, 0, Math.PI * 2);
  ctx.clip();
  drawBall(
    ctx,
    { ...anim.ball, x: anim.pocketX, y: anim.pocketY },
    scale,
    alpha,
  );
  ctx.restore();

  // Pocket hole redrawn over the sinking ball so the mouth stays a
  // clean black circle while the ball drops into it.
  drawPocketHole(ctx, viewX, viewY, anim.pocketRadius);
}
