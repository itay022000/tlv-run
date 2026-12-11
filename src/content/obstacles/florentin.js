// מכשולי פלורנטין (שלב 7, השלב האחרון):
//  - ארגזי בירה ריקים (low): ערימת ארגזי פלסטיק צבעוניים עם בקבוקים ריקים. קופצים מעליהם. בנתיב אחד או על כל הנתיבים.
//  - שרשרת נורות של בר (high): חוט עליון בין שני עמודונים, ושרשראות נורות זוהרות שמשתלשלות ממנו עד גובה הראש. גולשים מתחתיהן.
//  - קטנוע שחונה (block, סטטי): עוברים נתיב. לפעמים שני קטנועים זה לצד זה, על שני נתיבים.
// אתגר הדקה ה-90 "שלוש לפנות בוקר": הברים מתרוקנים, וחבורות של מבלים באות ממול, שרות ומתחבקות.
//  - כל חבורה (2-4 מבלים) בנתיב אחד קבוע, והולכת לאט לקראת הרץ. רגע לפני שהרץ מגיע אליה, המוזיקה של הבר שלה
//    מתגברת מהצד שלו, והדלת של הבר נפתחת ושופכת אור צבעוני לרחוב.
//  - בהתחלה חבורה אחת בכל פעם, ובסוף לפעמים שתי חבורות יחד, בנתיבים שונים (תמיד נשאר נתיב פנוי אחד).
//  - ליד קו הסיום: חבורה קטנה שמרימה בירות (קישוט). הכל בנוי בקוד.
import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { box, cyl, ball, rod, merge, mergeLit, paint, mesh } from '../../art/kit.js';
import { buildPartyGroup, animatePartyGroup, lightPool, NEON, WALL_X } from '../../art/florentin.js';

const P = () => CONFIG.levels.florentin;
const CRATES = ['#F2C230', '#2E8B57', '#D9483B', '#2F6FB5'];

function wheel(r, w, color, x, y, z) {
  const g = new THREE.CylinderGeometry(r, r, w, 10);
  g.rotateZ(Math.PI / 2);
  g.translate(x, y, z);
  return paint(g, color);
}

