// מכשולי שוק הכרמל (שלב 5):
//  - אבטיחים (low): ערימה על משטח עץ, או עגלת יד עמוסה. קופצים מעליהם. בנתיב אחד או על כל הנתיבים.
//  - יריעה שצנחה נמוך (high): בד שנקרע מהתקרה ותלוי נמוך. גולשים מתחתיו.
//  - רוכל שמושיט טעימה (block, נע): עומד ליד הדוכן, ורגע לפני שהרץ מגיע יוצא לנתיב עם מגש ונשאר שם.
//    לפניו נשמעת קריאה: "רק היום!", "הכל בעשר!", "מה בשבילך אחי?". עוברים נתיב.
// אתגר הדקה ה-90 "גשם על היריעות": יורד גשם, והמים שמצטברים על היריעות נשפכים כמפל לנתיב.
// רואים את היריעה מתנפחת ושומעים בעבוע, ואז עוברים לנתיב יבש. בהמשך לפעמים שני מפלים יחד, ותמיד נשאר נתיב יבש.
// בסוף, רוכל עם מטאטא שופך את המים בדיוק על הרץ בקו הסיום (קישוט מצחיק, לא מוריד לב). הכל בנוי בקוד.
import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { box, cyl, ball, rod, merge, mesh, paint } from '../../art/kit.js';
import { buildPerson, walk } from '../../art/people.js';
import { TARPS, TARP_Y } from '../../art/carmel.js';

const P = () => CONFIG.levels.carmel;

