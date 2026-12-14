// מכשולי דיזנגוף סנטר (שלב 6):
//  - שקיות קניות על הרצפה (low): ערימה של שקיות נייר צבעוניות עם ידיות. קופצים מעליהן. בנתיב אחד או על כל הנתיבים.
//  - צמחייה תלויה (high): אדנית שתלויה מהתקרה, וענפים ארוכים שמשתלשלים ממנה. גולשים מתחתיהם.
//  - עגלת דוכן במעבר (block, סטטי): עגלת קניון עם גגון וסחורה. עוברים נתיב. עגלה גדולה חוסמת לפעמים שני נתיבים.
// אתגר הדקה ה-90 "הלכת לאיבוד": הרמפות מתפצלות, ורק דרך אחת מובילה ליציאה.
//  - בכל פיצול: אדנית ארוכה באמצע (הנתיב האמצעי), ועליה ילד סנטר מריר בשחור שמצביע לכיוון הנכון בלי להרים את הראש מהטלפון.
//    מהנתיב השמאלי ממשיכים שמאלה, ומהימני ימינה. מי שנשאר באמצע פוגע באדנית. בתוך ההתפצלות אי אפשר לעבור נתיב.
//  - בפיצול האחרון: ילד מטעה, צבעוני ועם חיוך זדוני, שמצביע לכיוון הלא נכון.
//  - דרך לא נכונה: תריס נסגר ("מבוי סתום"), הרץ מסתובב וחוזר לפיצול. לא יורד לב, מפסידים רק זמן.
//  - ביציאה, ילד סנטר אומר בלי חיוך: "אל תחזור." הכל בנוי בקוד.
import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { box, cyl, ball, rod, merge, mesh, paint } from '../../art/kit.js';
import { buildPerson, walk } from '../../art/people.js';
import { SHOPPER_COLORS, CEIL } from '../../art/dizengoff.js';

const P = () => CONFIG.levels.dizengoff;
const BAG_COLORS = ['#E63946', '#FFC93C', '#12A4B4', '#FFFFFF', '#FF8FB1', '#1B2333', '#7BC67E', '#F4EFE6'];

// ---------- שקיות קניות ----------
function bag(parts, x, z, w, h, col, ry) {
  const g = new THREE.BoxGeometry(w, h, 0.18);
  g.translate(0, h / 2, 0);
  g.rotateY(ry);
  g.translate(x, 0, z);
  parts.push(paint(g, col));
  // ידיות חבל
  for (const s of [-1, 1]) {
    const hx = s * w * 0.22;
    const a = [x + Math.cos(ry) * hx, h, z - Math.sin(ry) * hx];
    parts.push(rod(a, [a[0], h + 0.12, a[2]], 0.012, '#1B2333', 4));
  }
  parts.push(rod([x - Math.cos(ry) * w * 0.22, h + 0.12, z + Math.sin(ry) * w * 0.22], [x + Math.cos(ry) * w * 0.22, h + 0.12, z - Math.sin(ry) * w * 0.22], 0.012, '#1B2333', 4));
}
export const shoppingBags = {
  id: 'shoppingBags',
  kind: 'low',
  hitbox: { yMin: 0, yMax: 0.6, depth: 0.8 },
  build(width) {
    const laneW = CONFIG.lanes.width;
    const n = Math.max(1, Math.round(width / laneW));
    const parts = [];
    for (let i = 0; i < n; i++) {
      const cx = -width / 2 + laneW * (i + 0.5);
      const specs = [[-0.6, 0.1, 0.42, 0.46, 0], [-0.15, -0.15, 0.36, 0.38, 0.3], [0.3, 0.12, 0.44, 0.44, -0.2], [0.7, -0.1, 0.3, 0.34, 0.5]];
      specs.forEach(([x, z, w, h, ry], j) => bag(parts, cx + x, z, w, h, BAG_COLORS[(i * 3 + j) % BAG_COLORS.length], ry));
      // קופסת נעליים שנפלה
      parts.push(box(0.4, 0.16, 0.26, '#C9A36B', cx + 0.05, 0, 0.32), box(0.42, 0.04, 0.28, '#E63946', cx + 0.05, 0.16, 0.32));
    }
    return merge(parts);
  },
};

