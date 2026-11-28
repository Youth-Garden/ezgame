import {
  BALL_RADIUS,
  POCKETS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "./bida-physics";
import { BidaBall } from "../types";
import type { AimGuides } from "./bida-aim";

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

/** Draws the static table (wood frame, felt, cushions, pockets, diamonds, spots) in view coordinates. */
export function drawTable(ctx: CanvasRenderingContext2D): void {
  // Wood slab: fills the whole bleed area, so the frame reads as one even
  // wooden surround with no black bars at the table ends.
  const wood = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  wood.addColorStop(0, "#8a7a66");
  wood.addColorStop(0.5, "#7a6a58");
  wood.addColorStop(1, "#6b5b49");
  ctx.fillStyle = wood;
  ctx.fillRect(
    -TABLE_BLEED,
    -TABLE_BLEED,
    VIEW_WIDTH + TABLE_BLEED * 2,
    VIEW_HEIGHT + TABLE_BLEED * 2,
  );

  // Wood grain strokes
  ctx.strokeStyle = "rgba(93,79,66,0.35)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    const y = 60 + i * 95;
    ctx.beginPath();
    ctx.moveTo(-TABLE_BLEED + 18, y);
    ctx.bezierCurveTo(
      300,
      y + 8,
      620,
      y - 8,
      VIEW_WIDTH + TABLE_BLEED - 18,
      y + 4,
    );
    ctx.stroke();
  }

  // Felt (full play area) with overhead-light shading
  const felt = ctx.createLinearGradient(
    0,
    PLAY_OFFSET_Y,
    0,
    PLAY_OFFSET_Y + TABLE_HEIGHT,
  );
  felt.addColorStop(0, "#63ab75");
  felt.addColorStop(0.55, "#5da271");
  felt.addColorStop(1, "#52945e");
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
  glow.addColorStop(0, "rgba(255,255,255,0.09)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(PLAY_OFFSET_X, PLAY_OFFSET_Y, TABLE_WIDTH, TABLE_HEIGHT);

  // Cloth grain + vignette so the felt reads as cloth, not flat color
  ctx.save();
  roundRect(ctx, PLAY_OFFSET_X, PLAY_OFFSET_Y, TABLE_WIDTH, TABLE_HEIGHT, 10);
  ctx.clip();
  const grain = mulberry32(7);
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
  vignette.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = vignette;
  ctx.fillRect(PLAY_OFFSET_X, PLAY_OFFSET_Y, TABLE_WIDTH, TABLE_HEIGHT);
  ctx.restore();

  // Cushion bevel: darker seam where felt meets the rails
  ctx.strokeStyle = "#47854f";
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

  // Pockets: soft drop shadow, chrome rim, then a shaded hole so the pocket
  // reads as sunk into the table instead of a flat black sticker.
  for (const pocket of POCKETS) {
    const px = PLAY_OFFSET_X + pocket.x;
    const py = PLAY_OFFSET_Y + pocket.y;
    const r = pocket.radius;

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    const rim = ctx.createRadialGradient(px, py, r * 0.4, px, py, r + 3);
    rim.addColorStop(0, "#e8e8e8");
    rim.addColorStop(0.6, "#9a9a9a");
    rim.addColorStop(1, "#555555");
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(px, py, r + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const hole = ctx.createRadialGradient(
      px - r * 0.22,
      py - r * 0.28,
      r * 0.1,
      px,
      py,
      r,
    );
    hole.addColorStop(0, "#000000");
    hole.addColorStop(0.55, "#050505");
    hole.addColorStop(0.82, "#101010");
    hole.addColorStop(1, "#2c2c2c");
    ctx.fillStyle = hole;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner wall shading: light catches the upper-left wall, the lower-right
    // wall falls into shadow (overhead light from the top-left).
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.beginPath();
    ctx.arc(px, py, r - 1.5, Math.PI * 0.95, Math.PI * 1.55);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.beginPath();
    ctx.arc(px, py, r - 1.5, Math.PI * 0.05, Math.PI * 0.45);
    ctx.stroke();
  }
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

/** Draws one ball at its play coordinates. rollAngle rotates the number badge (and cue-ball dots). */
export function drawBall(
  ctx: CanvasRenderingContext2D,
  ball: BidaBall,
  rollAngle: number,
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

  ctx.save();
  ctx.globalAlpha = alpha;

  // Soft contact shadow
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(
    cx + 1.5,
    cy + 2.5,
    radius * 0.95,
    radius * 0.9,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Sphere body clipped to the ball circle
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  if (ball.id === 0) {
    fillWhiteSphere(ctx, cx, cy, radius);
  } else if (shade.stripe) {
    fillWhiteSphere(ctx, cx, cy, radius);
    // Color waist band across the middle
    ctx.fillStyle = shade.color;
    ctx.fillRect(cx - radius, cy - radius * 0.5, radius * 2, radius);
    // Spherical shading over the band
    ctx.fillStyle = sphereGradient(ctx, cx, cy, radius, shade);
    ctx.globalAlpha = alpha * 0.32;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.globalAlpha = alpha;
  } else {
    ctx.fillStyle = sphereGradient(ctx, cx, cy, radius, shade);
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

  // Number disc + number, rotating with the ball
  if (ball.id !== 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rollAngle);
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
    // Cue ball red spin dots, rotating with the ball
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rollAngle);
    ctx.fillStyle = "#dc2626";
    for (const [dx, dy] of [
      [-0.23, -0.32],
      [0.3, -0.2],
      [-0.03, 0.23],
    ]) {
      ctx.beginPath();
      ctx.arc(dx * radius, dy * radius, radius * 0.085, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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
    const start = toView(guides.cueTangent.start);
    const end = toView(guides.cueTangent.end);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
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

export interface FallingBallAnimation {
  ballId: number;
  ball: BidaBall;
  startX: number;
  startY: number;
  pocketX: number;
  pocketY: number;
  startTime: number;
  duration: number;
}

/** 220ms ease-in fall toward the pocket: shrinks to 0.35 and fades, matching the old z-drop. */
export function drawFallingBall(
  ctx: CanvasRenderingContext2D,
  anim: FallingBallAnimation,
  now: number,
  rollAngle: number,
): void {
  const progress = Math.min(
    1,
    Math.max(0, (now - anim.startTime) / anim.duration),
  );
  const easeIn = progress * progress * progress;
  const x = anim.startX + (anim.pocketX - anim.startX) * progress;
  const y = anim.startY + (anim.pocketY - anim.startY) * progress;
  const scale = Math.max(0.1, 1 - progress * 0.65);
  const alpha = 1 - progress * 0.7;
  drawBall(ctx, { ...anim.ball, x, y }, rollAngle + progress * 4, scale, alpha);
  void easeIn;
}
