// בונה מראש את "ציר הזמן" של שלב: איפה כל מכשול, פריט ובונוס, לפי חוקי האפיון.
// המסלול נבנה מחדש בכל ריצה (seed חדש), לפי אותם חוקים: המבנה (נקודת שמירה, אתגר, בונוסים) קבוע, והנתיבים משתנים.
// בחזרה לנקודת השמירה המסלול לא משתנה. סוג הבונוס מוגרל בנפרד (ב-Game).
import { CONFIG } from '../config.js';
import { createRandom } from '../core/Random.js';

export function buildLevel(level, seed, opts = {}) {
  const L = CONFIG.levels[level.id];
  const rnd = createRandom(seed ?? L.seed);
  const speed = L.speed || CONFIG.run.baseSpeed; // המהירות עולה קלות משלב לשלב (האפיון, החלטה 1)
  const length = speed * CONFIG.run.levelSeconds; // ריצה נקייה = בדיוק 90 שניות
  const checkpoint = length * L.checkpointFraction;
  const cpClear = speed * L.checkpointClearSeconds;
  const end = length - speed * CONFIG.run.finishClearSeconds;
  // מי שרץ אחרי הרץ בסוף (המוכר ביפו, הצ'יוואווה ברוטשילד) רץ בקטע נקי: המכשול האחרון של האתגר
  // מגיע 1 עד 2 שניות לפני שהוא מופיע (config.js: chaser.gapMinSeconds / gapMaxSeconds)
  const chaserS = L.challenge?.chaserSeconds;
  const chaserAt = chaserS ? length - chaserS * speed : null;
  const challengeAt = length * L.challengeStartFraction;
  const lanes = CONFIG.lanes.count;
  const allLanes = [...Array(lanes).keys()];

  // ---------- מכשולים רגילים (עד תחילת האתגר) ----------
  const obstacles = [];
  let d = speed * CONFIG.run.startDelaySeconds;
  let lastKind = null;
  let sameKindRun = 0;
  // חסימה כפולה (שני נתיבים): רק בשלבים שמאפשרים, ולכל היותר פעם ב-X שניות (X מוגרל בטווח)
  const dbl = L.doubleBlock;
  let nextDoubleAt = dbl ? speed * rnd.range(dbl.minGapSeconds, dbl.maxGapSeconds) : Infinity;
  // מכשולים משולבים (מהטיילת ואילך): מעט זוגות בחצי השני של השלב. תמיד נשאר מעבר אפשרי
  const cmb = L.combos;
  let combosLeft = cmb ? cmb.max : 0;
  let nextComboAt = cmb ? challengeAt * cmb.fromFraction : Infinity;
  // זוגות של מכשולים גבוהים ברצף: מהטיילת ואילך (בשלבים עם מכשולים משולבים)
  const HP = CONFIG.highPairs;
  let pairsLeft = cmb ? HP.max : 0;
  let nextPairAt = challengeAt * HP.fromFraction;
  while (d < challengeAt) {
    if (Math.abs(d - checkpoint) < cpClear) {
      d = checkpoint + cpClear + 0.01; // מעט מעבר, כדי שעיגול של מספרים עשרוניים לא ייתקע כאן
      continue;
    }
    // העלייה בתדירות הדרגתית ורציפה, עד תחילת האתגר
    const p = Math.min(1, d / challengeAt);
    const spacingSec = L.spacingStart + (L.spacingEnd - L.spacingStart) * p;

    let kind = rnd.weighted(L.mix);
    if (kind === lastKind && sameKindRun >= 2) kind = rnd.weighted(L.mix); // פחות חזרות ברצף
    sameKindRun = kind === lastKind ? sameKindRun + 1 : 1;
    lastKind = kind;

    let def = level.obstacles[kind];
    let laneList;
    if (kind === 'block' && dbl && d >= nextDoubleAt && rnd.chance(dbl.chance)) {
      // חסימה כפולה: שני נתיבים צמודים. תמיד נשאר נתיב פנוי אחד
      const first = rnd.int(0, lanes - 2);
      laneList = [first, first + 1];
      nextDoubleAt = d + speed * rnd.range(dbl.minGapSeconds, dbl.maxGapSeconds);
    } else if (kind !== 'block' && (def.alwaysFullWidth || rnd.chance(L.fullWidthChance))) {
      laneList = [...allLanes]; // מתפרס על כל הנתיבים: חייבים לקפוץ / לגלוש
    } else {
      laneList = [rnd.int(0, lanes - 1)];
    }
    // שלב שבוחר בעצמו איזה מכשול חוסם (בטיילת: מי הולך ממול, לפי ההתקדמות בשלב)
    if (kind === 'block' && level.pickBlock) def = level.pickBlock({ p, lanes: laneList.length, rnd });
    // חוק קבוע: תמיד נשאר נתיב פנוי. מכשול חוסם לא חוסם יותר משני נתיבים
    const main = { d, kind, def, lanes: laneList };
    obstacles.push(main);
    if (kind !== 'block' && combosLeft > 0 && d >= nextComboAt && rnd.chance(cmb.chance)) {
      // זוג: אדם ממול בנתיב אחד, יחד עם מכשול גבוה (גולשים בנתיב אחר) או ערימת חול על שני הנתיבים האחרים (קופצים)
      const pdef = level.pickBlock ? level.pickBlock({ p, lanes: 1, rnd }) : level.obstacles.block;
      // מי שנכנס לנתיב מהצד (הרוכל בשוק) עומד בנתיב צדדי, כדי שלא יעבור דרך המכשול שבנתיב שלידו
      const personLane = pdef.lateral ? rnd.pick([0, lanes - 1]) : rnd.int(0, lanes - 1);
      if (kind === 'low') main.lanes = allLanes.filter((l) => l !== personLane);
      main.combo = true;
      main.avoidLanes = [personLane];
      // כשהאדם באמצע, שני הנתיבים האחרים לא צמודים: שני מכשולים נפרדים, אחד בכל צד,
      // ולא מכשול אחד רחב שנראה כאילו הוא חוסם גם את האמצע
      if (main.lanes.length === 2 && main.lanes[1] - main.lanes[0] > 1) {
        const right = main.lanes[1];
        main.lanes = [main.lanes[0]];
        obstacles.push({ d, kind, def, lanes: [right], combo: true, avoidLanes: [personLane] });
      }
      // שני מכשולים לא עומדים באותו מקום: אם המכשול הגבוה עובר גם מעל הנתיב של האדם,
      // האדם עומד צמוד לפניו (קודם עוקפים אותו, ומיד אחר כך גולשים)
      const pd = main.lanes.includes(personLane)
        ? d - ((def.hitbox.depth + pdef.hitbox.depth) / 2 + CONFIG.obstacleGap.adjacentMeters) : d;
      obstacles.push({ d: pd, kind: 'block', def: pdef, lanes: [personLane], combo: true });
      combosLeft--;
      nextComboAt = d + speed * cmb.minGapSeconds;
    }
    const pairD = d + HP.gapSeconds * speed;
    if (kind === 'high' && !main.combo && pairsLeft > 0 && d >= nextPairAt && pairD < challengeAt - speed && Math.abs(pairD - checkpoint) >= cpClear && rnd.chance(HP.chance)) {
      // מכשול גבוה שני, באותם נתיבים, קצת אחרי הראשון
      const second = { d: pairD, kind: 'high', def, lanes: [...main.lanes], pair: true };
      main.pair = true;
      obstacles.push(second);
      pairsLeft--;
      nextPairAt = d + speed * HP.minGapSeconds;
      d = second.d;
    }
    d += spacingSec * speed;
  }

  // ---------- אתגר הדקה ה-90 ----------
  // כל שלב בונה את האתגר שלו (level.challenge.plan). כאן רק המסגרת המשותפת
  const C = L.challenge;
  // נקודת הפתיחה של האתגר (בנמל: העגלה שמתהפכת), מעט אחרי תחילת האתגר
  const cart = { d: challengeAt + (C ? C.cartOffsetMeters || 0 : 0) };
  const cStart = cart.d + (C ? C.leadInSeconds * speed : 0);
  const extraItems = []; // פריטים שהאתגר מציב בעצמו (בדיזנגוף: פופקורן בדרך הנכונה)
  if (C && level.challenge?.plan) {
    // עם רודף: לולאת האתגר עוצרת gapMin שניות לפני שהוא מופיע (היא עוצרת spacingEnd לפני ה-end שהיא מקבלת)
    const planEnd = chaserAt ? chaserAt - (CONFIG.chaser.gapMinSeconds - C.spacingEnd) * speed : end;
    level.challenge.plan({ C, rnd, speed, start: cStart, end: planEnd, allLanes, obstacles, extraItems });
    if (chaserAt) {
      // אם המכשול האחרון יצא רחוק מדי מהרודף, הוא זז קדימה (המרווח שלפניו רק גדל)
      const chal = obstacles.filter((o) => o.challenge);
      const last = chal.reduce((a, o) => (!a || o.d > a.d ? o : a), null);
      const maxD = chaserAt - CONFIG.chaser.gapMaxSeconds * speed;
      if (last && last.d < maxD) last.d = maxD;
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
  // מוכר הפשפשים: בונוס רביעי באמצע בין הבונוס של נקודת השמירה לבונוס שלפני האתגר, עם פער של לפחות
  // minGapSeconds מכל אחד מהם (שלא יחפפו). כדי שיהיה מקום, שני אלה לא זזים זה לקראת זה בחיפוש המכשול
  const extra = opts.extraBonus;
  const minGap = (CONFIG.perks.flea.minBonusGapSeconds || 0) * speed;
  const place = (target, lo, hi) => {
    const win = B.searchSeconds * speed;
    const near = obstacles
      .filter((o) => !o.challenge && !o.bonus && !o.combo && !o.pair && o.kind !== 'block' && Math.abs(o.d - target) < win && o.d < lastBonusD && o.d >= lo && o.d <= hi)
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
  };
  targets.forEach((t, i) => place(t, extra && i === 2 ? t : -Infinity, extra && i === 1 ? t : Infinity));
  if (extra) {
    const [, b2, b3] = bonuses;
    const mid = (b2.d + b3.d) / 2;
    place(mid, b2.d + minGap, b3.d - minGap);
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
  // נתיב לשובל: לא נתיב שחסום על ידי מכשול אחר באותו מקום (מכשול משולב)
  const trailLane = (o) => rnd.pick(o.lanes.filter((l) => !(o.avoidLanes || []).includes(l)));
  const arcTrail = (o) => {
    const lane = trailLane(o);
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
    const lane = trailLane(o);
    for (let k = 0; k < I.trailLength; k++) {
      items.push({ d: o.d + (k - (I.trailLength - 1) / 2) * I.spacing, lane, h: I.lowHeight });
    }
  };
  // שובל שעובר מנתיב לנתיב: מתחיל בנתיב של המכשול החוסם, ועובר לנתיב פנוי ממש בזמן
  const switchTrail = (o) => {
    const L0 = rnd.pick(o.lanes);
    const others = obstacles.filter((x) => x !== o && Math.abs(x.d - o.d) < speed * 2.2);
    const options = [L0 - 1, L0 + 1].filter((l) => l >= 0 && l < lanes && !o.lanes.includes(l) &&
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
  // שלב צפוף במכשולים יכול לקבוע שובל בתדירות גבוהה יותר (בפלורנטין), כדי שמספר הפריטים יישאר דומה
  const every = L.trailEverySeconds || I.trailEverySeconds;
  for (let s = speed * 1.2; s < challengeAt - trailSpan; s += every * speed) trailFor(s, true);
  // האתגר: פחות שובלים, ורק כאלה שקשורים למכשולי האתגר (קשת מעל נמוך, גלישה מתחת לגבוה, זיגזג בחוסם)
  if (C) {
    const chal = obstacles.filter((o) => o.challenge && !o.noTrail);
    for (let s = cStart; s < end - trailSpan; s += C.trailEverySeconds * speed) {
      // מכשול האתגר הקרוב ביותר לנקודה (שעוד אין לו שובל)
      const g = chal.filter((o) => !usedObstacles.has(o) && o.d - trailSpan > s - speed)
        .sort((a, b) => Math.abs(a.d - s) - Math.abs(b.d - s))[0];
      if (!g) continue;
      if (g.kind === 'high') lowTrail(g);
      else if (g.kind === 'low') arcTrail(g);
      else if (!switchTrail(g)) continue;
      usedObstacles.add(g);
    }
  }

  items.push(...extraItems);
  items.sort((a, b) => a.d - b.d);
  // מגנט רק כשיש מה למשוך: לפחות שובל אחד בטווח שהמגנט יהיה פעיל
  for (const b of bonuses) {
    const reach = b.d + B.seconds * speed + B.magnetRange;
    b.magnetOk = items.filter((it) => it.d > b.d && it.d < reach).length >= B.magnetMinItems;
  }
  // בונוס "לב": בין נקודת השמירה לאתגר, על הקרקע בנתיב פנוי. מופיע רק כשחסר לב (המשחק מחליט כשהוא נכנס לטווח הראייה)
  const HB = CONFIG.heartBonus;
  const hTarget = checkpoint + (challengeAt - checkpoint) * HB.atFraction;
  const clearAt = (d, lane) => !obstacles.some((o) => (o.fork && Math.abs(o.d - d) < 60) || (Math.abs(o.d - d) < HB.clearMeters && o.lanes.includes(lane)))
    && !items.some((it) => it.lane === lane && Math.abs(it.d - d) < 3)
    && !bonuses.some((b) => Math.abs(b.d - d) < HB.awayFromBonusMeters);
  heart: for (let k = 0; k < 50; k++) {
    const d = hTarget + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 3;
    if (d < checkpoint + 20 || d > challengeAt - 30) continue;
    const off = rnd.pick([0, 1, 2]);
    for (const lane of [0, 1, 2].map((l) => (l + off) % 3)) {
      if (clearAt(d, lane)) { bonuses.push({ d, lane, h: B.groundHeight, heart: true, type: 'heart' }); break heart; }
    }
  }
  bonuses.sort((a, b) => a.d - b.d);
  bonuses.forEach((b, i) => { b.id = i; b.collected = false; });
  items.forEach((it, i) => { it.id = i; it.collected = false; });
  // מכשול נע (אנשים / רוכבים שבאים ממול) לא עובר דרך מכשול אחר: אם בדרך שלו, בנתיב שלו,
  // עומד מכשול אחר, הוא מועבר לנתיב פנוי, ואם אין כזה הוא יורד מהשלב
  const removed = clearMoverPaths(obstacles, lanes, items);
  removed.overlaps = clearOverlaps(obstacles, speed, lanes);
  removed.bonusesMoved = clearGroundBonuses({ obstacles, bonuses, items, speed, rnd, lanes, minGap: extra ? minGap : 0,
    regular: [B.firstAtSeconds * speed * 0.5, lastBonusD], heart: [checkpoint + 20, challengeAt - 30] });

  obstacles.sort((a, b) => a.d - b.d);
  obstacles.forEach((o, i) => { o.id = i; });

  return {
    length, checkpoint, challengeAt, cart, obstacles, items, bonuses, speed,
    totalItems: items.length,
    moverFixes: removed,
  };
}

// רשת ביטחון: שני מכשולים שחולקים נתיב לא עומדים זה בתוך זה. אם קרה, היותר מאוחר (שאינו חלק מאתגר או פיצול) יורד
function clearOverlaps(obstacles, speed, laneCount) {
  let n = 0;
  // וחוק קבוע: מכשולים חוסמים שקרובים זה לזה לא סוגרים יחד את כל הנתיבים
  const W = CONFIG.obstacleGap.blockWindowSeconds * speed;
  for (let i = 0; i < obstacles.length; i++) {
    const x = obstacles[i];
    if (x.kind !== 'block' || x.fork || x.challenge) continue;
    const lanes = new Set(x.lanes);
    for (const o of obstacles) if (o !== x && o.kind === 'block' && !o.fork && Math.abs(o.d - x.d) < W) o.lanes.forEach((l) => lanes.add(l));
    if (lanes.size >= laneCount) { obstacles.splice(i, 1); i--; n++; }
  }
  const gap = CONFIG.obstacleGap.adjacentMeters;
  obstacles.sort((a, b) => a.d - b.d);
  for (let i = 0; i < obstacles.length; i++) {
    for (let j = i + 1; j < obstacles.length; j++) {
      const a = obstacles[i], c = obstacles[j];
      if (c.d - a.d > 8) break;
      if (a.fork || c.fork || !a.lanes.some((l) => c.lanes.includes(l))) continue;
      if (c.d - a.d >= (a.def.hitbox.depth + c.def.hitbox.depth) / 2 + gap) continue;
      const drop = c.challenge && !a.challenge ? i : j;
      if (obstacles[drop].challenge) continue;
      obstacles.splice(drop, 1);
      n++;
      j--;
      if (drop === i) { i--; break; }
    }
  }
  return n;
}

// הטווח שבו מכשול נע נראה ונע לקראת הרץ: כמה מטרים לפני נקודת המפגש הוא מתחיל
function moverReach(o) {
  const v = o.def.moveSpeed?.() || 0;
  if (v <= 0) return 0;
  const seconds = (o.def.viewSeconds || CONFIG.view.obstacleSeconds) * CONFIG.bonus.skateViewFactor; // הכי רחוק שרואים (סקייטבורד)
  return v * seconds + CONFIG.movers.pathMarginMeters;
}

export function clearMoverPaths(obstacles, laneCount = 3, items = []) {
  const fixes = { moved: 0, removed: 0 };
  const M = CONFIG.movers;
  const blocks = (m, lanes, reach) => obstacles.some((o) => o !== m && !o.def.moveSpeed?.()
    && o.d > m.d - M.pathMarginMeters && o.d <= m.d + reach && o.lanes.some((l) => lanes.includes(l)));
  // בנקודת המפגש חייב להישאר נתיב פנוי (או מכשול נמוך / גבוה שעוברים בו)
  const leavesWay = (m, lanes) => {
    const near = obstacles.filter((o) => o !== m && Math.abs(o.d - m.d) < M.sameSpotMeters);
    for (let l = 0; l < laneCount; l++) {
      if (lanes.includes(l)) continue;
      if (!near.some((o) => o.lanes.includes(l) && o.kind === 'block')) return true;
    }
    return false;
  };
  // מי שנכנס לנתיב מהצד: בנתיב האמצעי הוא חוצה נתיב צדדי, אז נבחר הצד שבו אין מכשול באותה נקודה
  const mid = (laneCount - 1) / 2;
  for (const m of [...obstacles]) {
    if (!m.def.lateral || m.lanes.length !== 1 || m.lanes[0] !== mid) continue;
    const free = [-1, 1].filter((side) => !obstacles.some((o) => o !== m && o.lanes.includes(mid + side) && Math.abs(o.d - m.d) < M.sameSpotMeters));
    if (free.length) m.side = free[m.d % 2 < 1 ? 0 : free.length - 1];
    else { obstacles.splice(obstacles.indexOf(m), 1); fixes.removed++; }
  }
  for (const m of [...obstacles]) {
    const reach = moverReach(m);
    if (!reach || !blocks(m, m.lanes, reach)) continue;
    let fixed = false;
    if (m.lanes.length === 1 && !m.combo) {
      for (let l = 0; l < laneCount && !fixed; l++) {
        if (l === m.lanes[0] || blocks(m, [l], reach) || !leavesWay(m, [l])) continue;
        // הנתיב החדש פנוי גם בנקודת המפגש עצמה: בלי מכשול אחר ובלי פריטים
        if (obstacles.some((o) => o !== m && o.lanes.includes(l) && Math.abs(o.d - m.d) < M.sameSpotMeters)) continue;
        if (items.some((it) => it.lane === l && it.d > m.d - M.sameSpotMeters && it.d < m.d + reach)) continue;
        m.lanes = [l];
        fixed = true;
        fixes.moved++;
      }
    }
    if (!fixed) {
      obstacles.splice(obstacles.indexOf(m), 1);
      fixes.removed++;
    }
  }
  return fixes;
}

// בונוס על הקרקע (וגם בונוס הלב): בנתיב שלו אין מכשול צמוד לפניו או אחריו, כדי שאפשר יהיה לתפוס אותו בלי להיפגע.
// רץ אחרי כל הזזות המכשולים. בונוס שאינו פנוי עובר למקום קרוב, בנתיב פנוי אקראי
function clearGroundBonuses({ obstacles, bonuses, items, speed, rnd, lanes, regular, heart, minGap = 0 }) {
  const B = CONFIG.bonus;
  const before = B.clearBeforeSeconds * speed;
  const after = B.clearAfterSeconds * speed;
  const trailGap = B.trailGapSeconds * speed;
  const isClear = (b, d, lane) => !obstacles.some((o) => {
    if (o.fork) return Math.abs(o.d - d) < 60; // לא ליד פיצול בדיזנגוף
    if (!(o.lanes.includes(lane) || o.def.lateral)) return false; // מי שחוצה מהצד: חוסם את כל הנתיבים
    const hd = (o.def.hitbox?.depth || 2) / 2;
    return o.d + hd > d - before && o.d - hd < d + after;
  })
    // לא ליד שובל באף נתיב: אחרת צריך לבחור בין הבונוס לפריטים
    && !items.some((it) => Math.abs(it.d - d) < trailGap)
    // ...ולא קרוב לבונוס אחר (מוכר הפשפשים: לפחות minGap בין בונוסים רגילים, שלא יחפפו)
    && !bonuses.some((x) => x !== b && Math.abs(x.d - d) < (b.heart || x.heart ? 20 : Math.max(20, minGap)));
  let moved = 0;
  for (const b of bonuses) {
    if (b.over) continue; // מעל / מתחת למכשול: ככה תוכנן
    const off = rnd.int(0, lanes - 1);
    const order = [...Array(lanes).keys()].map((l) => (l + off) % lanes); // נתיב התחלה אקראי
    if (!b.heart) {
      // בונוס רגיל על הקרקע: נתיב אקראי מבין הפנויים (לא תמיד באמצע)
      const l = order.find((ln) => isClear(b, b.d, ln));
      if (l !== undefined) { b.lane = l; continue; }
    } else if (isClear(b, b.d, b.lane)) continue;
    const [lo, hi] = b.heart ? heart : regular;
    const search = () => {
      for (let k = 1; k < 120; k++) {
        const d = b.d + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 2;
        if (d < lo || d > hi) continue;
        for (const ln of order) if (isClear(b, d, ln)) { b.d = d; b.lane = ln; moved++; return true; }
      }
      return false;
    };
    if (search()) continue;
    // אין מקום פנוי בסביבה: השובל שליד הבונוס יורד מהשלב (כולו, לא חצי שובל), כדי שבונוס ושובל לעולם לא יופיעו יחד
    const near = items.filter((it) => Math.abs(it.d - b.d) < trailGap);
    const drop = new Set();
    const grow = (it) => {
      if (drop.has(it)) return;
      drop.add(it);
      for (const o of items) if (o.lane === it.lane && Math.abs(o.d - it.d) <= CONFIG.items.spacing * 1.6) grow(o);
    };
    near.forEach(grow);
    for (let i = items.length - 1; i >= 0; i--) if (drop.has(items[i])) items.splice(i, 1);
    const l = order.find((ln) => isClear(b, b.d, ln));
    if (l !== undefined) b.lane = l; else search();
  }
  items.forEach((it, i) => { it.id = i; });
  bonuses.sort((a, b) => a.d - b.d);
  bonuses.forEach((b, i) => { b.id = i; });
  // מגנט רק כשיש מה למשוך (המיקום אולי השתנה)
  for (const b of bonuses) {
    const reach = b.d + B.seconds * speed + B.magnetRange;
    b.magnetOk = items.filter((it) => it.d > b.d && it.d < reach).length >= B.magnetMinItems;
  }
  return moved;
}
