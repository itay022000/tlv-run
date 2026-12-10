// אתגר הדקה ה-90 בנמל: מתקפת השחפים. שני סוגים (אושר: שילוב שמחמיר לאורך האתגר):
//  1. שחף נוחת: נוחת בנתיב, מנפנף בכנפיים מורמות ומנקר. חוסם את הנתיב (block) וגבוה מהדמות.
//     הסימן: צל עגול שמתעבה במקום, וצווחה קצרה.
//  2. שחפים צוללים: שורה של שחפים שעפה לקראת הרץ בגובה הראש, על כל הנתיבים. גולשים מתחתם (high).
//     הסימן: צל מוארך שנע לקראת הרץ, וצווחה ארוכה שעולה בטון.
// השחפים בנויים בקוד (צורות Low-poly מקוריות).
import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { box, ball, cone, cyl, merge, mesh } from '../../art/kit.js';

const WHITE = '#FAFAF7';
const GREY = '#B8C2CC';
const TIP = '#2A2F38';
const BEAK = '#FFB238';

const shadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false });
const shadowGeo = new THREE.CircleGeometry(0.6, 14).rotateX(-Math.PI / 2);

let bodyGeo = null;
let wingGeo = null;
function geos() {
  if (bodyGeo) return;
  const parts = [];
  const body = ball(0.32, WHITE, 0, 0, 0, 1);
  body.scale(0.85, 0.8, 1.35);
  parts.push(body);
  parts.push(ball(0.21, WHITE, 0, 0.24, 0.36, 1)); // ראש
  const beak = cone(0.07, 0.3, BEAK, 4, 0, 0, 0);
  beak.rotateX(Math.PI / 2);
  beak.translate(0, 0.2, 0.62);
  parts.push(beak);
  parts.push(ball(0.035, '#E63946', 0, 0.16, 0.66)); // נקודה אדומה במקור
  // עיניים כועסות: עין שחורה וגבה מעליה
  for (const s of [-1, 1]) {
    parts.push(ball(0.045, '#1B2333', s * 0.13, 0.3, 0.5));
    const brow = box(0.12, 0.03, 0.05, '#1B2333', s * 0.12, 0.37, 0.5);
    brow.rotateZ(s * 0.45);
    parts.push(brow);
  }
  const tail = box(0.34, 0.06, 0.32, GREY, 0, 0.02, -0.52);
  parts.push(tail);
  parts.push(box(0.36, 0.07, 0.1, TIP, 0, 0.02, -0.66));
  bodyGeo = merge(parts);

  // כנף: יוצאת מהציר החוצה בכיוון +X; הכנף השמאלית היא תמונת מראה
  const w = [];
  w.push(box(0.45, 0.05, 0.44, GREY, 0.22, -0.025, 0));
  w.push(box(0.32, 0.05, 0.34, GREY, 0.6, -0.025, -0.04));
  w.push(box(0.2, 0.05, 0.3, TIP, 0.85, -0.025, -0.06));
  wingGeo = merge(w);
}

// שחף אחד: גוף + שתי כנפיים נפרדות (בשביל הנפנוף) + רגליים אופציונליות
function buildBird(withLegs) {
  geos();
  const bird = new THREE.Group();
  bird.add(mesh(bodyGeo));
  const wings = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.2, 0.12, 0);
    const m = mesh(wingGeo);
    if (s < 0) m.scale.x = -1;
    pivot.add(m);
    bird.add(pivot);
    wings.push(pivot);
  }
  if (withLegs) {
    bird.add(mesh(merge([
      cyl(0.03, 0.03, 0.5, BEAK, 4, -0.1, -0.68, 0.02),
      cyl(0.03, 0.03, 0.5, BEAK, 4, 0.1, -0.68, 0.02),
      box(0.14, 0.03, 0.18, BEAK, -0.1, -0.7, 0.06),
      box(0.14, 0.03, 0.18, BEAK, 0.1, -0.7, 0.06),
    ])));
  }
  bird.userData.wings = wings;
  return bird;
}

