import Matter from "matter-js";
import {
  CUSHION_WIDTH,
  CUSHION_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "./bida-physics";

/**
 * Helper to build a chamfered polygon cushion body with Matter.js
 * and align its bounding box exactly with the input polygon vertices.
 */
function createChamferedCushion(
  verts: Array<{ x: number; y: number }>,
  label: string = "cushion",
): Matter.Body {
  const { Bodies, Body } = Matter;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < verts.length; i++) {
    const p = verts[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const body = Bodies.fromVertices(cx, cy, [verts], {
    isStatic: true,
    restitution: 0.94,
    friction: 0.04,
    label,
  });

  // Re-align body position after Matter.js computes center of mass offset
  const shiftX = minX - body.bounds.min.x;
  const shiftY = minY - body.bounds.min.y;
  Body.setPosition(body, {
    x: body.position.x + shiftX,
    y: body.position.y + shiftY,
  });

  return body;
}

export function createTableCushions(): Matter.Body[] {
  // Chamfered / trapezoidal tournament cushions matching the 3D GLB model coordinates:
  // Left/Right inner cushion nose at X = 62.8 and X = 777.2
  // Top/Bottom inner cushion nose at Y = 37.8 and Y = 402.2

  // 1. Top-Left Rail: from corner pocket TL to center pocket TC
  const topRailLeft = createChamferedCushion([
    { x: 50, y: -25 },
    { x: 400, y: -25 },
    { x: 396.6, y: CUSHION_HEIGHT },
    { x: 86.2, y: CUSHION_HEIGHT },
  ]);

  // 2. Top-Right Rail: from center pocket TC to corner pocket TR
  const topRailRight = createChamferedCushion([
    { x: 440, y: -25 },
    { x: 790, y: -25 },
    { x: 753.8, y: CUSHION_HEIGHT },
    { x: 443.4, y: CUSHION_HEIGHT },
  ]);

  // 3. Bottom-Left Rail: from corner pocket BL to center pocket BC
  const botRailLeft = createChamferedCushion([
    { x: 86.2, y: TABLE_HEIGHT - CUSHION_HEIGHT },
    { x: 396.6, y: TABLE_HEIGHT - CUSHION_HEIGHT },
    { x: 400, y: TABLE_HEIGHT + 25 },
    { x: 50, y: TABLE_HEIGHT + 25 },
  ]);

  // 4. Bottom-Right Rail: from center pocket BC to corner pocket BR
  const botRailRight = createChamferedCushion([
    { x: 443.4, y: TABLE_HEIGHT - CUSHION_HEIGHT },
    { x: 753.8, y: TABLE_HEIGHT - CUSHION_HEIGHT },
    { x: 790, y: TABLE_HEIGHT + 25 },
    { x: 440, y: TABLE_HEIGHT + 25 },
  ]);

  // 5. Left Rail: from corner pocket TL to corner pocket BL (Head Rail)
  const leftRail = createChamferedCushion([
    { x: -25, y: 36 },
    { x: CUSHION_WIDTH, y: 60.7 },
    { x: CUSHION_WIDTH, y: TABLE_HEIGHT - 60.7 },
    { x: -25, y: TABLE_HEIGHT - 36 },
  ]);

  // 6. Right Rail: from corner pocket TR to corner pocket BR (Foot Rail)
  const rightRail = createChamferedCushion([
    { x: TABLE_WIDTH - CUSHION_WIDTH, y: 60.7 },
    { x: TABLE_WIDTH + 25, y: 36 },
    { x: TABLE_WIDTH + 25, y: TABLE_HEIGHT - 36 },
    { x: TABLE_WIDTH - CUSHION_WIDTH, y: TABLE_HEIGHT - 60.7 },
  ]);

  return [
    topRailLeft,
    topRailRight,
    botRailLeft,
    botRailRight,
    leftRail,
    rightRail,
  ];
}