// ---------- צמחייה תלויה ----------
export const hangingPlants = {
  id: 'hangingPlants',
  kind: 'high',
  hitbox: { yMin: 1.05, yMax: 2.6, depth: 1.0 },
  build(width) {
    const parts = [];
    const w = width - 0.2;
    // אדנית תלויה מהתקרה בכבלים
    parts.push(box(w, 0.45, 0.7, '#E9E2D4', 0, 3.0, 0), box(w + 0.1, 0.08, 0.78, '#B9A88E', 0, 3.45, 0));
    for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) parts.push(rod([x, 3.5, 0], [x, CEIL, 0], 0.015, '#8E959C', 4));
    // עלים על האדנית
    for (let x = -w / 2 + 0.3; x < w / 2; x += 0.55) parts.push(ball(0.3, (x * 10) % 2 > 1 ? '#4E8A45' : '#5F9C4E', x, 3.5, 0, 0));
    // ענפים ארוכים שמשתלשלים עד גובה הראש
    let i = 0;
    for (let x = -w / 2 + 0.15; x <= w / 2 - 0.1; x += 0.24, i++) {
      const z = ((i * 37) % 5 - 2) * 0.09;
      const bottom = 1.14 + ((i * 53) % 4) * 0.06;
      parts.push(box(0.05, 3.0 - bottom, 0.05, '#3F7A3A', x, bottom, z));
      for (let y = bottom; y < 2.9; y += 0.3) {
        const lf = new THREE.BoxGeometry(0.16, 0.08, 0.04);
        lf.rotateZ(((i + y * 10) % 2 ? 0.6 : -0.6));
        lf.translate(x + ((i % 2) ? 0.06 : -0.06), y + 0.05, z + 0.02);
        parts.push(paint(lf, i % 3 ? '#5F9C4E' : '#4E8A45'));
      }
    }
    return merge(parts);
  },
};

// ---------- עגלת דוכן ----------
function cartParts(cx, w, k) {
  const parts = [];
  const hw = w / 2;
  const stripe = ['#12A4B4', '#FF6B35', '#7BC67E'][k % 3];
  // ארון עם גלגלים
  parts.push(box(w, 0.9, 1.1, '#EFEAE0', cx, 0.12, 0), box(w + 0.06, 0.08, 1.16, stripe, cx, 0.9, 0));
  for (const x of [-hw + 0.15, hw - 0.15]) for (const z of [-0.4, 0.4]) parts.push(cyl(0.09, 0.09, 0.12, '#3A3F4A', 8, cx + x, 0, z));
  // סחורה על הדלפק: כיסויים לטלפון ומשקפי שמש, בצבעים
  for (let i = 0; i < Math.floor(w / 0.3); i++) {
    parts.push(box(0.18, 0.3, 0.06, BAG_COLORS[(i + k) % BAG_COLORS.length], cx - hw + 0.2 + i * 0.3, 0.98, 0.25 - (i % 2) * 0.3));
  }
  // מדף זכוכית עליון ועמודים
  for (const x of [-hw + 0.06, hw - 0.06]) for (const z of [-0.5, 0.5]) parts.push(cyl(0.035, 0.035, 1.5, '#8E959C', 5, cx + x, 0.98, z));
  parts.push(box(w, 0.05, 1.0, '#CFE2E6', cx, 1.6, 0));
  for (let i = 0; i < Math.floor(w / 0.4); i++) parts.push(box(0.26, 0.16, 0.2, BAG_COLORS[(i + k + 3) % BAG_COLORS.length], cx - hw + 0.25 + i * 0.4, 1.65, 0));
  // גגון בפסים
  const n = Math.max(3, Math.round(w / 0.35));
  for (let i = 0; i < n; i++) parts.push(box(w / n, 0.12, 1.3, i % 2 ? '#FFFFFF' : stripe, cx - hw + (i + 0.5) * (w / n), 2.45, 0));
  // שלט קטן בלי טקסט
  parts.push(box(w * 0.6, 0.3, 0.05, '#1B2333', cx, 2.15, 0.62));
  return parts;
}
export const kioskCart = {
  id: 'kioskCart',
  kind: 'block',
  hitbox: { yMin: 0, yMax: 2.6, depth: 1.3 },
  build(width) {
    const laneW = CONFIG.lanes.width;
    const n = Math.max(1, Math.round(width / laneW));
    if (n >= 2) return merge(cartParts(0, width * 0.9, 1)); // עגלה גדולה על שני נתיבים
    return merge(cartParts(0, laneW * 0.82, 0));
  },
};

