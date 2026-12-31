// מכשולי הטיילת (שלב 2):
//  - ערימת חול (low): קופצים מעליה. בנתיב אחד או על כל הנתיבים.
//  - מתקן כושר (high): סולם קופים ירוק-צהוב בגובה הראש, מעל כל הנתיבים. גולשים מתחתיו.
//  - עומס אנשים (block, נע): רצי בוקר, זוגות, תיירים שעוצרים לצלם, ומשפחה של שלושה בשורה (שני נתיבים).
// אתגר הדקה ה-90 "מסדרון המטקות": זוגות שחקני מטקות (מופיעים רק באתגר), כדורים גבוהים ונמוכים, ובסוף האלוף בספידו.
// הכל בנוי בקוד (צורות Low-poly מקוריות).
import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { box, ball, cyl, rod, paint, merge, mesh } from '../../art/kit.js';
import { buildPerson, walk, SKINS, SHIRTS, PANTS, HAIRS } from '../../art/people.js';

const P = () => CONFIG.levels.promenade;
const pick = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length];

// ---------- ערימת חול ----------
const SAND = '#EAC98E';
const SAND_DARK = '#D7B074';
function sandMound(cx, w) {
  const parts = [];
  const m = ball(0.5, SAND, 0, 0, 0, 1);
  m.scale(w / 1.05, 0.95, 0.8);
  m.translate(cx, 0.02, 0);
  parts.push(m);
  const m2 = ball(0.3, SAND_DARK, 0, 0, 0, 1);
  m2.scale(1.3, 0.9, 1);
  m2.translate(cx - w * 0.22, 0.02, 0.22);
  parts.push(m2);
  return parts;
}
export const sandPile = {
  id: 'sandPile',
  kind: 'low',
  hitbox: { yMin: 0, yMax: 0.55, depth: 0.8 },
  build(width) {
    const laneW = CONFIG.lanes.width;
    const n = Math.max(1, Math.round(width / laneW));
    const parts = [];
    for (let i = 0; i < n; i++) {
      const cx = -width / 2 + laneW * (i + 0.5);
      parts.push(...sandMound(cx, laneW * 0.9));
      if (i === Math.floor(n / 2)) {
        // דלי ואת של ילדים, תקועים בחול
        parts.push(cyl(0.13, 0.1, 0.2, '#FF6B35', 8, cx + 0.35, 0.36, 0.05));
        parts.push(box(0.04, 0.32, 0.04, '#12A4B4', cx - 0.3, 0.4, 0.1));
        parts.push(box(0.12, 0.12, 0.03, '#12A4B4', cx - 0.3, 0.35, 0.1));
      }
    }
    return merge(parts);
  },
};

// ---------- מטקות ----------
// הכדור עף הלוך ושוב בין שני שחקנים בשני צידי הטיילת. התזמון מכוון כך שבדיוק כשהרץ מגיע,
// הכדור עובר מעל הנתיב שלו. high = בגובה הראש (גולשים), low = בגובה הברך (קופצים)
const BALL_GEO = () => ball(0.27, '#FFE94D', 0, 0, 0, 1);
const ballShadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false });
const ballShadowGeo = new THREE.CircleGeometry(0.28, 10).rotateX(-Math.PI / 2);

function matkotPlayer(seed, side, champion) {
  if (champion) {
    return buildPerson({
      skin: '#B8774A', speedo: true, speedoColor: '#E63946', hair: '#1B1B1B', belly: true,
      sunglasses: true, mustache: true, chain: true, height: 2.0, item: 'paddle',
    });
  }
  return buildPerson({
    skin: pick(SKINS, seed + side), shirt: pick(SHIRTS, seed * 3 + side), pants: pick(PANTS, seed + side * 2),
    hair: pick(HAIRS, seed * 2 + side), shorts: true, sleeveless: (seed + side) % 2 === 0,
    hat: (seed + side) % 3 === 0 ? 'cap' : null, capColor: pick(SHIRTS, seed + 4), item: 'paddle',
  });
}