// ---------- אבטיחים ----------
// אבטיח: אליפסה ירוקה בהירה עם פסים כהים לאורכו (הפסים נצבעים לפי הזווית סביב הציר הארוך)
const LIGHT = new THREE.Color('#7DAE55');
const DARK = new THREE.Color('#2F5E2A');
function watermelon(parts, x, y, z, r = 0.19, rot = 0) {
  const g = new THREE.SphereGeometry(r, 14, 8);
  g.rotateX(Math.PI / 2); // הציר הארוך לאורך z
  g.scale(1, 0.92, 1.3);
  const geo = paint(g, '#7DAE55');
  const pos = geo.attributes.position;
  const col = geo.attributes.color;
  for (let v = 0; v < pos.count; v += 3) {
    // צבע אחיד לכל משולש, לפי הזווית של מרכזו
    const cx = (pos.getX(v) + pos.getX(v + 1) + pos.getX(v + 2)) / 3;
    const cy = (pos.getY(v) + pos.getY(v + 1) + pos.getY(v + 2)) / 3;
    const band = Math.floor(((Math.atan2(cy, cx) + Math.PI) / (Math.PI * 2)) * 14) % 2;
    const c = band ? DARK : LIGHT;
    for (let k = 0; k < 3; k++) col.setXYZ(v + k, c.r, c.g, c.b);
  }
  geo.rotateY(rot);
  geo.translate(x, y, z);
  parts.push(geo);
}
// חצי אבטיח פתוח לראווה: אדום, קליפה לבנה-ירוקה וגרעינים שחורים
function halfMelon(parts, x, y, z) {
  const rind = new THREE.CylinderGeometry(0.19, 0.19, 0.04, 14);
  rind.rotateX(Math.PI / 2 - 0.5);
  rind.translate(x, y + 0.17, z + 0.02);
  parts.push(paint(rind, '#DDE8C8'));
  const flesh = new THREE.CylinderGeometry(0.165, 0.165, 0.05, 14);
  flesh.rotateX(Math.PI / 2 - 0.5);
  flesh.translate(x, y + 0.17, z + 0.03);
  parts.push(paint(flesh, '#E2384E'));
  const back = new THREE.SphereGeometry(0.19, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  back.rotateX(-Math.PI / 2 - 0.5);
  back.translate(x, y + 0.17, z);
  parts.push(paint(back, '#2F5E2A'));
  for (const [dx, dy] of [[-0.06, 0.04], [0.05, 0.06], [0, -0.03], [0.08, -0.04], [-0.08, -0.05]]) {
    parts.push(box(0.018, 0.03, 0.02, '#1B1B1B', x + dx, y + 0.17 + dy * Math.cos(0.5), z + 0.07 + dy * 0.4));
  }
}
// משטח עץ נמוך, ועליו פירמידה של אבטיחים בשתי שורות, חצי פתוח לראווה ושלט קרטון על מקל
function palletPile(cx, w) {
  const parts = [];
  parts.push(box(w, 0.1, 0.9, '#B08A5A', cx, 0, 0));
  for (let x = -w / 2 + 0.1; x < w / 2; x += 0.35) parts.push(box(0.04, 0.02, 0.9, '#8A6A3F', cx + x, 0.1, 0));
  const n = Math.max(3, Math.round(w / 0.4));
  const step = (w - 0.3) / (n - 1);
  for (let i = 0; i < n; i++) {
    const x = cx - w / 2 + 0.15 + i * step;
    watermelon(parts, x, 0.27, -0.18, 0.19, (i % 3 - 1) * 0.15);
    watermelon(parts, x + step * 0.1, 0.27, 0.22, 0.18, (i % 2) * 0.2);
    if (i < n - 1 && i % 2 === 0) watermelon(parts, x + step / 2, 0.5, 0.02, 0.17, 0.3);
  }
  halfMelon(parts, cx + w / 2 - 0.35, 0.1, 0.38);
  // שלט קרטון בלי טקסט
  parts.push(rod([cx - w / 2 + 0.15, 0.1, 0.35], [cx - w / 2 + 0.15, 0.95, 0.35], 0.015, '#8A6A3F'));
  parts.push(box(0.38, 0.26, 0.02, '#D8C29A', cx - w / 2 + 0.15, 0.78, 0.36));
  return parts;
}
// עגלת יד מעץ עם שני גלגלים וידיות, עמוסה אבטיחים
function cartPile(cx, w) {
  const parts = [];
  const cw = Math.min(w, 1.9);
  const reps = Math.max(1, Math.round(w / 2.2));
  const span = w / reps;
  for (let r = 0; r < reps; r++) {
    const x0 = cx - w / 2 + span * (r + 0.5);
    parts.push(box(cw - 0.2, 0.06, 0.9, '#9A7448', x0, 0.22, 0));
    for (const s of [-1, 1]) parts.push(box(0.05, 0.14, 0.9, '#7A5A36', x0 + s * (cw / 2 - 0.12), 0.28, 0));
    parts.push(box(cw - 0.2, 0.14, 0.05, '#7A5A36', x0, 0.28, 0.45), box(cw - 0.2, 0.14, 0.05, '#7A5A36', x0, 0.28, -0.45));
    for (const s of [-1, 1]) {
      const wh = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 12);
      wh.rotateZ(Math.PI / 2);
      wh.translate(x0 + s * (cw / 2 - 0.05), 0.2, 0);
      parts.push(paint(wh, '#3A3F4A'));
      parts.push(rod([x0 + s * (cw / 2 - 0.3), 0.3, 0.45], [x0 + s * (cw / 2 - 0.3), 0.5, 0.95], 0.03, '#7A5A36')); // ידיות
    }
    const n = Math.max(2, Math.round((cw - 0.3) / 0.42));
    for (let i = 0; i < n; i++) {
      const x = x0 - (cw - 0.6) / 2 + i * ((cw - 0.6) / Math.max(1, n - 1));
      watermelon(parts, x, 0.42, -0.2, 0.17, i * 0.2);
      watermelon(parts, x + 0.05, 0.42, 0.2, 0.17, -i * 0.15);
    }
    halfMelon(parts, x0 + cw / 2 - 0.4, 0.5, 0.1);
  }
  return parts;
}
export const watermelons = {
  id: 'watermelons',
  kind: 'low',
  hitbox: { yMin: 0, yMax: 0.6, depth: 0.8 },
  build(width) {
    return merge(P().melonStyle === 'cart' ? cartPile(0, width - 0.2) : palletPile(0, width - 0.2));
  },
};