// ---------- ילדי הסנטר ----------
// ילד סנטר מריר: בגדים שחורים, ראש מורכן לטלפון, פרצוף חמוץ. הילד המטעה: צבעוני, כובע הפוך וחיוך זדוני
// ילדים בני 12-13 בערך: נמוכים, וראש גדול יחסית לגוף
const KID_HEIGHT = 1.3;
const KID_HEAD = 1.3;
function buildKid(liar) {
  const o = liar
    ? { skin: '#E0AC83', shirt: '#FFC93C', pants: '#12A4B4', hair: '#A0703C', hat: 'cap', capColor: '#E63946', shoes: '#FF8FB1', height: KID_HEIGHT - 0.04, headScale: KID_HEAD }
    : { skin: '#F2C9A5', shirt: '#1E1F26', pants: '#1E1F26', hair: '#1B1B1B', shoes: '#1E1F26', height: KID_HEIGHT, headScale: KID_HEAD };
  const p = buildPerson(o);
  const { person, arms } = p.userData.person;
  const face = [];
  if (liar) {
    face.push(box(0.16, 0.05, 0.03, '#FFFFFF', 0, 1.62, 0.155), box(0.05, 0.05, 0.03, '#1B2333', 0.08, 1.645, 0.155)); // חיוך עקום
    face.push(box(0.08, 0.025, 0.03, '#5A3A22', -0.06, 1.79, 0.15), box(0.08, 0.025, 0.03, '#5A3A22', 0.07, 1.8, 0.15)); // גבות מורמות
    face.push(box(0.43, 0.08, 0.26, '#FF6B35', 0, 1.12, 0), box(0.43, 0.08, 0.26, '#FF6B35', 0, 1.3, 0)); // פסים בחולצה
  } else {
    face.push(box(0.1, 0.025, 0.03, '#7A4A3A', 0, 1.63, 0.155)); // פה חמוץ
    face.push(box(0.09, 0.025, 0.03, '#1B1B1B', -0.06, 1.77, 0.15, 0.3), box(0.09, 0.025, 0.03, '#1B1B1B', 0.06, 1.77, 0.15, -0.3)); // גבות מכווצות
    face.push(box(0.36, 0.2, 0.2, '#1E1F26', 0, 1.62, -0.12)); // קפוצ'ון
  }
  // הפנים גדלות יחד עם הראש (הפסים בחולצה נשארים במקום)
  for (const g of face) {
    const bb = (g.computeBoundingBox(), g.boundingBox);
    if (bb.min.y < 1.5) continue;
    g.translate(0, -1.53, 0);
    g.scale(KID_HEAD, KID_HEAD, KID_HEAD);
    g.translate(0, 1.53, 0);
  }
  person.add(mesh(merge(face)));
  // טלפון ביד שמאל (הילד הישר) עם מסך מואר
  const phone = mesh(merge([box(0.09, 0.16, 0.02, '#1B2333', 0, -0.7, 0.08), box(0.07, 0.12, 0.01, '#9ED3E8', 0, -0.68, 0.095)]));
  if (!liar) arms[0].add(phone);
  p.userData.liar = liar;
  return p;
}
// side: לאן מצביעים (-1 שמאל, 1 ימין). away: הרץ כבר עבר
function poseKid(p, { time, side, away }) {
  const { person, arms } = p.userData.person;
  const liar = p.userData.liar;
  arms[0].rotation.set(0, 0, 0);
  arms[1].rotation.set(0, 0, 0);
  const point = side > 0 ? arms[1] : arms[0];
  const other = side > 0 ? arms[0] : arms[1];
  if (liar) {
    // מצביע בהתלהבות, מקפץ, ויד שנייה על המותן
    person.position.y = Math.abs(Math.sin(time * 6)) * 0.05;
    person.rotation.x = 0;
    person.rotation.z = -side * 0.15;
    point.rotation.z = side * (1.45 + Math.sin(time * 8) * 0.18);
    other.rotation.z = -side * 0.5;
    other.rotation.x = -0.3;
    p.rotation.y = side * 0.25;
  } else {
    // מצביע ביד רפויה, בלי להרים את הראש מהטלפון
    person.position.y = 0;
    person.rotation.x = away ? 0.05 : 0.18; // כתפיים שמוטות
    person.rotation.z = -side * 0.12; // נשען לכיוון שאליו מצביעים, כדי שיראו את זה מרחוק
    point.rotation.z = side * (1.5 + Math.sin(time * 1.5) * 0.04);
    other.rotation.x = -1.3; // היד השנייה מול הפנים (עם הטלפון, כשמצביעים ימינה)
    p.rotation.y = side * 0.15;
  }
}

