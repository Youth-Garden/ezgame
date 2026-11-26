import * as THREE from "three";
import { BidaBall, BidaBallType } from "../types";
import { updateAimAndCue } from "./bida-3d-aim";
import type { ThreeBidaScene } from "./bida-3d-scene";
import {
  BALL_RADIUS,
  POCKETS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "./bida-physics";

export interface FallingBallAnimation {
  ballId: number;
  startX: number;
  startY: number;
  startZ: number;
  pocketX: number;
  pocketY: number;
  startTime: number;
  duration: number;
}

export function stepFallingBallsAnimation(
  threeScene: ThreeBidaScene,
  fallingBalls: Map<number, FallingBallAnimation>,
  now: number,
): void {
  if (fallingBalls.size === 0) return;

  fallingBalls.forEach((anim, ballId) => {
    const mesh = threeScene.ballMeshes.get(ballId);
    if (!mesh) {
      fallingBalls.delete(ballId);
      return;
    }

    const elapsed = now - anim.startTime;
    const progress = Math.min(1, Math.max(0, elapsed / anim.duration));
    const easeIn = progress * progress * progress;

    const currentX = anim.startX + (anim.pocketX - anim.startX) * progress;
    const currentY = anim.startY + (anim.pocketY - anim.startY) * progress;
    const currentZ = anim.startZ - 75 * easeIn;
    const scale = Math.max(0.1, 1 - progress * 0.65);

    mesh.position.set(currentX, currentY, currentZ);
    mesh.scale.set(scale, scale, scale);
    mesh.rotation.x += 0.25;
    mesh.rotation.y += 0.22;

    if (progress >= 1) {
      mesh.visible = false;
      mesh.scale.set(1, 1, 1);
      mesh.position.set(0, 0, -900);
      fallingBalls.delete(ballId);
    }
  });
}

export interface SyncBidaSceneParams {
  scene: ThreeBidaScene;
  balls: BidaBall[];
  cueBall: BidaBall | undefined;
  cueAngle: number;
  power: number;
  english: { x: number; y: number };
  canPlay: boolean;
  myGroup: BidaBallType | null;
  fallingBalls: Map<number, FallingBallAnimation>;
  prevPocketed: Map<number, boolean>;
}

export function syncBidaSceneObjects({
  scene,
  balls,
  cueBall,
  cueAngle,
  power,
  english,
  canPlay,
  myGroup,
  fallingBalls,
  prevPocketed,
}: SyncBidaSceneParams): void {
  balls.forEach((ball) => {
    const mesh = scene.ballMeshes.get(ball.id);
    if (!mesh) return;

    const wasPocketed = prevPocketed.get(ball.id) ?? false;

    if (ball.isPocketed) {
      if (!wasPocketed) {
        let closestPocket = POCKETS[0];
        let minDistance = Infinity;
        POCKETS.forEach((pocket) => {
          const distance = Math.hypot(ball.x - pocket.x, ball.y - pocket.y);
          if (distance < minDistance) {
            minDistance = distance;
            closestPocket = pocket;
          }
        });

        fallingBalls.set(ball.id, {
          ballId: ball.id,
          startX: mesh.position.x,
          startY: mesh.position.y,
          startZ: mesh.position.z,
          pocketX: closestPocket.x - TABLE_WIDTH / 2,
          pocketY: -(closestPocket.y - TABLE_HEIGHT / 2),
          startTime: performance.now(),
          duration: 220,
        });
        prevPocketed.set(ball.id, true);
      } else if (!fallingBalls.has(ball.id)) {
        mesh.visible = false;
        mesh.position.set(0, 0, -900);
      }
      return;
    }

    prevPocketed.set(ball.id, false);
    fallingBalls.delete(ball.id);
    mesh.scale.set(1, 1, 1);
    mesh.visible = true;

    const targetX = ball.x - TABLE_WIDTH / 2;
    const targetY = -(ball.y - TABLE_HEIGHT / 2);

    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 0.05) {
      const moveAngle = Math.atan2(-ball.vy, ball.vx);
      const rotationAxis = new THREE.Vector3(
        -Math.sin(moveAngle),
        Math.cos(moveAngle),
        0,
      );
      mesh.rotateOnWorldAxis(rotationAxis, speed / BALL_RADIUS);
    }

    mesh.position.set(targetX, targetY, BALL_RADIUS);
  });

  if (cueBall && canPlay) {
    updateAimAndCue({
      cueBall,
      cueAngle,
      power,
      englishX: english.x,
      englishY: english.y,
      balls,
      myGroup,
      aimLineMesh: scene.aimLineMesh,
      ghostBallMesh: scene.ghostBallMesh,
      targetGuideLine: scene.targetGuideLine,
      cueBallGuideLine: scene.cueBallGuideLine,
      foulMarkerMesh: scene.foulMarkerMesh,
      cueMesh: scene.cueMesh,
    });
  } else {
    scene.cueMesh.visible = false;
    scene.aimLineMesh.visible = false;
    scene.ghostBallMesh.visible = false;
    scene.targetGuideLine.visible = false;
    scene.cueBallGuideLine.visible = false;
    if (scene.foulMarkerMesh) scene.foulMarkerMesh.visible = false;
  }
}