// שחקן מטקות שמכה: מרים את היד עם המטקה כשהכדור מתקרב אליו
function swing(p, near, low) {
  const { arms, legs, person } = p.userData.person;
  const k = Math.max(0, 1 - near / 2.2); // 0 רחוק, 1 ממש ליד
  arms[1].rotation.x = -(low ? 0.4 : 1.2) - k * 0.9;
  arms[1].rotation.z = 0;
  arms[0].rotation.x = -0.3;
  legs[0].rotation.x = low ? 0.5 : 0.15;
  legs[1].rotation.x = low ? -0.3 : -0.15;
  person.position.y = low ? -0.18 : 0;
}

function buildMatkot(width, { champion = false, seed = 0 } = {}) {
  const root = new THREE.Group();
  const half = width / 2;
  const sideX = half + 0.9; // השחקנים עומדים מחוץ לנתיבים
  const players = [];
  // champion: האלוף לבד, בצד הים (ימין). אחרת: זוג, אחד בכל צד
  for (const side of champion ? [1] : [-1, 1]) {
    const p = matkotPlayer(seed, side, champion);
    p.position.set(side * sideX, 0, 0);
    p.rotation.y = -side * Math.PI / 2; // פונים זה לזה, לרוחב הטיילת
    root.add(p);
    players.push(p);
  }
  const ballM = mesh(BALL_GEO());
  if (champion) ballM.scale.setScalar(1.5);
  root.add(ballM);
  const shadow = new THREE.Mesh(ballShadowGeo, ballShadowMat);
  shadow.position.y = 0.03;
  root.add(shadow);
  // שובל קטן מאחורי הכדור, כדי שיהיה ברור לאן הוא עף
  const ghosts = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Mesh(ballM.geometry, new THREE.MeshBasicMaterial({ color: '#FFF6B0', transparent: true, opacity: 0.35 - i * 0.1, depthWrite: false }));
    g.scale.setScalar((champion ? 1.5 : 1) * (0.8 - i * 0.15));
    root.add(g);
    ghosts.push(g);
  }
  root.userData = { players, ball: ballM, shadow, ghosts, sideX, aimX: null, lastTime: null, champion };
  return root;
}

// מיקום הכדור לפי t (שניות עד שהרץ מגיע). aimX: איפה הכדור צריך להיות כשהרץ מגיע (הנתיב שלו)
function ballX(u, t, vx, xL, xR, dir) {
  const W = xR - xL;
  // s = המרחק שהכדור עבר לאורך מסלול הלוך-ושוב; ברגע t = 0 הוא נמצא ב-aimX
  const s0 = dir > 0 ? u.aimX - xL : W + (xR - u.aimX);
  let s = (s0 - vx * t) % (2 * W);
  if (s < 0) s += 2 * W;
  const goingRight = s < W;
  const x = goingRight ? xL + s : xR - (s - W);
  const frac = (goingRight ? s : s - W) / W; // 0..1 לאורך המעבר הנוכחי
  return { x, frac, goingRight };
}

