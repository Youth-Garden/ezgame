import {
  BALL_RADIUS,
  CUSHION_HEIGHT,
  CUSHION_WIDTH,
  POCKETS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "./bida-physics";
import { BidaBall, BidaBallType } from "../types";

export interface AimPoint {
  x: number;
  y: number;
}

export interface AimGuides {
  aimLine: {
    start: AimPoint;
    end: AimPoint;
    color: string;
    opacity: number;
  };
  ghostBall: (AimPoint & { color: string; opacity: number }) | null;
  isIllegalTarget: boolean;
  targetGuide: { points: AimPoint[]; color: string } | null;
  cueTangent: { start: AimPoint; end: AimPoint; color: string } | null;
  foulMarker: AimPoint | null;
}

export interface ComputeAimGuidesParams {
  cueBall: BidaBall;
  cueAngle: number;
  power: number;
  englishX: number;
  englishY: number;
  balls: BidaBall[];
  myGroup?: BidaBallType | null;
}

const AIM_LINE_COLOR = "#ffffff";
const ILLEGAL_COLOR = "#f43f5e";
const POCKET_GUIDE_COLOR = "#22c55e";
const CUSHION_GUIDE_COLOR = "#f59e0b";
const TARGET_GUIDE_COLOR = "#38bdf8";
const TANGENT_COLOR = "#facc15";

/**
 * Accurately traces the trajectory of the target ball, detecting whether it hits
 * a table cushion rail (reflecting the guide line with realistic bounce) or enters
 * a pocket cleanly.
 */
export function calculateTargetTrajectory(
  startX: number,
  startY: number,
  dirX: number,
  dirY: number,
  maxLen: number,
): {
  points: Array<{ x: number; y: number }>;
  isPocket: boolean;
  isCushion: boolean;
} {
  const points: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];

  const minX = CUSHION_WIDTH + BALL_RADIUS;
  const maxX = TABLE_WIDTH - CUSHION_WIDTH - BALL_RADIUS;
  const minY = CUSHION_HEIGHT + BALL_RADIUS;
  const maxY = TABLE_HEIGHT - CUSHION_HEIGHT - BALL_RADIUS;

  let closestDist = maxLen;
  let hitNormal: { x: number; y: number } | null = null;
  let isPocket = false;

  // 1. Raycast against Bottom Rail
  if (dirY > 1e-4) {
    const d = (maxY - startY) / dirY;
    if (d > 0 && d < closestDist) {
      const hx = startX + dirX * d;
      if ((hx >= 86.2 && hx <= 396.6) || (hx >= 443.4 && hx <= 753.8)) {
        closestDist = d;
        hitNormal = { x: 0, y: -1 };
      }
    }
  }

  // 2. Raycast against Top Rail
  if (dirY < -1e-4) {
    const d = (minY - startY) / dirY;
    if (d > 0 && d < closestDist) {
      const hx = startX + dirX * d;
      if ((hx >= 86.2 && hx <= 396.6) || (hx >= 443.4 && hx <= 753.8)) {
        closestDist = d;
        hitNormal = { x: 0, y: 1 };
      }
    }
  }

  // 3. Raycast against Left Rail
  if (dirX < -1e-4) {
    const d = (minX - startX) / dirX;
    if (d > 0 && d < closestDist) {
      const hy = startY + dirY * d;
      if (hy >= 60.7 && hy <= TABLE_HEIGHT - 60.7) {
        closestDist = d;
        hitNormal = { x: 1, y: 0 };
      }
    }
  }

  // 4. Raycast against Right Rail
  if (dirX > 1e-4) {
    const d = (maxX - startX) / dirX;
    if (d > 0 && d < closestDist) {
      const hy = startY + dirY * d;
      if (hy >= 60.7 && hy <= TABLE_HEIGHT - 60.7) {
        closestDist = d;
        hitNormal = { x: -1, y: 0 };
      }
    }
  }

  // 5. Check if ray enters a pocket mouth
  for (let i = 0; i < POCKETS.length; i++) {
    const p = POCKETS[i];
    const px = p.x - startX;
    const py = p.y - startY;
    const proj = px * dirX + py * dirY;
    if (proj > 0 && proj < closestDist + p.radius) {
      const perp = Math.abs(px * -dirY + py * dirX);
      if (perp <= p.radius * 0.95) {
        if (proj <= closestDist) {
          closestDist = proj;
          isPocket = true;
          hitNormal = null;
        }
      }
    }
  }

  const hitX = startX + dirX * closestDist;
  const hitY = startY + dirY * closestDist;
  points.push({ x: hitX, y: hitY });

  if (isPocket) {
    return { points, isPocket: true, isCushion: false };
  }

  if (hitNormal) {
    // Reflect bounce line: v_refl = v - 2 * (v . n) * n
    const dot = dirX * hitNormal.x + dirY * hitNormal.y;
    const reflX = dirX - 2 * dot * hitNormal.x;
    const reflY = dirY - 2 * dot * hitNormal.y;
    const bounceLen = Math.max(30, Math.min(100, maxLen - closestDist));
    points.push({
      x: hitX + reflX * bounceLen,
      y: hitY + reflY * bounceLen,
    });
    return { points, isPocket: false, isCushion: true };
  }

  return { points, isPocket: false, isCushion: false };
}

/**
 * Pure-2D aim computation. Returns plain guide data for the renderer to draw;
 * no scene, mesh or canvas state is touched here.
 */
