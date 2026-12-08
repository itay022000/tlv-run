// בונה מראש את "ציר הזמן" של שלב: איפה כל מכשול, פריט ובונוס, לפי חוקי האפיון.
// המסלול קבוע לכל שלב (seed קבוע), ולכן זהה בכל ריצה. רק סוג הבונוס מוגרל בכל ריצה (ב-Game).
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
  const allLanes = [...Array(lanes).keys()];

  // ---------- מכשולים רגילים (עד תחילת האתגר) ----------
  const obstacles = [];
  let d = speed * CONFIG.run.startDelaySeconds;
  let lastKind = null;
  let sameKindRun = 0;
  while (d < challengeAt) {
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
      laneList = [...allLanes]; // מתפרס על כל הנתיבים: חייבים לקפוץ / לגלוש
    } else {
      laneList = [rnd.int(0, lanes - 1)];
    }
    // חוק קבוע: תמיד נשאר נתיב פנוי. מכשולי block לא חוסמים יותר מנתיב אחד כאן (חסימה כפולה אסורה בשלב 1)
    obstacles.push({ d, kind, def, lanes: laneList });
    d += spacingSec * speed;
  }

  // ---------- אתגר הדקה ה-90 ----------
  const C = L.challenge;
  // העגלה מעט אחרי תחילת האתגר, במקום פנוי מפנסים ודקלים בצד הדק
  const cart = { d: challengeAt + (C ? C.cartOffsetMeters : 0) };
  if (C && level.challenge) {
    const ch = level.challenge;
    const cStart = cart.d + C.leadInSeconds * speed;
    let g = cStart;
    let lastLane = -1;
    let diveIntroduced = false;
    let lastWasDive = false;
    while (g < end) {
      const p = Math.min(1, (g - cStart) / (end - cStart));
      const spacingSec = C.spacingStart + (C.spacingEnd - C.spacingStart) * p;
      const scale = C.baseScale * (1 + C.lateScale * p);
      let dive = false;
      if (p >= C.diveFromFraction && !lastWasDive) {
        // השחף הצולל הראשון מופיע בוודאות, כדי שיהיה ברור שמשהו השתנה
        dive = !diveIntroduced || rnd.chance(C.diveChance);
        diveIntroduced = true;
      }
      if (dive) {
        obstacles.push({ d: g, kind: 'high', def: ch.dive, lanes: [...allLanes], scale, challenge: true });
      } else {
        // שחף שנוחת: בנתיב אחר מהשחף הנוחת הקודם, כך שעוברים בזיגזג
        const choices = allLanes.filter((l) => l !== lastLane);
        const lane = rnd.pick(choices);
        lastLane = lane;
        obstacles.push({ d: g, kind: 'block', def: ch.land, lanes: [lane], scale, challenge: true });
      }
      lastWasDive = dive;
      g += spacingSec * speed;
    }
  }

  // ---------- בונוסים: אחד בהתחלה, אחד לפני נקודת השמירה ואחד לפני האתגר ----------
  // תמיד במקום שדורש קצת מאמץ, אבל אף פעם לא בלתי אפשרי, ותמיד גלוי מרחוק. סדר העדיפות:
  // מעל מכשול נמוך בנתיב אחד (קופצים), מתחת למכשול גבוה בנתיב אחד (גולשים), ואז מעל / מתחת למכשול רחב
  const B = CONFIG.bonus;
  const bonuses = [];
  const targets = [
    B.firstAtSeconds * speed,
    checkpoint - B.beforeCheckpointSeconds * speed,
    challengeAt - B.beforeChallengeSeconds * speed,
  ];
  // הבונוס נגמר לפני האתגר, גם בסקייטבורד (שמכפיל את המהירות)
  const lastBonusD = challengeAt - B.seconds * B.skateSpeedFactor * speed - speed;
  for (const target of targets) {
    const win = B.searchSeconds * speed;
    const near = obstacles
      .filter((o) => !o.challenge && !o.bonus && o.kind !== 'block' && Math.abs(o.d - target) < win && o.d < lastBonusD)
      .sort((a, b) => Math.abs(a.d - target) - Math.abs(b.d - target));
    const o = near.find((x) => x.kind === 'low' && x.lanes.length === 1)
      || near.find((x) => x.kind === 'high' && x.lanes.length === 1)
      || near[0];
    if (o) {
      o.bonus = true;
      const h = o.kind === 'low' ? B.highHeight : CONFIG.items.lowHeight;
      bonuses.push({ d: o.d, lane: rnd.pick(o.lanes), h, over: o });
    } else {
      bonuses.push({ d: Math.min(target, lastBonusD), lane: 1, h: B.groundHeight });
    }
  }
  bonuses.sort((a, b) => a.d - b.d);
  bonuses.forEach((b, i) => { b.id = i; b.collected = false; });

  // ---------- פריטים בשובלים ----------
  const items = [];
  const I = CONFIG.items;
  const trailSpan = (I.trailLength - 1) * I.spacing;
  const jumpRange = CONFIG.jump.duration * speed; // מרחק שהדמות עוברת בקפיצה
  const usedGaps = new Set();
  const nearOf = (s) => obstacles.find((o) => o.d > s - 2 && o.d < s + trailSpan + 2);

  // קשת מעל מכשול נמוך: נאספת בקפיצה בזמן
  const arcTrail = (o) => {
    const lane = rnd.pick(o.lanes);
    const n = I.trailLength;
    const arcSpacing = (jumpRange * 0.8) / (n - 1);
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * arcSpacing;
      const x = (off + jumpRange / 2) / jumpRange; // 0..1 לאורך הקפיצה
      const h = I.height + 4 * CONFIG.jump.height * x * (1 - x) * 0.85;
      items.push({ d: o.d + off, lane, h });
    }
  };
  // שובל נמוך מתחת למכשול גבוה: נאסף בגלישה
  const lowTrail = (o) => {
    const lane = rnd.pick(o.lanes);
    for (let k = 0; k < I.trailLength; k++) {
      items.push({ d: o.d + (k - (I.trailLength - 1) / 2) * I.spacing, lane, h: I.lowHeight });
    }
  };
  // שובל שעובר מנתיב לנתיב: מתחיל בנתיב של המכשול החוסם, ועובר לנתיב פנוי ממש בזמן
  const switchTrail = (o) => {
    const L0 = o.lanes[0];
    const others = obstacles.filter((x) => x !== o && Math.abs(x.d - o.d) < speed * 2.2);
    const options = [L0 - 1, L0 + 1].filter((l) => l >= 0 && l < lanes &&
      !others.some((x) => x.kind === 'block' && x.lanes.includes(l)));
    if (!options.length) return false;
    const L1 = rnd.pick(options);
    const front = o.d - o.def.hitbox.depth / 2;
    // שני פריטים בנתיב המכשול, רווח של יחידה אחת (מקום ריק) ואז המכשול. שאר השובל ממשיך בנתיב הפנוי, לצד המכשול
    const lastInLane = front - (I.switchTrailGapUnits + 1) * I.spacing;
    for (let k = 0; k < I.trailLength; k++) {
      const dd = lastInLane + (k - 1) * I.spacing;
      items.push({ d: dd, lane: k < 2 ? L0 : L1, h: I.height });
    }
    return true;
  };
  // קו ישר: תמיד ברווח שבין שני מכשולים, ולא במקביל למכשול באף נתיב
  const straightTrail = (s) => {
    const mid = s + trailSpan / 2;
    const prev = [...obstacles].reverse().find((o) => o.d <= mid);
    const next = obstacles.find((o) => o.d > mid);
    const from = prev ? prev.d : 0;
    const to = next ? next.d : end;
    const key = `${from}`;
    if (usedGaps.has(key)) return;
    const clear = I.obstacleClearSeconds * speed;
    if (to - from < trailSpan + 2 * clear) return;
    usedGaps.add(key);
    const start = (from + to) / 2 - trailSpan / 2;
    // לא מובילים את השחקן אל הנתיב של המכשול הבא
    const isBlockLane = (o, l) => o && o.kind === 'block' && o.lanes.includes(l);
    let free = allLanes.filter((l) => !isBlockLane(next, l) && !isBlockLane(prev, l));
    if (!free.length) free = allLanes.filter((l) => !isBlockLane(next, l));
    const lane = rnd.pick(free);
    for (let k = 0; k < I.trailLength; k++) {
      items.push({ d: start + k * I.spacing, lane, h: I.height });
    }
  };

  const usedObstacles = new Set();
  const trailFor = (s, allowStraight) => {
    const near = nearOf(s);
    if (near && usedObstacles.has(near)) return;
    if (near && near.bonus) {
      // מכשול עם בונוס: השובל לא מתקצר ולא נצמד לבונוס. שובל רגיל באורך מלא, ברווח שלפני המכשול
      if (allowStraight) straightTrail(near.d - trailSpan - 2 * I.obstacleClearSeconds * speed);
      usedObstacles.add(near);
      return;
    }
    if (near && near.kind === 'low') { arcTrail(near); usedObstacles.add(near); return; }
    if (near && near.kind === 'high') { lowTrail(near); usedObstacles.add(near); return; }
    if (near && near.kind === 'block' && !near.bonus && switchTrail(near)) { usedObstacles.add(near); return; }
    if (allowStraight) straightTrail(s);
  };

  // השלב הרגיל: שובל כל כמה שניות
  for (let s = speed * 1.2; s < challengeAt - trailSpan; s += I.trailEverySeconds * speed) trailFor(s, true);
  // האתגר: פחות שובלים, ורק כאלה שקשורים לשחפים (גלישה מתחת לצוללים, זיגזג בין הנוחתים)
  if (C) {
    const cStart = cart.d + C.leadInSeconds * speed;
    const gulls = obstacles.filter((o) => o.challenge);
    for (let s = cStart; s < end - trailSpan; s += C.trailEverySeconds * speed) {
      // השחף הקרוב ביותר לנקודה (שעוד אין לו שובל)
      const g = gulls.filter((o) => !usedObstacles.has(o) && o.d - trailSpan > s - speed)
        .sort((a, b) => Math.abs(a.d - s) - Math.abs(b.d - s))[0];
      if (!g) continue;
      if (g.kind === 'high') lowTrail(g);
      else if (!switchTrail(g)) continue;
      usedObstacles.add(g);
    }
  }

  items.sort((a, b) => a.d - b.d);
  items.forEach((it, i) => { it.id = i; it.collected = false; });
  obstacles.forEach((o, i) => { o.id = i; });

  return {
    length, checkpoint, challengeAt, cart, obstacles, items, bonuses,
    totalItems: items.length,
  };
}
