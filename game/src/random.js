// A small seeded random number generator (xorshift32): the same seed gives the same
// scattered stars, gull and wave phase, which is what makes the screenshot scenes
// repeatable. The game never needs randomness for its rules, only for its paint.

export function createRandom(seed) {
  let a = (seed | 0) || 1;
  return function random() {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    return ((a >>> 0) / 4294967296);
  };
}