function animateMatkot(root, { t, time, seed, runnerX, height, pace }) {
  const u = root.userData;
  const low = height === 'low';
  const lp = P().matkot;
  const vx = lp.ballSpeedSlow + (lp.ballSpeedFast - lp.ballSpeedSlow) * (pace || 0) * (u.champion ? 1.4 : 1);
  // הכיוון מתחלף בין מכשולים: פעם משמאל לימין ופעם מימין לשמאל
  const dir = seed % 2 ? 1 : -1;
  // הכדור מכוון לנתיב של הרץ, עם החלקה, כדי שלא יקפוץ כשהרץ עובר נתיב
  const dt = u.lastTime === null ? 0 : Math.max(0, time - u.lastTime);
  u.lastTime = time;
  // בשנייה האחרונה הכדור כבר לא מתקן את המסלול, כדי שלא יזוז בצורה לא טבעית כשהרץ מחליף נתיב ברגע האחרון
  if (u.aimX === null || t > 3) u.aimX = runnerX;
  else if (t > lp.aimLockSeconds) u.aimX += (runnerX - u.aimX) * (1 - Math.exp(-dt * 6));
  // שחקנים: השמאלי ב-(-sideX), הימני ב-(+sideX). הכדור עף בין הידיים שלהם
  const handX = u.sideX - 0.45;
  const yBase = low ? 0.32 : 1.42;
  const arc = low ? 0.12 : 0.28;
  let bx, by;
  if (u.champion) {
    // האלוף: מקפיץ את הכדור על המטקה, ואז מכה אותו חזק שמאלה, כך שהוא עובר מעל הרץ בדיוק כשהוא מגיע
    const xStart = handX;
    const tLaunch = (xStart - u.aimX) / vx;
    if (t > tLaunch) {
      bx = xStart;
      by = 1.5 + Math.abs(Math.sin(time * 5)) * 0.5;
    } else {
      bx = u.aimX - vx * -t; // אחרי המכה: ממשיך שמאלה
      by = 1.55 + Math.sin(Math.min(1, (tLaunch - t) / (2 * xStart / vx)) * Math.PI) * 0.15;
    }
    swing(u.players[0], Math.abs(bx - xStart) + (t > tLaunch ? Math.max(0, t - tLaunch) * 3 : 0), false);
  } else {
    const b = ballX(u, t, vx, -handX, handX, dir);
    bx = b.x;
    by = yBase + Math.sin(b.frac * Math.PI) * arc;
    swing(u.players[0], Math.abs(bx + handX), low);
    swing(u.players[1], Math.abs(bx - handX), low);
  }
  u.ball.position.set(bx, by, 0);
  u.ball.rotation.z = time * 9;
  u.shadow.position.x = bx;
  // שובל: מיקומים קודמים של הכדור
  u.ghosts.forEach((g, i) => {
    const lag = (i + 1) * 0.035;
    let gx;
    if (u.champion) gx = bx + vx * lag * (bx < handX - 0.01 ? 1 : 0);
    else gx = ballX(u, t + lag, vx, -handX, handX, dir).x;
    g.position.set(gx, by, 0);
    g.visible = Math.abs(gx - bx) > 0.05;
  });
}

// מכשול גבוה רגיל בטיילת: מתקן כושר (סולם קופים ירוק-צהוב) מעל השביל, תמיד על כל הנתיבים. גולשים מתחת לסולם.
// המטקות שמורות לאתגר "מסדרון המטקות"
export const fitnessBars = {
  id: 'fitnessBars',
  kind: 'high',
  alwaysFullWidth: true,
  hitbox: { yMin: 1.05, yMax: 2.6, depth: 1.3 },
  build(width) {
    const p = [];
    const half = width / 2;
    const n = Math.max(1, Math.round(width / CONFIG.lanes.width));
    const GREEN = '#3B9C5A', YELLOW = '#F2C230', DARKG = '#2A6E40';
    const H = 1.35; // גובה הסולם: חוסם דמות עומדת, וגולשים מתחתיו
    // עמודים בצדדים, מחוץ לנתיבים, בזוגות (לפני ואחרי)
    for (const x of [-half - 0.12, half + 0.12]) for (const z of [-0.55, 0.55]) {
      p.push(cyl(0.07, 0.07, 2.2, GREEN, 8, x, 0, z));
      p.push(ball(0.08, YELLOW, x, 2.2, z));
    }
    // שתי קורות אורך לרוחב השביל, ושלבים ביניהן
    for (const z of [-0.55, 0.55]) p.push(rod([-half - 0.12, H, z], [half + 0.12, H, z], 0.06, GREEN));
    const rungs = Math.round(width / 0.32);
    for (let k = 0; k <= rungs; k++) {
      const x = -half + (width * k) / rungs;
      p.push(rod([x, H, -0.55], [x, H, 0.55], 0.035, k % 2 ? YELLOW : DARKG));
    }
    // מוט מתח גבוה, וטבעות התעמלות תלויות (לא יורדות מתחת לסולם)
    p.push(rod([-half - 0.12, 2.15, 0], [half + 0.12, 2.15, 0], 0.045, GREEN));
    for (let i = 0; i < n; i++) {
      const cx = -half + CONFIG.lanes.width * (i + 0.5);
      for (const dx of [-0.3, 0.3]) {
        p.push(rod([cx + dx, 2.15, 0], [cx + dx, 1.62, 0], 0.012, '#2B2F36'));
        const g = new THREE.TorusGeometry(0.1, 0.022, 5, 12);
        g.translate(cx + dx, 1.52, 0);
        p.push(paint(g, YELLOW));
      }
    }
    return merge(p);
  },
};