function flap(bird, base, amp, speed, time, phase = 0) {
  const a = base + Math.sin(time * speed + phase) * amp;
  bird.userData.wings[0].rotation.z = -a;
  bird.userData.wings[1].rotation.z = a;
}

const smooth = (u) => u * u * (3 - 2 * u);

// להקת שחפים שצוללת אל העגלה ההפוכה (קישוט שמסמן את תחילת האתגר, לא מכשול).
// מיקום יחסית לעגלה: X שלילי = הרחק מהמסלול
const FLOCK = [[-1.2, -1.2], [-2.4, 0.4], [-0.9, 1.6], [-3.3, -0.8], [-2.0, 2.4], [-3.6, 1.6]];
export function buildFlock() {
  const g = new THREE.Group();
  g.userData.birds = FLOCK.map(([x, z], i) => {
    const b = buildBird(true);
    b.userData.home = [x, z];
    b.userData.from = [6 + i * 1.5, 7 + (i % 3) * 1.5, -10 - i * 2];
    g.add(b);
    return b;
  });
  return g;
}
// t = שניות מאז שהעגלה התהפכה
export function animateFlock(g, t, time) {
  g.userData.birds.forEach((b, i) => {
    const u = smooth(Math.min(1, Math.max(0, (t - i * 0.12) / 1.1)));
    const [hx, hz] = b.userData.home;
    const [fx, fy, fz] = b.userData.from;
    b.scale.setScalar(1.15);
    b.position.set(fx + (hx - fx) * u, 0.85 + fy * (1 - u) * (1 - u), fz + (hz - fz) * u);
    b.rotation.set(0, u < 1 ? -0.6 : Math.sin(time * 2 + i) * 0.8, 0);
    if (u < 1) flap(b, 0.4, 0.8, 17, time, i);
    else {
      flap(b, 1.1, 0.25, 9, time, i);
      b.rotation.x = Math.max(0, Math.sin(time * 8 + i * 1.7)) * 0.5; // מנקרים גלידה
    }
  });
}

// שחף נוחת: חוסם נתיב
export const gullLand = {
  id: 'gullLand',
  kind: 'block',
  warnSound: 'gullShort',
  noPop: true,
  hitbox: { yMin: 0, yMax: 2.6, depth: 1.0 },
  buildObject() {
    const root = new THREE.Group();
    const shadow = new THREE.Mesh(shadowGeo, shadowMat.clone());
    shadow.position.y = 0.035;
    root.add(shadow);
    const bird = buildBird(true);
    root.add(bird);
    root.userData = { shadow, bird };
    return root;
  },
  // t = שניות עד שהרץ מגיע. השחף מגיע מלמעלה ומהצד, ונוחת landSeconds לפני הרץ
  animate(root, { t, time, scale, seed }) {
    const { shadow, bird } = root.userData;
    const C = CONFIG.levels.harbor.challenge;
    const T0 = CONFIG.view.obstacleSeconds;
    const u = smooth(Math.min(1, Math.max(0, (T0 - t) / (T0 - C.landSeconds))));
    const side = seed % 2 ? 1 : -1;
    bird.scale.setScalar(scale);
    const standY = 0.72 * scale; // גובה הגוף כשהרגליים על הקרקע
    bird.position.set(side * 3.5 * (1 - u), standY + 7 * (1 - u) * (1 - u), -9 * (1 - u));
    bird.rotation.set(0, 0, 0);
    if (u < 1) {
      bird.rotation.x = 0.35 * (1 - u); // מקור למטה בצלילה
      flap(bird, 0.9, 0.4, 18, time, seed); // כנפיים גבוהות, כדי לא לגלוש לנתיב השכן
    } else {
      // על הקרקע: כנפיים מורמות ומנפנפות, ניקור עצבני
      flap(bird, 1.25, 0.25, 14, time, seed);
      bird.rotation.x = Math.max(0, Math.sin(time * 9 + seed)) * 0.25;
      bird.position.y += Math.abs(Math.sin(time * 7 + seed)) * 0.06;
    }
    shadow.scale.setScalar((0.35 + 0.75 * u) * scale);
    shadow.material.opacity = 0.06 + 0.3 * u;
  },
};