// ---------- יריעה שצנחה ----------
// בד דהוי שנקרע מהתקרה: תלוי משני חבלים, והשפה התחתונה שלו שוקעת באמצע (הכי נמוך: 1.25 מטר)
export const fallenTarp = {
  id: 'fallenTarp',
  kind: 'high',
  hitbox: { yMin: 1.05, yMax: 2.6, depth: 1.0 },
  build(width) {
    const parts = [];
    const w = width + 0.3;
    // בד מפוספס דהוי (כתום וקרם), כדי שיבלוט מול התקרה
    const strips = Math.max(4, Math.round(w / 0.55));
    const sw = w / strips;
    for (let i = 0; i < strips; i++) {
      const x0 = -w / 2 + i * sw;
      const g = new THREE.PlaneGeometry(sw, 1.6, 2, 2);
      const pos = g.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v) + x0 + sw / 2;
        const y = pos.getY(v);
        const sag = Math.cos((x / w) * Math.PI) * 0.3; // השפה התחתונה שוקעת באמצע
        pos.setX(v, x);
        if (y < 0) pos.setY(v, y - sag + 0.3);
        pos.setZ(v, Math.sin((x / w) * Math.PI * 3) * 0.06); // קפלים
      }
      g.translate(0, 2.05, 0);
      const col = i % 2 ? '#E9DCC0' : '#D98C5F';
      parts.push(paint(g.clone(), col), paint(g.clone().rotateY(Math.PI), col));
    }
    // פס כהה של בד מקופל בשפה העליונה, וחבלים עד התקרה
    parts.push(box(w, 0.12, 0.12, '#8F8574', 0, 2.8, 0));
    for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) parts.push(rod([x, 2.85, 0], [x * 1.1, TARP_Y + 0.2, -0.4], 0.02, '#D8CDB5'));
    return merge(parts);
  },
};

// ---------- רוכל שמושיט טעימה ----------
const VENDORS = [
  { skin: '#C68A5E', shirt: '#2E6B8A', pants: '#3A3F4A', hair: '#1B1B1B', mustache: true, belly: true },
  { skin: '#E0AC83', shirt: '#F2E6D0', pants: '#5E4A3A', hair: '#5A3A22', hat: 'cap', capColor: '#C0643A' },
  { skin: '#9C6644', shirt: '#7BA35A', pants: '#2E3A59', hair: '#2B1D14', chain: true },
];
function buildVendor(k) {
  const p = buildPerson({ ...VENDORS[k % VENDORS.length], height: 1.75 });
  // מגש קטן ביד ימין, מושט קדימה, ועליו כוסות וחתיכות פרי
  const { arms } = p.userData.person;
  const tray = [box(0.5, 0.03, 0.34, '#C9CDD2', 0, -0.66, 0.14)];
  for (const x of [-0.15, 0, 0.15]) tray.push(cyl(0.04, 0.035, 0.08, '#FFFFFF', 6, x, -0.63, 0.08));
  for (const x of [-0.12, 0.1]) tray.push(ball(0.05, '#E8742A', x, -0.6, 0.22));
  arms[1].add(mesh(merge(tray)));
  return p;
}
export const vendor = {
  id: 'vendor',
  kind: 'block',
  noPop: true,
  warnSound: 'vendor',
  warnSeconds: () => P().vendor.warnSeconds,
  hitbox: { yMin: 0, yMax: 2.0, depth: 1.0 },
  buildObject() {
    const root = new THREE.Group();
    const p = buildVendor(Math.floor(Math.random() * 3));
    root.add(p);
    root.userData = { p };
    return root;
  },
  // t = שניות עד שהרץ מגיע. runnerX = מיקום הרץ יחסית למרכז הנתיב. הרוכל יוצא מהצד הקרוב לדוכן
  animate(root, { t, time, seed }) {
    const V = P().vendor;
    const { p } = root.userData;
    const laneX = root.parent ? root.parent.position.x : 0;
    const side = Math.abs(laneX) > 0.5 ? Math.sign(laneX) : (seed % 2 ? 1 : -1);
    const from = side * (4.6 - Math.abs(laneX)); // ליד הדוכן, מול השולחן
    // מתי הוא יוצא ומתי מגיע לאמצע הנתיב
    const k = Math.min(1, Math.max(0, (V.stepOutSeconds - t) / (V.stepOutSeconds - V.inLaneSeconds)));
    const e = k * k * (3 - 2 * k);
    root.position.x = from * (1 - e);
    const { arms } = p.userData.person;
    if (k > 0 && k < 1) {
      walk(p, time * 11, 0.6);
      p.rotation.y = -side * Math.PI / 2;
    } else {
      walk(p, 0, 0);
      p.rotation.y = 0; // פונה אל הרץ
    }
    arms[1].rotation.x = -1.35 + Math.sin(time * 4 + seed) * 0.08; // מושיט את המגש
    arms[0].rotation.x = k >= 1 ? -0.4 + Math.sin(time * 6 + seed) * 0.4 : arms[0].rotation.x; // מנופף
  },
};