// מסדרון המטקות: כדור גבוה, כדור נמוך והאלוף
export const corridorHigh = {
  id: 'corridorHigh',
  kind: 'high',
  noPop: true,
  hitbox: { yMin: 1.05, yMax: 2.6, depth: 0.7 },
  buildObject(width) { return buildMatkot(width); },
  animate(root, a) { animateMatkot(root, { ...a, height: 'high' }); },
};
export const corridorLow = {
  id: 'corridorLow',
  kind: 'low',
  noPop: true,
  hitbox: { yMin: 0, yMax: 0.55, depth: 0.7 },
  buildObject(width) { return buildMatkot(width); },
  animate(root, a) { animateMatkot(root, { ...a, height: 'low' }); },
};
export const champion = {
  id: 'champion',
  kind: 'high',
  noPop: true,
  warnSound: 'champion',
  hitbox: { yMin: 1.05, yMax: 2.6, depth: 0.8 },
  buildObject(width) { return buildMatkot(width, { champion: true }); },
  animate(root, a) { animateMatkot(root, { ...a, height: 'high', pace: 1 }); },
};

// מסלול האתגר: כדורים גבוהים ונמוכים לסירוגין (לא יותר משניים מאותו סוג ברצף), שהולכים ומאיצים.
// בסוף: האלוף בספידו מכה כדור גדול ומהיר
export function planCorridor({ C, rnd, speed, start, end, allLanes, obstacles }) {
  let g = start;
  let last = null;
  let run = 0;
  const champD = end - C.championBeforeEndSeconds * speed;
  while (g < champD - C.spacingEnd * speed) {
    const p = Math.min(1, (g - start) / (champD - start));
    let low = p >= C.lowFromFraction && rnd.chance(C.lowChance);
    if (run >= 2) low = last !== 'low';
    const kind = low ? 'low' : 'high';
    run = kind === last ? run + 1 : 1;
    last = kind;
    const pace = p;
    obstacles.push({
      d: g, kind, def: low ? corridorLow : corridorHigh, lanes: [...allLanes], challenge: true, pace,
      warnSound: pace < 0.5 ? 'takSlow' : 'takFast',
    });
    const spacingSec = C.spacingStart + (C.spacingEnd - C.spacingStart) * p;
    g += spacingSec * speed;
  }
  obstacles.push({ d: champD, kind: 'high', def: champion, lanes: [...allLanes], challenge: true, pace: 1 });
}