// ---------- ארגזי בירה ----------
// ארגז אחד: דפנות עם פתחים, וארבעה בקבוקים ריקים מבצבצים
function crate(x, y, z, col, ry) {
  const w = 0.5;
  const d = 0.36;
  const parts = [box(w, 0.04, d, col)];
  for (const yy of [0.04, 0.17]) {
    parts.push(box(w, 0.08, 0.04, col, 0, yy, d / 2 - 0.02), box(w, 0.08, 0.04, col, 0, yy, -d / 2 + 0.02));
    parts.push(box(0.04, 0.08, d, col, w / 2 - 0.02, yy, 0), box(0.04, 0.08, d, col, -w / 2 + 0.02, yy, 0));
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) parts.push(box(0.04, 0.27, 0.04, col, s * (w / 2 - 0.02), 0, t * (d / 2 - 0.02)));
  for (let k = 0; k < 4; k++) parts.push(cyl(0.035, 0.04, 0.3, k % 2 ? '#3E7A3A' : '#6B4A23', 5, -0.15 + (k % 2) * 0.3, 0.02, k < 2 ? -0.08 : 0.08));
  const g = merge(parts);
  g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

export const beerCrates = {
  id: 'beerCrates',
  kind: 'low',
  hitbox: { yMin: 0, yMax: 0.6, depth: 0.8 },
  build(width) {
    const laneW = CONFIG.lanes.width;
    const n = Math.max(1, Math.round(width / laneW));
    const parts = [];
    const pools = [];
    for (let i = 0; i < n; i++) {
      const cx = -width / 2 + laneW * (i + 0.5);
      // שורה של שלושה ארגזים, ועוד אחד או שניים מעליהם
      [-0.55, 0, 0.55].forEach((dx, j) => parts.push(crate(cx + dx, 0, ((i + j) % 2) * 0.08, CRATES[(i + j) % 4], ((i * 3 + j) % 3 - 1) * 0.08)));
      parts.push(crate(cx - 0.27, 0.28, 0.02, CRATES[(i + 2) % 4], 0.12));
      if (i % 2 === 0) parts.push(crate(cx + 0.3, 0.28, -0.04, CRATES[(i + 3) % 4], -0.1));
      // בקבוק שהתגלגל לרצפה
      parts.push(wheel(0.04, 0.24, '#4E8A45', cx + 0.75, 0.04, 0.32));
      // כתם אור מתחת: בלילה רואים את המכשול בבירור
      lightPool(pools, cx, 0, 1.3, '#FFC97A');
    }
    return mergeLit(parts, [], pools);
  },
};

// ---------- שרשרת נורות של בר ----------
export const stringLights = {
  id: 'stringLights',
  kind: 'high',
  hitbox: { yMin: 1.05, yMax: 2.6, depth: 0.6 },
  build(width) {
    const solid = [];
    const glow = [];
    const halo = [];
    const w = width - 0.1;
    const top = 2.75;
    // שני עמודונים בקצוות, וחוט עליון ביניהם
    for (const x of [-w / 2, w / 2]) solid.push(cyl(0.05, 0.06, top + 0.2, '#2A2D38', 5, x, 0, 0), box(0.3, 0.06, 0.3, '#2A2D38', x, 0, 0));
    solid.push(rod([-w / 2, top, 0], [w / 2, top, 0], 0.02, '#14161E', 4));
    // שרשראות שמשתלשלות עד גובה הראש, עם נורות צבעוניות
    let i = 0;
    for (let x = -w / 2 + 0.22; x <= w / 2 - 0.15; x += 0.26, i++) {
      const bottom = 1.16 + ((i * 53) % 4) * 0.05;
      const z = ((i * 37) % 3 - 1) * 0.06;
      solid.push(rod([x, top, z], [x, bottom, z], 0.008, '#14161E', 3));
      for (let y = bottom; y < top - 0.1; y += 0.24) glow.push(ball(0.055, NEON[(i + Math.round(y * 4)) % NEON.length], x, y, z + 0.01));
    }
    halo.push(box(w, top - 1.05, 0.5, '#FFC93C', 0, 1.05, 0));
    return mergeLit(solid, glow, halo);
  },
};

// ---------- קטנוע חונה ----------
function scooter(col, flip, x) {
  const s = flip ? -1 : 1;
  const parts = [];
  parts.push(box(0.36, 0.12, 1.3, '#2A2D38', 0, 0.25, 0)); // רצפה
  parts.push(box(0.5, 0.36, 0.7, col, 0, 0.32, 0.38 * s), ball(0.27, col, 0, 0.6, 0.42 * s)); // כיסוי אחורי עגלגל
  parts.push(box(0.46, 0.85, 0.16, col, 0, 0.3, -0.5 * s)); // מגן קדמי
  parts.push(box(0.36, 0.12, 0.62, '#1B1B1B', 0, 0.78, 0.34 * s)); // מושב
  parts.push(box(0.08, 0.35, 0.08, '#5A5E6A', 0, 1.1, -0.55 * s), box(0.62, 0.06, 0.08, '#5A5E6A', 0, 1.42, -0.55 * s)); // כידון
  parts.push(box(0.2, 0.16, 0.12, col, 0, 1.28, -0.6 * s)); // פנס
  for (const m of [-1, 1]) parts.push(rod([m * 0.28, 1.46, -0.55 * s], [m * 0.34, 1.62, -0.52 * s], 0.012, '#5A5E6A', 3), box(0.1, 0.07, 0.03, '#5A5E6A', m * 0.35, 1.58, -0.52 * s));
  for (const z of [-0.55, 0.55]) parts.push(wheel(0.22, 0.14, '#14161E', 0, 0.22, z), wheel(0.1, 0.16, '#9AA0AA', 0, 0.22, z));
  parts.push(rod([-0.12, 0.22, 0.1], [-0.32, 0.0, 0.15], 0.02, '#5A5E6A', 3)); // רגלית
  // פנס קדמי ופנס אחורי דולקים
  const glow = [box(0.15, 0.12, 0.04, '#FFF2C0', 0, 1.3, -0.67 * s), box(0.24, 0.08, 0.04, '#FF2A3A', 0, 0.62, 0.76 * s)];
  const halo = [ball(0.3, '#FFF2C0', 0, 1.36, -0.72 * s)];
  // נשען על הרגלית. מחזיר שלוש גאומטריות (רגיל, זוהר, הילה) כדי לאחד כמה קטנועים
  return [parts, glow, halo].map((l) => merge(l).rotateZ(0.07).translate(x, 0, 0));
}

export const parkedScooter = {
  id: 'parkedScooter',
  kind: 'block',
  hitbox: { yMin: 0, yMax: 1.6, depth: 1.5 },
  build(width) {
    const laneW = CONFIG.lanes.width;
    const n = Math.max(1, Math.round(width / laneW));
    const cols = ['#E63946', '#19A8B8', '#F2C230', '#F4EFE6'];
    const lists = [[], [], []];
    for (let i = 0; i < n; i++) {
      const geos = scooter(cols[(i * 2 + 1) % cols.length], i % 2 === 1, -width / 2 + laneW * (i + 0.5));
      geos.forEach((g, k) => lists[k].push(g));
      lightPool(lists[2], -width / 2 + laneW * (i + 0.5), 0, 1.3, '#FFC97A'); // כתם אור מתחת: בלילה רואים אותו בבירור
    }
    return mergeLit(...lists);
  },
};

export const florentinObstacles = { low: beerCrates, high: stringLights, block: parkedScooter };

// ---------- חבורות המבלים (אתגר הסיום) ----------
// המיקום ב-plan (d) הוא הנקודה שבה הרץ פוגש את החבורה. החבורה הולכת לקראת הרץ בנתיב שלה.
// הדלת של הבר (בקיר שבצד של החבורה) נפתחת ושופכת אור צבעוני לרחוב, יחד עם המוזיקה
let doorGeo = null;
function buildDoor() {
  if (!doorGeo) {
    // בנוי לקיר הימני (x חיובי). לקיר השמאלי הופכים את x
    doorGeo = mergeLit(
      [box(0.08, 2.5, 1.5, '#2A2030', 0.04, 0, 0)],
      [box(0.04, 2.25, 1.2, '#FFB35A', 0, 0, 0), box(0.05, 0.2, 1.3, '#FF3D8B', -0.01, 2.35, 0)],
      [box(2.6, 0.02, 1.6, '#FF8A3D', -1.3, 0.03, 0), box(0.6, 2.4, 1.6, '#FF8A3D', -0.3, 0, 0)],
    );
  }
  return mesh(doorGeo);
}

function groupDef(size) {
  return {
    id: `party${size}`,
    kind: 'block',
    noPop: true,
    warnSound: 'barMusic',
    warnSeconds: () => P().challenge.warnSeconds,
    hitbox: { yMin: 0, yMax: 2.0, depth: 0.9 },
    buildObject() {
      const root = new THREE.Group();
      const variants = [0, 1, 2].map((v) => {
        const g = buildPartyGroup(size, v * 2 + size);
        root.add(g);
        return g;
      });
      const door = buildDoor();
      root.add(door);
      root.userData = { variants, door };
      return root;
    },
    animate(root, { dist, time, data, speed }) {
      const C = P().challenge;
      const u = root.userData;
      const g = u.variants[data.variant % u.variants.length];
      for (const x of u.variants) x.visible = x === g;
      // כמה מטרים הם הלכו לקראת הרץ: מתחילים ללכת כשהרץ רחוק, ונעצרים קצת אחרי שהוא עבר
      const walk = (m) => (C.walkSpeed * Math.max(-2, m)) / Math.max(1, speed);
      g.position.z = -walk(dist);
      animatePartyGroup(g, time + (data.variant + size) * 0.7);
      // הדלת: בקיר שבצד של החבורה, במקום שבו היא הייתה כשהמוזיקה התחילה
      const warnDist = C.warnSeconds * Math.max(1, speed);
      const laneX = (data.lanes[0] - 1) * CONFIG.lanes.width;
      u.door.position.set(data.side * WALL_X - laneX, 0, -walk(warnDist) - C.doorBehindMeters);
      u.door.scale.x = data.side;
      u.door.visible = dist < warnDist + C.doorEarlyMeters && dist > -4;
    },
  };
}
export const party2 = groupDef(2);
export const party3 = groupDef(3);
export const party4 = groupDef(4);
const GROUPS = [party2, party3, party4];

// תכנון האתגר: חבורות בנתיבים, מרווחים שמתקצרים, ובהמשך לפעמים שתי חבורות יחד בנתיבים שונים.
// כשיש שתי חבורות, הנתיב הפנוי הוא תמיד נתיב שאפשר להגיע אליו במעבר אחד מהנתיב הפנוי הקודם
export function planCrawl({ C, rnd, speed, start, end, allLanes, obstacles }) {
  let d = start;
  let lastFree = 1; // הנתיב שהרץ כנראה בו (הפנוי בפעם הקודמת)
  let lastLanes = [];
  while (d < end - C.spacingEnd * speed) {
    const p = Math.min(1, (d - start) / Math.max(1, end - start));
    const two = p >= C.pairsFromFraction && rnd.chance(C.pairChance);
    let lanes;
    if (two) {
      // הנתיב הפנוי: שכן של הנתיב הפנוי הקודם (או אותו נתיב), ולא אותו נתיב פעמיים ברצף כשאפשר
      const options = allLanes.filter((l) => Math.abs(l - lastFree) <= 1 && l !== lastFree);
      const free = rnd.pick(options);
      lanes = allLanes.filter((l) => l !== free);
      lastFree = free;
    } else {
      // חבורה אחת: לרוב בנתיב שבו הרץ כנראה נמצא, אחרת בנתיב אחר. לא אותו נתיב שלוש פעמים ברצף
      const pool = allLanes.filter((l) => !(lastLanes.length === 1 && l === lastLanes[0] && rnd.chance(0.6)));
      lanes = [rnd.pick(pool)];
      lastFree = lanes[0] === lastFree ? rnd.pick(allLanes.filter((l) => l !== lanes[0] && Math.abs(l - lanes[0]) === 1)) : lastFree;
    }
    lanes.forEach((l, j) => {
      const side = l === 0 ? -1 : l === allLanes.length - 1 ? 1 : (rnd.chance(0.5) ? -1 : 1);
      obstacles.push({
        d: d + j * 0.8, kind: 'block', def: rnd.pick(GROUPS), lanes: [l], challenge: true,
        side, variant: rnd.int(0, 2), pan: side * 0.7,
      });
    });
    lastLanes = lanes;
    const spacingSec = C.spacingStart + (C.spacingEnd - C.spacingStart) * p;
    d += spacingSec * speed * (two ? 1.15 : 1);
  }
}

// ---------- ליד קו הסיום: חבורה קטנה שמרימה בירות (קישוט) ----------
export function buildCheerGroup() {
  const root = new THREE.Group();
  const g = buildPartyGroup(3, 5);
  g.rotation.y = -0.5;
  root.add(g);
  root.userData = { g };
  return root;
}
export function animateCheerGroup(root, { time }) {
  const { g } = root.userData;
  animatePartyGroup(g, time, false);
  // כולם מרימים יד וקופצים קצת
  g.userData.members.forEach((m, i) => {
    const { arms, person } = m.p.userData.person;
    arms[1].rotation.set(-0.2, 0, 2.6 + Math.sin(time * 5 + i * 2) * 0.2);
    person.position.y = Math.abs(Math.sin(time * 4 + i * 1.3)) * 0.1;
  });
}
