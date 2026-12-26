// מכשולי פלורנטין (שלב 7, השלב האחרון):
//  - ארגזי בירה ריקים (low): קיר ארגזי פלסטיק מלאים בבקבוקים ריקים. קופצים מעליהם. בנתיב אחד או על כל הנתיבים.
//  - שרשרת נורות של בר (high): חוט עליון בין שני עמודונים, ושרשראות נורות זוהרות שמשתלשלות ממנו עד גובה הראש. גולשים מתחתיהן.
//  - קטנוע שחונה לרוחב הנתיב (block, סטטי): עוברים נתיב. לפעמים שני קטנועים זה לצד זה, על שני נתיבים.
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

// מכווץ / מזיז גאומטריה (לחלקים עגלגלים: גוף הקטנוע, המושב, הקסדה)
const sc = (geo, sx, sy, sz, x, y, z) => { geo.scale(sx, sy, sz); geo.translate(x, y, z); return geo; };

function wheel(r, w, color, x, y, z) {
  const g = new THREE.CylinderGeometry(r, r, w, 12);
  g.rotateZ(Math.PI / 2);
  g.translate(x, y, z);
  return paint(g, color);
}

// ---------- ארגזי בירה ----------
// קיר ארגזים מסודר, בצבע אחד בכל נתיב: שלושה ארגזים בשורה ועוד שניים מעליהם. החזית עם חור ידית ופסים.
// הארגזים העליונים מלאים בבקבוקים ריקים, ועוד בקבוקים ופחיות מעוכות מסביב
function crateFront(col, dark, x, y, z, ry = 0) {
  const W = 0.6, D = 0.4, H = 0.27;
  const p = [];
  p.push(box(W, H, D, col, 0, 0, 0));
  // חזית: ידית גדולה (חור כהה), שני פסים אופקיים בולטים ומסגרת
  p.push(box(0.24, 0.06, 0.01, '#14161E', 0, H - 0.1, D / 2 + 0.003));
  for (const yy of [0.05, 0.12]) p.push(box(W - 0.08, 0.025, 0.012, dark, 0, yy, D / 2 + 0.005));
  for (const sx of [-1, 1]) p.push(box(0.03, H - 0.02, 0.014, dark, sx * (W / 2 - 0.04), 0.01, D / 2 + 0.006));
  // שפה עליונה בהירה ותוך הארגז כהה
  p.push(box(W + 0.02, 0.03, D + 0.02, col, 0, H - 0.03, 0), box(W - 0.06, 0.012, D - 0.06, '#1B1D24', 0, H - 0.008, 0));
  const g = merge(p);
  g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}