// ---------- עומס אנשים ----------
// כל קבוצה הולכת לקראת הרץ בנתיב קבוע, במהירות משלה. המיקום ב-plan (d) הוא הנקודה שבה הרץ פוגש אותה
function crowdDef(id, { speed, people, gait, lanes = 1 }) {
  return {
    id,
    kind: 'block',
    noPop: true,
    warnSound: 'crowd',
    warnSeconds: () => P().crowd.warnSeconds,
    hitbox: { yMin: 0, yMax: 2.0, depth: 0.9 },
    moveSpeed: () => P().crowd[speed], // מטרים לשנייה לקראת הרץ (לבדיקה שהוא לא עובר דרך מכשול אחר)
    buildObject(width) {
      const root = new THREE.Group();
      const ppl = people(width);
      ppl.forEach((p) => root.add(p));
      root.userData = { people: ppl };
      return root;
    },
    animate(root, { dist, time, seed }) {
      const v = P().crowd[speed];
      // כמה מטרים לפני נקודת המפגש הם נמצאים עכשיו
      const ahead = v * Math.max(-2, dist) / CONFIG.run.baseSpeed;
      root.userData.people.forEach((p, i) => {
        p.position.z = -ahead + (p.userData.dz || 0);
        if (gait === 'stand') {
          // תיירים: אחד מצלם, השני מצטלם
          const { arms } = p.userData.person;
          if (p.userData.pose === 'photo') { arms[0].rotation.x = -1.5; arms[1].rotation.x = -1.5; }
          else { arms[0].rotation.z = -2.4; arms[1].rotation.z = 2.4 + Math.sin(time * 3 + seed) * 0.15; }
        } else {
          walk(p, time * (gait === 'run' ? 11 : 6) + i * 1.3 + seed, gait === 'run' ? 0.75 : 0.35, gait === 'run');
        }
      });
    },
    lanes,
  };
}

const person = (seed, extra = {}) => buildPerson({
  skin: pick(SKINS, seed), shirt: pick(SHIRTS, seed * 7 + 1), pants: pick(PANTS, seed * 3), hair: pick(HAIRS, seed * 5),
  ...extra,
});
const at = (p, x, dz = 0, ry = 0) => { p.position.x = x; p.userData.dz = dz; p.rotation.y = ry; return p; };

export const jogger = crowdDef('jogger', {
  speed: 'joggerSpeed', gait: 'run',
  people: () => [at(person(3, { shorts: true, sleeveless: true, headband: '#E63946', shoes: '#12A4B4' }), 0)],
});
export const couple = crowdDef('couple', {
  speed: 'coupleSpeed', gait: 'walk',
  people: () => [
    at(person(1, { hat: 'sun', bun: true }), -0.42),
    at(person(6, { shorts: true, hat: 'cap', capColor: '#12A4B4' }), 0.42, 0.15),
  ],
});
export const tourists = crowdDef('tourists', {
  speed: 'touristSpeed', gait: 'stand',
  people: () => {
    // המצלם קרוב לרץ ומסובב אליו את הגב; המצטלם מולו, פונה לרץ ולמצלמה
    const photo = at(person(4, { hat: 'sun', item: 'camera', shorts: true, capColor: '#FFFFFF' }), -0.35, 0.35, Math.PI);
    photo.userData.pose = 'photo';
    const pose = at(person(8, { shorts: true, sunglasses: true }), 0.4, -0.35);
    pose.userData.pose = 'pose';
    return [photo, pose];
  },
});
export const family = crowdDef('family', {
  speed: 'familySpeed', gait: 'walk', lanes: 2,
  people: (width) => [
    at(person(2, { shorts: true, hat: 'cap', capColor: '#FFC93C' }), -width * 0.3),
    at(person(5, { height: 1.65, bun: true }), 0, 0.2),
    at(person(9, { hat: 'sun' }), width * 0.3),
  ],
});

// מי הולך ממול, לפי ההתקדמות בשלב: בהתחלה רצי בוקר וזוגות, בהמשך גם תיירים. שני נתיבים = משפחה
export function pickCrowd({ p, lanes, rnd }) {
  if (lanes >= 2) return family;
  const c = P().crowd;
  if (p < c.touristsFromFraction) return rnd.chance(0.5) ? jogger : couple;
  const r = rnd.next();
  return r < 0.34 ? jogger : r < 0.67 ? couple : tourists;
}

export const promenadeObstacles = { low: sandPile, high: fitnessBars, block: jogger };
