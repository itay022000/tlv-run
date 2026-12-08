// אקראיות עם seed: אותו seed נותן תמיד אותו רצף, ולכן אותו מסלול בכל ריצה.
export function createRandom(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + (max - min) * next(),
    int: (min, max) => Math.floor(min + (max - min + 1) * next()), // כולל שני הקצוות
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    weighted(weights) {
      // weights: { key: weight }
      let r = next() * Object.values(weights).reduce((s, w) => s + w, 0);
      for (const [k, w] of Object.entries(weights)) {
        if ((r -= w) <= 0) return k;
      }
      return Object.keys(weights)[0];
    },
  };
}