// ---------- אתגר: גשם על היריעות ----------
// מפל מים מהיריעה לנתיב (או לשני נתיבים). t = שניות עד שהרץ מגיע לנקודה.
// היריעה מתנפחת מרגע שהמכשול מופיע, ובזמן pourSeconds לפני שהרץ מגיע המים נשפכים, ונשארים לרגע
const waterMat = new THREE.MeshBasicMaterial({ color: '#9ED3E8', transparent: true, opacity: 0.72, depthWrite: false });
const puddleMat = new THREE.MeshBasicMaterial({ color: '#7FB6CC', transparent: true, opacity: 0.55, depthWrite: false });
export const waterfall = {
  id: 'waterfall',
  kind: 'block',
  noPop: true,
  warnSound: 'bubble',
  hitbox: { yMin: 0, yMax: 3.0, depth: 1.2 },
  buildObject(width) {
    const root = new THREE.Group();
    const w = width - 0.5;
    // הבטן של היריעה: בד שמתנפח מתחת לתקרה
    const bellyGeo = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const belly = mesh(paint(bellyGeo, '#7F95A8')); // בד רטוב וכהה, מלא מים
    belly.position.y = TARP_Y + 0.15;
    root.add(belly);
    // עמוד המים
    const colGeo = new THREE.BoxGeometry(w, 1, 0.7, 1, 1, 1);
    colGeo.translate(0, -0.5, 0);
    const column = new THREE.Mesh(colGeo, waterMat);
    column.position.y = TARP_Y;
    root.add(column);
    // שלולית וטיפות שמתיזות למטה
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), puddleMat);
    puddle.position.y = 0.03;
    root.add(puddle);
    const drops = [];
    for (let i = 0; i < 8; i++) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.06), waterMat);
      root.add(d);
      drops.push(d);
    }
    root.userData = { belly, column, puddle, drops, w };
    return root;
  },
  animate(root, { t, time, seed, pace }) {
    const C = P().challenge;
    const u = root.userData;
    const pour = C.pourSecondsSlow + (C.pourSecondsFast - C.pourSecondsSlow) * (pace || 0);
    const from = CONFIG.view.obstacleSeconds;
    // התנפחות: גדלה עד רגע השפיכה, ואז מתרוקנת
    const swell = t > pour ? Math.min(1, (from - t) / (from - pour)) : Math.max(0, 1 + (t - pour) * 5);
    const wob = 1 + Math.sin(time * 9 + seed) * 0.05 * swell;
    u.belly.scale.set((u.w / 2 + 0.3) * (0.4 + 0.6 * swell) * wob, 0.25 + swell * 1.15, 0.9 * (0.5 + 0.5 * swell) * wob);
    // מפל: נופל מהתקרה לקרקע ב-0.18 שניות, נשאר, ונחלש אחרי שהרץ עבר
    const k = t < pour ? Math.min(1, (pour - t) / 0.18) : 0;
    u.column.visible = k > 0 && t > -0.9;
    u.column.scale.set(1, Math.max(0.01, k * TARP_Y), 1);
    u.puddle.visible = k >= 1 || t < pour - 0.18;
    const ps = Math.min(1, (pour - t) / 0.6);
    u.puddle.scale.setScalar(Math.max(0.01, (u.w / 2 + 0.5) * ps));
    // טיפות: מטפטפות מהבטן לפני השפיכה, ומתיזות אחרי
    u.drops.forEach((d, i) => {
      const ph = (time * 1.6 + i * 0.37 + seed * 0.1) % 1;
      if (k >= 1) {
        d.position.set(Math.sin(i * 2.4) * (u.w / 2 + 0.3) * ph, 0.2 + Math.sin(ph * Math.PI) * 0.8, Math.cos(i * 2.4) * 0.6 * ph);
      } else {
        d.position.set(((i / 7) - 0.5) * u.w * 0.6, TARP_Y - ph * TARP_Y, 0);
        d.visible = swell > 0.2;
        return;
      }
      d.visible = t > -0.9;
    });
  },
};

