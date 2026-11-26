import * as THREE from "three";
import {
  BALL_RADIUS,
  CUSHION_HEIGHT,
  CUSHION_WIDTH,
  POCKETS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "./bida-physics";
import { BidaBall, BidaBallType } from "../types";

/**
 * Accurately traces the trajectory of the target ball, detecting whether it hits
 * a table cushion rail (reflecting the guide line with realistic bounce) or enters
 * a pocket cleanly.
 */
function calculateTargetTrajectory(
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

export function updateAimAndCue(aimContext: {
  cueBall: BidaBall;
  cueAngle: number;
  power: number;
  englishX: number; // Spin -1 to 1 (left to right)
  englishY: number; // Spin -1 to 1 (draw to follow)
  balls: BidaBall[];
  myGroup?: BidaBallType | null;
  aimLineMesh: THREE.Line;
  ghostBallMesh: THREE.Mesh;
  targetGuideLine: THREE.Line;
  cueBallGuideLine: THREE.Line;
  foulMarkerMesh?: THREE.Mesh;
  cueMesh: THREE.Group;
}) {
  const {
    cueBall,
    cueAngle,
    power,
    englishX,
    englishY,
    balls,
    myGroup,
    aimLineMesh,
    ghostBallMesh,
    targetGuideLine,
    cueBallGuideLine,
    foulMarkerMesh,
    cueMesh,
  } = aimContext;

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
  let ghostPos: { x: number; y: number } | null = null;
  let targetBallHit: BidaBall | null = null;

  balls.forEach((target) => {
    if (target.id === 0 || target.isPocketed) return;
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
  });

  const startVec = new THREE.Vector3(
    cueBall.x - TABLE_WIDTH / 2,
    -(cueBall.y - TABLE_HEIGHT / 2),
    BALL_RADIUS,
  );
  const hitX = cueBall.x + cosA * closestHitDist;
  const hitY = cueBall.y + sinA * closestHitDist;
  const endVec = new THREE.Vector3(
    hitX - TABLE_WIDTH / 2,
    -(hitY - TABLE_HEIGHT / 2),
    BALL_RADIUS,
  );

  // Check if aiming at an illegal ball (opponent's ball, or 8-ball before clearing)
  let isIllegalTarget = false;
  const target = targetBallHit as BidaBall | null;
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

  // Update Aim Line (dashed white for legal, warning rose-red for illegal)
  const aimMaterial = aimLineMesh.material as THREE.LineDashedMaterial;
  if (aimMaterial) {
    aimMaterial.color.setHex(isIllegalTarget ? 0xf43f5e : 0xffffff);
    aimMaterial.opacity = isIllegalTarget ? 0.95 : 0.85;
  }
  aimLineMesh.geometry.setFromPoints([startVec, endVec]);
  aimLineMesh.computeLineDistances();
  aimLineMesh.visible = true;

  if (ghostPos !== null && targetBallHit !== null) {
    const activeGhost: { x: number; y: number } = ghostPos;
    const targetBall: BidaBall = targetBallHit;

    ghostBallMesh.position.set(
      activeGhost.x - TABLE_WIDTH / 2,
      -(activeGhost.y - TABLE_HEIGHT / 2),
      BALL_RADIUS,
    );
    const ghostMaterial = ghostBallMesh.material as THREE.MeshBasicMaterial;
    if (ghostMaterial) {
      ghostMaterial.color.setHex(isIllegalTarget ? 0xf43f5e : 0xffffff);
      ghostMaterial.opacity = isIllegalTarget ? 0.75 : 0.5;
    }
    ghostBallMesh.visible = false;

    // Show/hide Small Prohibition/Ban Icon right next to the illegal target ball along the aim line
    if (foulMarkerMesh) {
      if (isIllegalTarget) {
        // Place the small icon on the aim line right in front of the target ball
        const iconOffsetDist = BALL_RADIUS + 9;
        const iconX = targetBall.x - cosA * iconOffsetDist - TABLE_WIDTH / 2;
        const iconY = -(
          targetBall.y -
          sinA * iconOffsetDist -
          TABLE_HEIGHT / 2
        );
        foulMarkerMesh.position.set(iconX, iconY, BALL_RADIUS + 1);
        foulMarkerMesh.visible = true;
      } else {
        foulMarkerMesh.visible = false;
      }
    }

    // Normal line along center-to-center collision (Target path)
    const normalX = targetBall.x - activeGhost.x;
    const normalY = targetBall.y - activeGhost.y;
    const normalLen = Math.hypot(normalX, normalY);

    if (normalLen > 0.001) {
      const dirX = normalX / normalLen;
      const dirY = normalY / normalLen;
      const maxTargetLineLen = isIllegalTarget ? 40 : 200;

      // Calculate trajectory points taking into account cushion collisions and pocket mouths
      const trajectory = calculateTargetTrajectory(
        targetBall.x,
        targetBall.y,
        dirX,
        dirY,
        maxTargetLineLen,
      );

      const targetThreePoints = trajectory.points.map(
        (p) =>
          new THREE.Vector3(
            p.x - TABLE_WIDTH / 2,
            -(p.y - TABLE_HEIGHT / 2),
            BALL_RADIUS,
          ),
      );

      const targetMat = targetGuideLine.material as THREE.LineDashedMaterial;
      if (targetMat) {
        if (isIllegalTarget) {
          targetMat.color.setHex(0xf43f5e);
        } else if (trajectory.isPocket) {
          targetMat.color.setHex(0x22c55e); // Bright emerald green into pocket
        } else if (trajectory.isCushion) {
          targetMat.color.setHex(0xf59e0b); // Amber/orange indicates rail bounce
        } else {
          targetMat.color.setHex(0x38bdf8); // Sky blue
        }
      }
      targetGuideLine.geometry.setFromPoints(targetThreePoints);
      targetGuideLine.computeLineDistances();
      targetGuideLine.visible = true;

      // 90-degree Tangent line for Cue ball deflection
      const tangentX = -dirY;
      const tangentY = dirX;
      const dotAimTangent = cosA * tangentX + sinA * tangentY;
      const sign = dotAimTangent >= 0 ? 1 : -1;

      // English / Side spin modifies tangent angle
      const englishMod = englishX * 0.25;
      const cueDeflectLen = 70 * (1 + englishY * 0.3);

      const cStart = new THREE.Vector3(
        activeGhost.x - TABLE_WIDTH / 2,
        -(activeGhost.y - TABLE_HEIGHT / 2),
        BALL_RADIUS,
      );
      const cEnd = new THREE.Vector3(
        activeGhost.x +
          (tangentX * sign + dirX * englishMod) * cueDeflectLen -
          TABLE_WIDTH / 2,
        -(
          activeGhost.y +
          (tangentY * sign + dirY * englishMod) * cueDeflectLen -
          TABLE_HEIGHT / 2
        ),
        BALL_RADIUS,
      );

      cueBallGuideLine.geometry.setFromPoints([cStart, cEnd]);
      cueBallGuideLine.computeLineDistances();
      cueBallGuideLine.visible = true;
    }
  } else {
    ghostBallMesh.visible = false;
    targetGuideLine.visible = false;
    cueBallGuideLine.visible = false;
    if (foulMarkerMesh) foulMarkerMesh.visible = false;
  }

  // Position and angle cue stick with 3D elevation (elevation angle ~6.5 degrees, 0.115 rad)
  // The cue tip is near the ball while the butt elevates naturally above table cushions (Z reaches 60-80px)
  const pullOffset = BALL_RADIUS + 4 + power * 0.85;
  const perpCueX = -sinA * (englishX * 7);
  const perpCueY = cosA * (englishX * 7);

  cueMesh.position.set(
    startVec.x - Math.cos(cueAngle) * pullOffset + perpCueX,
    startVec.y + Math.sin(cueAngle) * pullOffset - perpCueY,
    BALL_RADIUS + 4 + englishY * 3,
  );

  // Rotate cue in 3D: Yaw to match aiming direction, Pitch to elevate butt upward
  cueMesh.rotation.order = "ZYX";
  cueMesh.rotation.z = -cueAngle + Math.PI / 2;
  cueMesh.rotation.x = -0.11; // ~6.3 degrees elevation angle upward so butt clears table rails
  cueMesh.rotation.y = 0;
  cueMesh.visible = true;
}