export function computeAimGuides({
  cueBall,
  cueAngle,
  power,
  englishX,
  englishY,
  balls,
  myGroup,
}: ComputeAimGuidesParams): AimGuides {
  void power;
  const cosA = Math.cos(cueAngle);
  const sinA = Math.sin(cueAngle);

  let cushionDist = 1200;
  if (cosA > 0.0001) {
    const d = (TABLE_WIDTH - CUSHION_WIDTH - BALL_RADIUS - cueBall.x) / cosA;
    if (d > 0 && d < cushionDist) cushionDist = d;
  } else if (cosA < -0.0001) {
    const d = (CUSHION_WIDTH + BALL_RADIUS - cueBall.x) / cosA;
    if (d > 0 && d < cushionDist) cushionDist = d;
  }
  if (sinA > 0.0001) {
    const d = (TABLE_HEIGHT - CUSHION_HEIGHT - BALL_RADIUS - cueBall.y) / sinA;
    if (d > 0 && d < cushionDist) cushionDist = d;
  } else if (sinA < -0.0001) {
    const d = (CUSHION_HEIGHT + BALL_RADIUS - cueBall.y) / sinA;
    if (d > 0 && d < cushionDist) cushionDist = d;
  }

  let closestHitDist = cushionDist;
  let ghostPos: AimPoint | null = null;
  let targetBallHit: BidaBall | null = null;

  for (const target of balls) {
    if (target.id === 0 || target.isPocketed) continue;
    const deltaX = target.x - cueBall.x;
    const deltaY = target.y - cueBall.y;
    const distAlongAim = deltaX * cosA + deltaY * sinA;

    if (distAlongAim > 0 && distAlongAim < closestHitDist + BALL_RADIUS * 2) {
      const perpDist = Math.abs(deltaX * -sinA + deltaY * cosA);
      const collisionThreshold = BALL_RADIUS * 2;
      if (perpDist <= collisionThreshold) {
        const hitDist =
          distAlongAim -
          Math.sqrt(Math.max(0, collisionThreshold ** 2 - perpDist ** 2));
        if (hitDist > 0 && hitDist < closestHitDist) {
          closestHitDist = hitDist;
          targetBallHit = target;
          ghostPos = {
            x: cueBall.x + cosA * hitDist,
            y: cueBall.y + sinA * hitDist,
          };
        }
      }
    }
  }

  const hitX = cueBall.x + cosA * closestHitDist;
  const hitY = cueBall.y + sinA * closestHitDist;

  // Check if aiming at an illegal ball (opponent's ball, or 8-ball before clearing)
  let isIllegalTarget = false;
  const target = targetBallHit;
  if (target && myGroup) {
    const myRemainingBalls = balls.filter(
      (b) => b.type === myGroup && !b.isPocketed,
    ).length;
    const legalTargetType =
      myRemainingBalls === 0 ? BidaBallType.EIGHT_BALL : myGroup;
    if (target.type !== legalTargetType) {
      isIllegalTarget = true;
    }
  } else if (target && !myGroup && target.id === 8) {
    // 8-ball cannot be targeted first on open table
    isIllegalTarget = true;
  }

  const guides: AimGuides = {
    aimLine: {
      start: { x: cueBall.x, y: cueBall.y },
      end: { x: hitX, y: hitY },
      color: isIllegalTarget ? ILLEGAL_COLOR : AIM_LINE_COLOR,
      opacity: isIllegalTarget ? 0.95 : 0.85,
    },
    ghostBall: null,
    isIllegalTarget,
    targetGuide: null,
    cueTangent: null,
    foulMarker: null,
  };

  if (ghostPos !== null && targetBallHit !== null) {
    const activeGhost: AimPoint = ghostPos;
    const targetBall: BidaBall = targetBallHit;

    guides.ghostBall = {
      x: activeGhost.x,
      y: activeGhost.y,
      color: isIllegalTarget ? ILLEGAL_COLOR : AIM_LINE_COLOR,
      opacity: isIllegalTarget ? 0.75 : 0.5,
    };

    if (isIllegalTarget) {
      // Ban icon sits on the aim line right in front of the target ball
      const iconOffsetDist = BALL_RADIUS + 9;
      guides.foulMarker = {
        x: targetBall.x - cosA * iconOffsetDist,
        y: targetBall.y - sinA * iconOffsetDist,
      };
    }

    // Target path along the center-to-center collision normal
    const normalX = targetBall.x - activeGhost.x;
    const normalY = targetBall.y - activeGhost.y;
    const normalLen = Math.hypot(normalX, normalY);

    if (normalLen > 0.001) {
      const dirX = normalX / normalLen;
      const dirY = normalY / normalLen;
      const maxTargetLineLen = isIllegalTarget ? 40 : 200;

      const trajectory = calculateTargetTrajectory(
        targetBall.x,
        targetBall.y,
        dirX,
        dirY,
        maxTargetLineLen,
      );

      const guideColor = isIllegalTarget
        ? ILLEGAL_COLOR
        : trajectory.isPocket
          ? POCKET_GUIDE_COLOR
          : trajectory.isCushion
            ? CUSHION_GUIDE_COLOR
            : TARGET_GUIDE_COLOR;
      guides.targetGuide = { points: trajectory.points, color: guideColor };

      // 90-degree tangent line for cue ball deflection
      const tangentX = -dirY;
      const tangentY = dirX;
      const dotAimTangent = cosA * tangentX + sinA * tangentY;
      const sign = dotAimTangent >= 0 ? 1 : -1;

      // English / side spin modifies tangent angle
      const englishMod = englishX * 0.25;
      const cueDeflectLen = 70 * (1 + englishY * 0.3);

      guides.cueTangent = {
        start: { x: activeGhost.x, y: activeGhost.y },
        end: {
          x:
            activeGhost.x +
            (tangentX * sign + dirX * englishMod) * cueDeflectLen,
          y:
            activeGhost.y +
            (tangentY * sign + dirY * englishMod) * cueDeflectLen,
        },
        color: TANGENT_COLOR,
      };
    }
  }

  return guides;
}