// ---------- הפיצול ----------
// אדנית ארוכה בנתיב האמצעי, מתחילת הפיצול ועד שהשבילים מתאחדים. על הקצה הקדמי עומד הילד.
// מעל כל אחד מהנתיבים הצדדיים: מסגרת של תריס (כמו בכניסה לחנות). בדרך הלא נכונה התריס נסגר מול הרץ
// תריס מתכת עם פסים אופקיים (גובה 1, נמתח לגובה המלא כשהוא נסגר)
function shutterGeo() {
  const parts = [box(1, 1, 0.08, '#9AA0A6', 0, -1, 0)];
  for (let y = -0.95; y < 0; y += 0.1) parts.push(box(1.01, 0.015, 0.09, '#7D838A', 0, y, 0));
  return merge(parts);
}
export const forkDivider = {
  id: 'forkDivider',
  kind: 'block',
  noPop: true,
  noKnock: true,
  warnSound: 'kidPoint',
  get viewSeconds() { return P().challenge.viewSeconds; },
  warnSeconds: () => P().challenge.warnSeconds,
  hitbox: { yMin: 0, yMax: 2.6, depth: 1.6 },
  get tailMeters() { return P().challenge.branchMeters + 1; }, // האדנית ממשיכה עוד כך-וכך מטרים אחרי הילד
  buildObject() {
    const C = P().challenge;
    const laneW = CONFIG.lanes.width;
    const L = C.branchMeters;
    const root = new THREE.Group();
    const parts = [];
    // האדנית: קצה קדמי מעוגל (ועליו הילד), וגוף ארוך עם צמחים. מעליה מחיצת זכוכית, כך שרואים שהמעבר מתפצל לשניים
    parts.push(cyl(0.85, 0.8, 0.95, '#B9A88E', 10, 0, 0, 0));
    parts.push(cyl(0.9, 0.9, 0.08, '#D8CFBF', 10, 0, 0.95, 0));
    parts.push(box(1.3, 0.9, L - 0.8, '#B9A88E', 0, 0, -L / 2 - 0.4), box(1.4, 0.08, L - 0.8, '#D8CFBF', 0, 0.9, -L / 2 - 0.4));
    for (let z = -1.6; z > -L + 0.5; z -= 1.4) parts.push(ball(0.38, z % 2.8 ? '#4E8A45' : '#5F9C4E', 0.35, 1.15, z, 0));
    parts.push(box(0.12, 1.7, L - 1.4, '#CFE2E6', -0.2, 0.98, -L / 2 - 0.7)); // מחיצת זכוכית
    for (let z = -0.7; z > -L; z -= 2) parts.push(box(0.16, 1.75, 0.08, '#4A4F57', -0.2, 0.98, z));
    parts.push(box(0.18, 0.08, L - 1.4, '#4A4F57', -0.2, 2.7, -L / 2 - 0.7));
    // מסגרות התריסים מעל הנתיבים הצדדיים: עמודים כהים ותוף התריס המגולגל למעלה
    const S = C.shutterMeters;
    for (const s of [-1, 1]) {
      const inX = s * 0.75;
      const outX = s * (laneW + 1.3);
      parts.push(box(0.22, 3.4, 0.3, '#4A4F57', inX, 0, -S), box(0.22, 3.4, 0.3, '#4A4F57', outX, 0, -S));
      const drum = new THREE.CylinderGeometry(0.28, 0.28, Math.abs(outX - inX), 8);
      drum.rotateZ(Math.PI / 2);
      drum.translate((inX + outX) / 2, 3.55, -S);
      parts.push(paint(drum, '#6B7178'));
    }
    root.add(mesh(merge(parts)));
    // התריסים (נסגרים רק בדרך הלא נכונה)
    const shutters = [-1, 1].map((s) => {
      const m = mesh(shutterGeo());
      m.position.set(s * (laneW / 2 + 0.55), 3.4, -S);
      m.scale.set(laneW + 0.25, 0.05, 1);
      root.add(m);
      return m;
    });
    // הילדים: אחד ישר ואחד מטעה. מוצג רק המתאים לפיצול
    const kid = buildKid(false);
    const liar = buildKid(true);
    for (const k of [kid, liar]) {
      k.position.set(0, 0.99, 0.1);
      root.add(k);
    }
    root.userData = { shutters, kid, liar };
    return root;
  },
  // data.fork: { correct (נתיב 0 או 2), liar, closedLane, slamAt }
  animate(root, { time, dist, data }) {
    const f = data.fork;
    const u = root.userData;
    u.kid.visible = !f.liar;
    u.liar.visible = f.liar;
    const kid = f.liar ? u.liar : u.kid;
    const pointLane = f.liar ? 2 - f.correct : f.correct;
    poseKid(kid, { time, side: pointLane === 0 ? -1 : 1, away: dist < -2 });
    // התריס: נסגר מהר כשנכנסים לדרך הלא נכונה, ונשאר סגור
    u.shutters.forEach((m, i) => {
      const lane = i === 0 ? 0 : 2;
      let k = 0;
      if (f.closedLane === lane) k = f.slamAt >= 0 ? Math.min(1, (time - f.slamAt) / 0.22) : 1;
      m.scale.y = 0.05 + k * (3.4 - 0.05);
    });
  },
};

