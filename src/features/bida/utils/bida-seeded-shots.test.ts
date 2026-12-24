import { expect, it } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { findShotProblem } from "./seeded-shots";

/**
 * AC-27 asks for 10,000 shots: ten ranges of 1,000 that may run side by side.
 *
 *   BIDA_SEED_RANGE=0 bun test src/features/bida/utils/bida-seeded-shots.test.ts
 *
 * for ranges 0 to 9. Without the variable only 200 shots run, which does not
 * prove AC-27. Failing seeds are saved in test-results/bida-seeds; play one
 * again with findShotProblem(seed).
 */
const RANGE_SIZE = 1000;
const QUICK_SIZE = 200;
const range = process.env.BIDA_SEED_RANGE;
const isFullRange = range !== undefined && range !== "";
const firstSeed = isFullRange ? Number(range) * RANGE_SIZE : 0;
const seedCount = isFullRange ? RANGE_SIZE : QUICK_SIZE;

it(`AC-27 (seeds ${firstSeed} to ${firstSeed + seedCount - 1}): balls never break the table`, () => {
  expect(Number.isInteger(firstSeed)).toBe(true);
  const failures: Array<{ seed: number; problem: string }> = [];
  for (let seed = firstSeed; seed < firstSeed + seedCount; seed += 1) {
    const problem = findShotProblem(seed);
    if (problem) failures.push({ seed, problem });
  }
  if (failures.length > 0) {
    mkdirSync("test-results/bida-seeds", { recursive: true });
    writeFileSync(
      `test-results/bida-seeds/from-${firstSeed}.json`,
      JSON.stringify(failures, null, 2),
    );
  }
  expect(failures).toEqual([]);
}, 120_000);
