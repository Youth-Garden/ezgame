import Matter from "matter-js";
import {
  BALL_RADIUS,
  CUSHION_HEIGHT,
  CUSHION_WIDTH,
  PLAY_AREA,
  POCKETS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "./bida-physics";
import { BidaBall, BidaBallType } from "../types";
import { createTableCushions } from "./bida-cushions";
import { createPoolSimulation } from "./bida-engine";

export interface SimulationStepResult {
  pocketedIds: number[];
  hasCollisions: boolean;
  isStillMoving: boolean;
  firstContactBallId: number | null;
  cushionHitAfterContact: boolean;
}

export interface MatterPoolSimulation {
  engine: Matter.Engine;
  ballsMap: Map<number, Matter.Body>;
  step: () => SimulationStepResult;
  applyShot: (
    cueAngle: number,
    power: number,
    englishX?: number,
    englishY?: number,
  ) => void;
  syncBallPositions: (balls: BidaBall[]) => void;
  destroy: () => void;
}

export function createMatterPoolSimulation(
  initialBalls: BidaBall[],
): MatterPoolSimulation {
  const { Engine, Bodies, Composite, Body, Events } = Matter;

  // 1. Create Matter Engine with high iteration accuracy for pool rails & pockets
  const engine = Engine.create({
    gravity: { x: 0, y: 0, scale: 0 },
    positionIterations: 12,
    velocityIterations: 12,
  });

  const world = engine.world;
  const ballsMap = new Map<number, Matter.Body>();
  let hasCollisionsThisTick = false;
  const newlyPocketedIds: number[] = [];

  // Official 8-ball shot tracking: first ball hit & rail contact
  let firstContactBallId: number | null = null;
  let cushionHitAfterContact = false;

  // Active spin state on cue ball (decayed over time)
  let spinAngular = 0; // Side spin (englishX)
  let spinLinear = 0; // Draw / Follow spin (englishY)

  // 2. Build Cushions / Rails with Chamfers & Pocket Cutouts
  const cushions = createTableCushions();
  Composite.add(world, cushions);

  // 3. Create Matter Physics Bodies for all 16 Balls
  initialBalls.forEach((b) => {
    if (b.isPocketed) return;

    const body = Bodies.circle(b.x, b.y, BALL_RADIUS, {
      restitution: 0.96, // High elastic phenolic resin ball-to-ball rebound
      friction: 0.015,
      frictionAir: 0.012, // Table felt rolling resistance
      density: 0.0018,
      label: `ball_${b.id}`,
    });
    ballsMap.set(b.id, body);
    Composite.add(world, body);
  });

  // Track collisions for audio, spin reactions, and official 8-ball fouls
  Events.on(engine, "collisionStart", (event) => {
    if (event.pairs.length > 0) {
      hasCollisionsThisTick = true;

      event.pairs.forEach((pair) => {
        const bodyA = pair.bodyA;
        const bodyB = pair.bodyB;
        const isCueInvolved =
          bodyA.label === "ball_0" || bodyB.label === "ball_0";

        // Track first contact ball by cue ball
        if (isCueInvolved && firstContactBallId === null) {
          const otherBody = bodyA.label === "ball_0" ? bodyB : bodyA;
          if (otherBody.label.startsWith("ball_")) {
            const hitId = parseInt(otherBody.label.replace("ball_", ""), 10);
            if (!Number.isNaN(hitId) && hitId !== 0) {
              firstContactBallId = hitId;
            }
          }
        }

        // Track cushion hit after initial contact has happened
        if (firstContactBallId !== null) {
          if (bodyA.label === "cushion" || bodyB.label === "cushion") {
            cushionHitAfterContact = true;
          }
        }

        // Apply english spin deflection upon cue ball first impact
        if (
          isCueInvolved &&
          (Math.abs(spinAngular) > 0.01 || Math.abs(spinLinear) > 0.01)
        ) {
          const cueBody = bodyA.label === "ball_0" ? bodyA : bodyB;
          const otherBody = bodyA.label === "ball_0" ? bodyB : bodyA;

          if (otherBody.label.startsWith("ball_")) {
            // Draw (trô bi) or Follow (culê) impulse
            const speed = Math.hypot(cueBody.velocity.x, cueBody.velocity.y);
            if (speed > 0.1) {
              const dirX = cueBody.velocity.x / speed;
              const dirY = cueBody.velocity.y / speed;
              // Add linear spin push / pull
              Body.applyForce(cueBody, cueBody.position, {
                x: dirX * spinLinear * 0.015,
                y: dirY * spinLinear * 0.015,
              });
            }
          }
        }
      });
    }
  });

  // 4. Step Function (Called on requestAnimationFrame)
  let lowSpeedFrames = 0;

  const step = () => {
    hasCollisionsThisTick = false;
    newlyPocketedIds.length = 0;

    // Apply spin decay per tick
    spinAngular *= 0.97;
    spinLinear *= 0.96;

    // Advance Matter engine step (approx 60fps = 16.66ms)
    Engine.update(engine, 1000 / 60);

    let maxSpeed = 0;

    // Hard boundary margins matching the 3D table model cushions
    const minX = CUSHION_WIDTH + BALL_RADIUS;
    const maxX = TABLE_WIDTH - CUSHION_WIDTH - BALL_RADIUS;
    const minY = CUSHION_HEIGHT + BALL_RADIUS;
    const maxY = TABLE_HEIGHT - CUSHION_HEIGHT - BALL_RADIUS;

    ballsMap.forEach((body, ballId) => {
      // Check pocket drop with realistic funnel gravity pull
      let fellInPocket = false;
      for (let i = 0; i < POCKETS.length; i++) {
        const pocket = POCKETS[i];
        const dist = Math.hypot(
          body.position.x - pocket.x,
          body.position.y - pocket.y,
        );

        // Funnel pull when entering pocket throat (within 1.7x radius)
        if (dist < pocket.radius * 1.7) {
          const pullFactor = 0.0035 * (1 - dist / (pocket.radius * 2.0));
          const pullX =
            (pocket.x - body.position.x) * Math.max(0.0008, pullFactor);
          const pullY =
            (pocket.y - body.position.y) * Math.max(0.0008, pullFactor);
          Body.applyForce(body, body.position, { x: pullX, y: pullY });
        }

        // Pocket drop threshold: once ball center is within 1.35x pocket radius, ball drops cleanly into pocket
        if (dist < pocket.radius * 1.35) {
          newlyPocketedIds.push(ballId);
          Composite.remove(world, body);
          ballsMap.delete(ballId);
          fellInPocket = true;
          break;
        }
      }

      if (fellInPocket) return;

      const speed = Math.hypot(body.velocity.x, body.velocity.y);
      if (speed > maxSpeed) maxSpeed = speed;

      // Pure table felt rolling deceleration
      if (speed > 0) {
        if (speed < 0.15) {
          Body.setVelocity(body, { x: 0, y: 0 });
          Body.setAngularVelocity(body, 0);
        } else {
          // Linear deceleration across felt cloth
          const decel = 0.988;
          Body.setVelocity(body, {
            x: body.velocity.x * decel,
            y: body.velocity.y * decel,
          });
        }
      }

      // Hard boundary margins for catastrophic tunneling guard (deep outside the cushion rails)
      const outerMinX = 25;
      const outerMaxX = TABLE_WIDTH - 25;
      const outerMinY = 15;
      const outerMaxY = TABLE_HEIGHT - 15;

      const isNearAnyPocket = POCKETS.some((p) => {
        return (
          Math.hypot(body.position.x - p.x, body.position.y - p.y) <
          p.radius * 2.2
        );
      });

      if (!isNearAnyPocket) {
        if (body.position.x < outerMinX) {
          Body.setPosition(body, { x: outerMinX, y: body.position.y });
          if (body.velocity.x < 0)
            Body.setVelocity(body, {
              x: -body.velocity.x * 0.85,
              y: body.velocity.y,
            });
        } else if (body.position.x > outerMaxX) {
          Body.setPosition(body, { x: outerMaxX, y: body.position.y });
          if (body.velocity.x > 0)
            Body.setVelocity(body, {
              x: -body.velocity.x * 0.85,
              y: body.velocity.y,
            });
        }

        if (body.position.y < outerMinY) {
          Body.setPosition(body, { x: body.position.x, y: outerMinY });
          if (body.velocity.y < 0)
            Body.setVelocity(body, {
              x: body.velocity.x,
              y: -body.velocity.y * 0.85,
            });
        } else if (body.position.y > outerMaxY) {
          Body.setPosition(body, { x: body.position.x, y: outerMaxY });
          if (body.velocity.y > 0)
            Body.setVelocity(body, {
              x: body.velocity.x,
              y: -body.velocity.y * 0.85,
            });
        }
      }
    });

    if (maxSpeed < 0.15) {
      lowSpeedFrames += 1;
    } else {
      lowSpeedFrames = 0;
    }

    // Still moving if maxSpeed is above threshold AND hasn't been low speed for 5 consecutive frames
    const isStillMoving = maxSpeed > 0.15 && lowSpeedFrames < 5;

    if (!isStillMoving) {
      // Crisp zeroing of all residual momentum
      ballsMap.forEach((body) => {
        Body.setVelocity(body, { x: 0, y: 0 });
        Body.setAngularVelocity(body, 0);
      });
      lowSpeedFrames = 0;
    }

    return {
      pocketedIds: [...newlyPocketedIds],
      hasCollisions: hasCollisionsThisTick,
      isStillMoving,
      firstContactBallId,
      cushionHitAfterContact,
    };
  };

  // 5. Apply Cue Shot Impulse with English / Spin
  const applyShot = (
    cueAngle: number,
    power: number,
    englishX: number = 0,
    englishY: number = 0,
  ) => {
    firstContactBallId = null;
    cushionHitAfterContact = false;

    const cueBody = ballsMap.get(0);
    if (!cueBody) return;

    // Store active spin
    spinAngular = englishX;
    spinLinear = englishY;

    // Force magnitude scale proportional to power (0 to 100)
    // Scaled up for authentic realistic break shots & solid pocketing impact
    const forceMagnitude = (power / 100) * 0.125;

    // Angle of force application directly matches the aimed line
    const forceAngle = cueAngle;

    const force = {
      x: Math.cos(forceAngle) * forceMagnitude,
      y: Math.sin(forceAngle) * forceMagnitude,
    };

    Body.applyForce(cueBody, cueBody.position, force);
    // Apply initial angular spin
    Body.setAngularVelocity(cueBody, englishX * 0.25);
  };

  // 6. Synchronize Ball Positions back into state
  const syncBallPositions = (balls: BidaBall[]) => {
    balls.forEach((b) => {
      const body = ballsMap.get(b.id);
      if (body) {
        b.x = body.position.x;
        b.y = body.position.y;
        b.vx = body.velocity.x;
        b.vy = body.velocity.y;
        b.rotation = body.angle;
      }
    });
  };

  const destroy = () => {
    Composite.clear(world, false);
    Engine.clear(engine);
    ballsMap.clear();
  };

  return {
    engine,
    ballsMap,
    step,
    applyShot,
    syncBallPositions,
    destroy,
  };
}

/**
 * Engine switch with instant rollback: flip BIDA_ENGINE_KIND to "matter" to
 * return to the legacy matter-js simulation (kept intact above).
 */
export type BidaEngineKind = "custom" | "matter";

export const BIDA_ENGINE_KIND: BidaEngineKind = "custom";

/** Common simulation surface used by use-bida-game, whichever engine runs. */
export interface BidaSimulation {
  step: () => SimulationStepResult;
  applyShot: (
    cueAngle: number,
    power: number,
    englishX?: number,
    englishY?: number,
  ) => void;
  syncBallPositions: (balls: BidaBall[]) => void;
  /** Teleport a ball (ball-in-hand / pre-shot placement), zeroing its motion. */
  placeBall: (ballId: number, x: number, y: number) => void;
  destroy: () => void;
}

export function createBidaSimulation(initialBalls: BidaBall[]): BidaSimulation {
  if (BIDA_ENGINE_KIND === "custom") {
    return createPoolSimulation(initialBalls);
  }
  const sim = createMatterPoolSimulation(initialBalls);
  return {
    step: sim.step,
    applyShot: sim.applyShot,
    syncBallPositions: sim.syncBallPositions,
    destroy: sim.destroy,
    placeBall: (ballId, x, y) => {
      const body = sim.ballsMap.get(ballId);
      if (body) {
        Matter.Body.setPosition(body, { x, y });
        Matter.Body.setVelocity(body, { x: 0, y: 0 });
        Matter.Body.setAngularVelocity(body, 0);
      }
    },
  };
}

/**
 * Nearest free position to the spot on the long axis: toward the foot cushion
 * first, then toward the head. Only the spot itself and the points touching
 * another ball can be nearest, so those are the only candidates.
 */
function findFreeSpotX(balls: BidaBall[], ballId: number, spotX: number) {
  const axisY = TABLE_HEIGHT / 2;
  const clearance = BALL_RADIUS * 2 + 0.1;
  const others = balls.filter((ball) => ball.id !== ballId && !ball.isPocketed);
  const candidates = [spotX];
  others.forEach((ball) => {
    const offsetY = Math.abs(ball.y - axisY);
    if (offsetY >= clearance) return;
    const offsetX = Math.sqrt(clearance ** 2 - offsetY ** 2);
    candidates.push(ball.x + offsetX, ball.x - offsetX);
  });
  const free = candidates.filter(
    (x) =>
      x >= PLAY_AREA.left + BALL_RADIUS &&
      x <= PLAY_AREA.right - BALL_RADIUS &&
      others.every(
        (ball) => Math.hypot(ball.x - x, ball.y - axisY) >= clearance - 1e-6,
      ),
  );
  const towardFoot = free.filter((x) => x >= spotX);
  if (towardFoot.length > 0) return Math.min(...towardFoot);
  return free.length > 0 ? Math.max(...free) : spotX;
}

function respotBall(
  balls: BidaBall[],
  type: BidaBallType,
  spotX: number,
): BidaBall[] {
  return balls.map((ball) =>
    ball.type === type
      ? {
          ...ball,
          x: findFreeSpotX(balls, ball.id, spotX),
          y: TABLE_HEIGHT / 2,
          vx: 0,
          vy: 0,
          isPocketed: false,
        }
      : ball,
  );
}

export function respawnCueBall(balls: BidaBall[]): BidaBall[] {
  return respotBall(balls, BidaBallType.CUE, TABLE_WIDTH * 0.25);
}

export function respotEightBall(balls: BidaBall[]): BidaBall[] {
  return respotBall(balls, BidaBallType.EIGHT_BALL, TABLE_WIDTH * 0.68);
}