// מסלול הגשם: מפל בכל פעם לנתיב אחר. מאמצע האתגר לפעמים שני מפלים יחד (שני נתיבים צמודים), ותמיד נשאר נתיב יבש.
// הקצב עולה לאורך האתגר
export function planRain({ C, rnd, speed, start, end, allLanes, obstacles }) {
  let g = start;
  let lastLanes = [];
  while (g < end - C.spacingEnd * speed) {
    const p = Math.min(1, (g - start) / (end - start));
    let lanes;
    // שני מפלים רק אחרי מפל בנתיב צדדי, ותמיד כך שהנתיב היבש הוא הצד הרחוק ממנו:
    // מי שהתחמק מהמפל הקודם צריך לכל היותר מעבר נתיב אחד כדי להגיע לנתיב היבש
    const last = lastLanes.length === 1 ? lastLanes[0] : -1;
    const edge = last === 0 || last === allLanes.length - 1;
    const dbl = edge && p >= C.doubleFromFraction && rnd.chance(C.doubleChance);
    if (dbl) {
      lanes = last === 0 ? [0, 1] : [last - 1, last];
    } else {
      lanes = [rnd.pick(allLanes.filter((l) => !lastLanes.includes(l) || lastLanes.length > 1))];
    }
    obstacles.push({ d: g, kind: 'block', def: waterfall, lanes, challenge: true, pace: p });
    lastLanes = lanes;
    const spacingSec = C.spacingStart + (C.spacingEnd - C.spacingStart) * p;
    g += spacingSec * speed * (dbl ? 1.15 : 1);
  }
}

// ---------- הסיום: הרוכל עם המטאטא ----------
// עומד ליד קו הסיום ודוחף את היריעה עם מטאטא. כשהרץ עובר בקו הסיום, המים נשפכים בדיוק עליו (קישוט, לא פוגע)
export function buildBroomVendor() {
  const root = new THREE.Group();
  const p = buildPerson({ skin: '#C68A5E', shirt: '#F2E6D0', pants: '#3A3F4A', hair: '#8A8A8A', mustache: true, belly: true, hat: 'cap', capColor: '#2E6B8A' });
  const { arms } = p.userData.person;
  // המטאטא ביד ימין, מורם למעלה אל היריעה
  arms[1].add(mesh(merge([rod([0, -0.6, 0], [0, -2.6, 0.1], 0.03, '#8A5A33'), box(0.5, 0.25, 0.12, '#C9A04E', 0, -2.85, 0.1)])));
  root.add(p);
  // מפל המים שנופל על הרץ, ושפריץ טיפות
  const colGeo = new THREE.BoxGeometry(1.2, 1, 1.0);
  colGeo.translate(0, -0.5, 0);
  const column = new THREE.Mesh(colGeo, waterMat);
  column.visible = false;
  root.add(column);
  const drops = [];
  for (let i = 0; i < 14; i++) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.08), waterMat);
    d.visible = false;
    root.add(d);
    drops.push({ m: d, v: new THREE.Vector3() });
  }
  root.userData = { p, column, drops, splashT: -1 };
  return root;
}
// dx = מיקום הרץ לרוחב יחסית לרוכל. splashT = שניות מאז שהמים נשפכו (שלילי: עוד לא)
export function animateBroomVendor(root, { time, dx, dz, splashT, dt }) {
  const u = root.userData;
  const { arms } = u.p.userData.person;
  // מנסה לדחוף את היריעה: המטאטא עולה ויורד
  arms[1].rotation.x = Math.PI + Math.sin(time * 6) * 0.25;
  arms[1].rotation.z = 0.35;
  arms[0].rotation.x = -2.6 + Math.sin(time * 6) * 0.2;
  u.p.rotation.y = -0.7; // פונה חצי אל הרץ
  const on = splashT >= 0 && splashT < 0.9;
  u.column.visible = on;
  if (on) {
    const k = Math.min(1, splashT / 0.15);
    u.column.position.set(dx, TARP_Y, dz);
    u.column.scale.set(1, k * TARP_Y * (splashT > 0.6 ? Math.max(0.05, (0.9 - splashT) / 0.3) : 1), 1);
  }
  for (const q of u.drops) {
    if (splashT >= 0 && splashT < 1.4) {
      if (!q.m.visible) {
        q.m.visible = true;
        q.m.position.set(dx, 0.4, dz);
        const a = Math.random() * Math.PI * 2;
        q.v.set(Math.cos(a) * (1.5 + Math.random() * 2.5), 2 + Math.random() * 3, Math.sin(a) * 2);
      }
      q.v.y -= 12 * dt;
      q.m.position.addScaledVector(q.v, dt);
      if (q.m.position.y < 0) q.m.visible = false;
    } else {
      q.m.visible = false;
    }
  }
}

export const carmelObstacles = { low: watermelons, high: fallenTarp, block: vendor };
