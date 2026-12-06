// בונה מראש את "ציר הזמן" של שלב: איפה כל מכשול וכל פריט, לפי חוקי האפיון.
// המסלול קבוע לכל שלב (seed קבוע), ולכן זהה בכל ריצה.
import { CONFIG } from '../config.js';
import { createRandom } from '../core/Random.js';

export function buildLevel(level) {
  const L = CONFIG.levels[level.id];
  const rnd = createRandom(L.seed);
  const speed = CONFIG.run.baseSpeed;
  const length = speed * CONFIG.run.levelSeconds; // ריצה נקייה = בדיוק 90 שניות
  const checkpoint = length * L.checkpointFraction;
  const cpClear = speed * L.checkpointClearSeconds;
  const end = length - speed * CONFIG.run.finishClearSeconds;
  const challengeAt = length * L.challengeStartFraction;
  const lanes = CONFIG.lanes.count;

  // ---------- מכשולים ----------
  const obstacles = [];
  let d = speed * CONFIG.run.startDelaySeconds;
  let lastKind = null;
  let sameKindRun = 0;
  while (d < end) {
    if (Math.abs(d - checkpoint) < cpClear) {
      d = checkpoint + cpClear;
      continue;
    }
    // העלייה בתדירות הדרגתית ורציפה, עד תחילת האתגר
    const p = Math.min(1, d / challengeAt);
    const spacingSec = L.spacingStart + (L.spacingEnd - L.spacingStart) * p;

    let kind = rnd.weighted(L.mix);
    if (kind === lastKind && sameKindRun >= 2) kind = rnd.weighted(L.mix); // פחות חזרות ברצף
    sameKindRun = kind === lastKind ? sameKindRun + 1 : 1;
    lastKind = kind;

    const def = level.obstacles[kind];
    let laneList;
    if (kind !== 'block' && rnd.chance(L.fullWidthChance)) {
      laneList = [...Array(lanes).keys()]; // מתפרס על כל הנתיבים: חייבים לקפוץ / לגלוש
    } else {
      laneList = [rnd.int(0, lanes - 1)];
    }
    // חוק קבוע: תמיד נשאר נתיב פנוי. מכשולי block לא חוסמים יותר מנתיב אחד כאן (חסימה כפולה אסורה בשלב 1)
    obstacles.push({ d, kind, def, lanes: laneList });
    d += spacingSec * speed;
  }

  // ---------- פריטים בשובלים ----------
  const items = [];
  const I = CONFIG.items;
  const trailStep = I.trailEverySeconds * speed;
  const trailSpan = (I.trailLength - 1) * I.spacing;
  const jumpRange = CONFIG.jump.duration * speed; // מרחק שהדמות עוברת בקפיצה
  for (let s = speed * 1.2; s < end - trailSpan; s += trailStep) {
    // המכשול הראשון שנמצא בטווח השובל
    const near = obstacles.find((o) => o.d > s - 2 && o.d < s + trailSpan + 2);
    if (near && near.kind === 'low') {
      // קשת מעל מכשול נמוך: נאספת בקפיצה בזמן
      const lane = rnd.pick(near.lanes);
      const n = I.trailLength;
      const arcSpacing = (jumpRange * 0.8) / (n - 1);
      for (let k = 0; k < n; k++) {
        const off = (k - (n - 1) / 2) * arcSpacing;
        const x = (off + jumpRange / 2) / jumpRange; // 0..1 לאורך הקפיצה
        const h = I.height + 4 * CONFIG.jump.height * x * (1 - x) * 0.85;
        items.push({ d: near.d + off, lane, h });
      }
    } else if (near && near.kind === 'high') {
      // שובל נמוך מתחת למכשול גבוה: נאסף בגלישה
      const lane = rnd.pick(near.lanes);
      for (let k = 0; k < I.trailLength; k++) {
        items.push({ d: near.d + (k - (I.trailLength - 1) / 2) * I.spacing * 0.7, lane, h: I.lowHeight });
      }
    } else {
      // קו ישר בנתיב שלא חסום בטווח השובל
      const blocked = new Set();
      for (const o of obstacles) {
        if (o.d > s - 7 && o.d < s + trailSpan + 3) o.lanes.forEach((l) => blocked.add(l)); // לא מיד אחרי מכשול באותו נתיב
      }
      const free = [...Array(lanes).keys()].filter((l) => !blocked.has(l));
      if (!free.length) continue;
      const lane = rnd.pick(free);
      for (let k = 0; k < I.trailLength; k++) {
        items.push({ d: s + k * I.spacing, lane, h: I.height });
      }
    }
  }
  items.sort((a, b) => a.d - b.d);
  items.forEach((it, i) => { it.id = i; it.collected = false; });
  obstacles.forEach((o, i) => { o.id = i; });

  return { length, checkpoint, challengeAt, obstacles, items, totalItems: items.length };
}