export const beerCrates = {
  id: 'beerCrates',
  kind: 'low',
  hitbox: { yMin: 0, yMax: 0.6, depth: 0.8 },
  build(width) {
    const LANE = CONFIG.lanes.width;
    const n = Math.max(1, Math.round(width / LANE));
    const solid = [], halo = [];
    const pal = [['#F2C230', '#B8901E'], ['#2E8B57', '#1E5E3A'], ['#D9483B', '#9E3027']];
    for (let i = 0; i < n; i++) {
      const cx = -width / 2 + LANE * (i + 0.5);
      const [col, dark] = pal[i % 3];
      // שלושה ארגזים בשורה, ועוד שניים מעליהם (קצת עקומים)
      for (const [dx, y, ry] of [[-0.64, 0, 0.04], [0, 0, -0.03], [0.64, 0, 0.05], [-0.33, 0.27, -0.06], [0.33, 0.27, 0.07]]) solid.push(crateFront(col, dark, cx + dx, y, 0, ry));
      // בקבוק: גוף, כתף, צוואר ופקק (y = תחתית הבקבוק)
      const bottle = (bx, by, bz, k) => {
        const bc = ['#6B3F17', '#2F6B33', '#7A4A1C', '#3C7A3A'][k % 4];
        solid.push(cyl(0.036, 0.038, 0.2, bc, 6, bx, by, bz), cyl(0.016, 0.036, 0.05, bc, 6, bx, by + 0.2, bz), cyl(0.016, 0.016, 0.09, bc, 6, bx, by + 0.25, bz));
        if (k % 5 !== 2) solid.push(cyl(0.02, 0.02, 0.018, k % 3 ? '#D9D2C0' : '#C9A04E', 6, bx, by + 0.34, bz));
      };
      // הארגזים העליונים מלאים בבקבוקים ריקים (שורות של 5 על 3, חסרים כמה)
      for (const [ox, oy] of [[-0.33, 0.29], [0.33, 0.29]]) {
        for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) {
          const k = a * 3 + b + i * 7 + (ox > 0 ? 4 : 0);
          if (k % 7 === 3) continue;
          bottle(cx + ox - 0.22 + a * 0.11, oy, -0.11 + b * 0.11, k);
        }
      }
      // בקבוקים שעומדים על הארגזים התחתונים, בקצוות
      for (const [bx, bz, k] of [[-0.86, 0.05, 1], [-0.78, -0.1, 2], [0.8, 0.08, 3], [0.88, -0.08, 0], [0.72, 0.12, 5]]) bottle(cx + bx, 0.27, bz, k + i);
      // בקבוקים שעומדים ונפלו על הרצפה, לפני הארגזים
      for (const [bx, bz, k] of [[-0.5, 0.4, 0], [0.42, 0.36, 1]]) bottle(cx + bx, 0, bz, k + i);
      // פחיות מעוכות ובקבוק שהתגלגל
      for (const [px, pz, c] of [[-0.9, 0.4, '#C9CED6'], [0.15, 0.45, '#E63946'], [0.95, 0.3, '#19A8B8']]) solid.push(cyl(0.04, 0.045, 0.05, c, 7, cx + px, 0, pz));
      solid.push(wheel(0.034, 0.22, '#2F6B33', cx + 0.6, 0.034, 0.5), wheel(0.034, 0.22, '#6B3F17', cx - 0.15, 0.034, 0.55));
      lightPool(halo, cx, 0, 1.3, '#FFC97A');
    }
    return mergeLit(solid, [], halo);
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

// ---------- קטנוע חונה: וספה עם ארגז משלוחים (בלי מותג), קסדה ולוחית רישוי צהובה ----------
function scooter(col, flip, x) {
  const s = flip ? -1 : 1;
  const p = [], glow = [], halo = [];
  // רצפה ושלדה
  p.push(box(0.34, 0.08, 0.75, '#2A2D38', 0, 0.26, -0.05 * s));
  // גוף אחורי עגלגל (אליפסואיד), עם פס כרום
  p.push(sc(new THREE.IcosahedronGeometry(1, 2), 0.3, 0.26, 0.48, 0, 0.55, 0.42 * s));
  p[p.length - 1] = paint(p[p.length - 1], col);
  p.push(box(0.62, 0.03, 0.05, '#C9CED6', 0, 0.48, 0.12 * s));
  // מגן רגליים קדמי מעוגל, והכנף מעל הגלגל
  p.push(box(0.5, 0.7, 0.1, col, 0, 0.3, -0.45 * s, 0));
  p.push(paint(sc(new THREE.IcosahedronGeometry(1, 1), 0.17, 0.12, 0.26, 0, 0.36, -0.62 * s), col));
  // עמוד ההגה, כידון, פנס עגול ומראות
  p.push(box(0.1, 0.5, 0.12, col, 0, 0.92, -0.5 * s));
  p.push(box(0.6, 0.07, 0.1, '#2A2D38', 0, 1.47, -0.5 * s), box(0.24, 0.14, 0.18, col, 0, 1.42, -0.52 * s));
  for (const m of [-1, 1]) p.push(box(0.06, 0.06, 0.12, '#1B1B1B', m * 0.33, 1.47, -0.5 * s), rod([m * 0.22, 1.5, -0.5 * s], [m * 0.3, 1.72, -0.46 * s], 0.012, '#9AA0AA', 3), ball(0.06, '#9AA0AA', m * 0.31, 1.74, -0.46 * s));
  const hl = new THREE.CylinderGeometry(0.075, 0.075, 0.04, 10); hl.rotateX(Math.PI / 2); hl.translate(0, 1.42, -0.62 * s);
  glow.push(paint(hl, '#FFF2C0'));
  halo.push(ball(0.16, '#8A8470', 0, 1.42, -0.68 * s, 1));
  // מושב
  p.push(paint(sc(new THREE.IcosahedronGeometry(1, 2), 0.16, 0.07, 0.26, 0, 0.84, 0.22 * s), '#1B1B1B'));
  // ארגז משלוחים מאחור (בלי מותג), על מתלה
  p.push(box(0.36, 0.04, 0.42, '#5A5E6A', 0, 0.8, 0.62 * s));
  for (const m of [-1, 1]) p.push(box(0.03, 0.2, 0.03, '#5A5E6A', m * 0.16, 0.62, 0.78 * s));
  p.push(box(0.46, 0.44, 0.44, '#2E3440', 0, 0.84, 0.64 * s), box(0.47, 0.06, 0.45, '#19A8B8', 0, 1.08, 0.64 * s));
  // פנס אחורי ולוחית רישוי צהובה
  glow.push(box(0.16, 0.05, 0.03, '#FF2A3A', 0, 0.62, 0.9 * s));
  p.push(box(0.26, 0.11, 0.02, '#F5C518', 0, 0.42, 0.88 * s), box(0.2, 0.02, 0.021, '#1B1B1B', 0, 0.465, 0.885 * s));
  // קסדה על המושב
  p.push(paint(sc(new THREE.IcosahedronGeometry(1, 1), 0.15, 0.13, 0.16, 0.02, 1.36, 0.64 * s), '#F4EFE6'), box(0.2, 0.06, 0.04, '#14161E', 0.02, 1.33, 0.5 * s));
  // גלגלים קטנים עם חישוק
  for (const z of [-0.58, 0.5]) p.push(wheel(0.2, 0.12, '#14161E', 0, 0.2, z * s), wheel(0.11, 0.13, '#C9CED6', 0, 0.2, z * s));
  // רגלית צד
  p.push(rod([-0.12, 0.26, 0.0], [-0.3, 0.0, 0.05], 0.02, '#5A5E6A', 3));
  return [p, glow, halo].map((l) => merge(l).rotateZ(0.08).translate(x, 0, 0));
}
// חונה לרוחב הנתיב (כמו האופניים בנמל): מאחורי הרץ רואים אותו מהצד. בשני נתיבים: שני קטנועים זה לצד זה
export const parkedScooter = {
  id: 'parkedScooter',
  kind: 'block',
  hitbox: { yMin: 0, yMax: 1.6, depth: 0.9 },
  build(width) {
    const laneW = CONFIG.lanes.width;
    const n = Math.max(1, Math.round(width / laneW));
    const cols = ['#E63946', '#F2C230', '#19A8B8', '#F4EFE6'];
    const lists = [[], [], []];
    for (let i = 0; i < n; i++) {
      const cx = -width / 2 + laneW * (i + 0.5);
      scooter(cols[i % cols.length], i % 2 === 1, 0).forEach((g, k) => { g.rotateY((Math.PI / 2) * (i % 2 ? -1 : 1)); g.translate(cx, 0, 0); lists[k].push(g); });
      lightPool(lists[2], cx, 0, 1.3, '#FFC97A'); // כתם אור מתחת: בלילה רואים אותו בבירור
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
    moveSpeed: () => P().challenge.walkSpeed, // מטרים לשנייה לקראת הרץ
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
    animate(root, { dist, time, data, speed, warnExtra }) {
      const C = P().challenge;
      const u = root.userData;
      const g = u.variants[data.variant % u.variants.length];
      for (const x of u.variants) x.visible = x === g;
      // כמה מטרים הם הלכו לקראת הרץ: מתחילים ללכת כשהרץ רחוק, ונעצרים קצת אחרי שהוא עבר
      const walk = (m) => (C.walkSpeed * Math.max(-2, m)) / Math.max(1, speed);
      g.position.z = -walk(dist);
      animatePartyGroup(g, time + (data.variant + size) * 0.7);
      // הדלת: בקיר שבצד של החבורה, במקום שבו היא הייתה כשהמוזיקה התחילה
      const warnDist = (C.warnSeconds + (warnExtra || 0)) * Math.max(1, speed);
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
