export interface SeededRng {
  next(): number;
  int(exclusiveMax: number): number;
  pick<T>(items: readonly T[]): T;
}

/** mulberry32: 32-bit state, identical output on every JavaScript runtime. */
export function createSeededRng(seed: number): SeededRng {
  let state = seed >>> 0;

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };

  const int = (exclusiveMax: number) => {
    if (!Number.isInteger(exclusiveMax) || exclusiveMax <= 0) {
      throw new Error(
        `int() needs a positive integer, received ${exclusiveMax}`,
      );
    }
    return Math.floor(next() * exclusiveMax);
  };

  return { next, int, pick: (items) => items[int(items.length)] };
}