// שחפים צוללים: שורה בגובה הראש על כל הנתיבים
export const gullDive = {
  id: 'gullDive',
  kind: 'high',
  warnSound: 'gullLong',
  noPop: true,
  hitbox: { yMin: 1.0, yMax: 2.6, depth: 1.2 },
  buildObject(width) {
    const root = new THREE.Group();
    const laneW = CONFIG.lanes.width;
    const n = Math.max(1, Math.round(width / laneW));
    const birds = [];
    const shadows = [];
    for (let i = 0; i < n; i++) {
      const x = -width / 2 + laneW * (i + 0.5);
      const sh = new THREE.Mesh(shadowGeo, shadowMat.clone());
      sh.position.set(x, 0.035, 0);
      root.add(sh);
      shadows.push(sh);
      const b = buildBird(false);
      b.userData.x = x;
      root.add(b);
      birds.push(b);
    }
    root.userData = { birds, shadows };
    return root;
  },
  animate(root, { t, time, scale, seed }) {
    const { birds, shadows } = root.userData;
    const C = CONFIG.levels.harbor.challenge;
    const T0 = CONFIG.view.obstacleSeconds;
    const u = smooth(Math.min(1, Math.max(0, (T0 - t) / (T0 - C.landSeconds))));
    const flyY = 1.62; // גובה הגוף: מעל דמות גולשת, בגובה הראש של דמות עומדת
    birds.forEach((b, i) => {
      const s = scale * 0.72;
      b.scale.setScalar(s);
      const z = -16 * (1 - u) + Math.sin(time * 3 + i) * 0.08;
      b.position.set(b.userData.x, flyY + 5 * (1 - u) * (1 - u) + Math.sin(time * 5 + i * 2) * 0.05, z);
      b.rotation.set(0.25 * (1 - u), 0, 0);
      flap(b, 0.1, 0.45, 15, time, i + seed);
      const sh = shadows[i];
      sh.position.z = z;
      sh.scale.set(0.9 * s, 1, (1.2 + 1.3 * (1 - u)) * s); // צל מוארך שנע לקראת הרץ
      sh.material.opacity = 0.06 + 0.24 * u;
    });
  },
};

// מסלול האתגר: שחפים נוחתים בזיגזג, ומאמצע האתגר גם שחפים צוללים.
// ctx: C (המספרים מ-config), rnd, speed, start, end, allLanes, obstacles (מוסיפים לתוכה)
export function planGulls({ C, rnd, speed, start, end, allLanes, obstacles }) {
  let g = start;
  let lastLane = -1;
  let diveIntroduced = false;
  let lastWasDive = false;
  while (g < end) {
    const p = Math.min(1, (g - start) / (end - start));
    const spacingSec = C.spacingStart + (C.spacingEnd - C.spacingStart) * p;
    const scale = C.baseScale * (1 + C.lateScale * p);
    let dive = false;
    if (p >= C.diveFromFraction && !lastWasDive) {
      // השחף הצולל הראשון מופיע בוודאות, כדי שיהיה ברור שמשהו השתנה
      dive = !diveIntroduced || rnd.chance(C.diveChance);
      diveIntroduced = true;
    }
    if (dive) {
      obstacles.push({ d: g, kind: 'high', def: gullDive, lanes: [...allLanes], scale, challenge: true });
    } else {
      // שחף שנוחת: בנתיב אחר מהשחף הנוחת הקודם, כך שעוברים בזיגזג
      const lane = rnd.pick(allLanes.filter((l) => l !== lastLane));
      lastLane = lane;
      obstacles.push({ d: g, kind: 'block', def: gullLand, lanes: [lane], scale, challenge: true });
    }
    lastWasDive = dive;
    g += spacingSec * speed;
  }
}