// מסלול האתגר: פיצולים במרווחים שווים. בין שני פיצולים לפעמים מכשול אחד (שקיות או צמחייה על כל הנתיבים).
// לכל פיצול דרך נכונה (שמאל או ימין). בפיצול האחרון: הילד המטעה. הפופקורן בדרך הנכונה
export function planForks({ C, rnd, speed, start, end, allLanes, obstacles, extraItems }) {
  const n = C.forks;
  const last = end - C.branchMeters - speed * 0.6;
  const gap = n > 1 ? (last - start) / (n - 1) : 0;
  let prev = -1;
  let same = 0;
  const I = CONFIG.items;
  for (let i = 0; i < n; i++) {
    const d = start + i * gap;
    // לא יותר מפעמיים ברצף לאותו צד
    let correct = rnd.chance(0.5) ? 0 : 2;
    if (correct === prev && same >= 2) correct = 2 - correct;
    same = correct === prev ? same + 1 : 1;
    prev = correct;
    const fork = { correct, liar: i === n - 1, closedLane: -1, slamAt: -1, decided: false };
    obstacles.push({ d, kind: 'block', def: forkDivider, lanes: [1], challenge: true, noTrail: true, fork });
    // פופקורן אחרי השערים, כשהדרכים מתחברות שוב, בנתיב אקראי (שובל בתוך השער היה מסגיר את הדרך הנכונה)
    const td = d + C.branchMeters + speed * 0.6; // זמן לעבור נתיב אחרי היציאה מהשער
    if (td + (I.trailLength - 1) * I.spacing < end - 2) {
      const lane = rnd.pick([0, 1, 2]);
      for (let k = 0; k < I.trailLength; k++) extraItems.push({ d: td + k * I.spacing, lane, h: I.height });
    }
    // מכשול אחד בין הפיצולים
    if (i < n - 1 && rnd.chance(C.betweenChance)) {
      const kind = rnd.chance(0.5) ? 'low' : 'high';
      const def = kind === 'low' ? shoppingBags : hangingPlants;
      obstacles.push({ d: d + C.branchMeters + (gap - C.branchMeters) * 0.45, kind, def, lanes: [...allLanes], challenge: true });
    }
  }
}

// ---------- היציאה: "אל תחזור." ----------
export function buildExitKid() {
  const root = new THREE.Group();
  const p = buildKid(false);
  const { arms } = p.userData.person;
  // ידיים שלובות
  arms[0].rotation.set(-1.2, 0, 0.9);
  arms[1].rotation.set(-1.2, 0, -0.9);
  root.add(p);
  root.userData = { p };
  return root;
}
export function animateExitKid(root, { time, dx, dz }) {
  const { p } = root.userData;
  p.userData.person.person.rotation.x = 0.06;
  // מסתובב לאט אחרי הרץ, בלי חיוך
  p.rotation.y = Math.atan2(dx, Math.max(0.5, dz)) * 0.6 - 0.4 + Math.sin(time * 0.7) * 0.03;
}

// ---------- קונים בחזית החנויות (קישוט) ----------
export function buildShopper(i) {
  const o = SHOPPER_COLORS[i % SHOPPER_COLORS.length];
  const p = buildPerson({ ...o, height: 1.65 + (i % 3) * 0.07 });
  // שקית קניות ביד
  p.userData.person.arms[i % 2].add(mesh(merge([box(0.3, 0.34, 0.12, o.bag, 0, -0.95, 0.02), box(0.12, 0.1, 0.02, '#1B2333', 0, -0.62, 0.02)])));
  return p;
}
// עומדים מול ויטרינה ומסתכלים, ומדי פעם מסתובבים אחרי הרץ
export function animateShopper(p, { time, i, dz }) {
  const look = dz > 0 && dz < 6 ? 0.9 : 0;
  p.rotation.y = -Math.PI / 2 + look * 0.8 + Math.sin(time * 0.6 + i) * 0.1;
  walk(p, 0, 0);
  p.userData.person.arms[(i + 1) % 2].rotation.x = -0.4 + Math.sin(time * 0.9 + i) * 0.1;
}
