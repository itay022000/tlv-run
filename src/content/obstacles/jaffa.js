// מכשולי יפו (שלב 4):
//  - ספה עתיקה מהפשפשים (low): קופצים מעליה. בנתיב אחד או על כל הנתיבים.
//  - קשת אבן נמוכה (high): קשת על כל רוחב הסמטה. גולשים מתחתיה.
//  - דוכן פשפשים (block, סטטי): שולחן עם עתיקות וגגון. עוברים נתיב. לפעמים דוכן גדול על שני נתיבים.
// אתגר הדקה ה-90 "מפולת העתיקות": דוכן מתמוטט מאחור, ועתיקות עפות מעל הראש, נוחתות בנתיב שלפני הרץ
// ומתגלגלות במורד, לאט יותר ממנו. כורסה, פטיפון וקומקום: קופצים. שטיח שנתפס על חבל כביסה מעל השביל: גולשים. שעון סבא: עוברים נתיב.
// בסוף, המוכר רץ אחרי הסחורה וצועק (קישוט, לא פוגע). הכל בנוי בקוד (צורות Low-poly מקוריות).
import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { box, cyl, ball, cone, rod, merge, mesh, paint } from '../../art/kit.js';
import { buildPerson, walk } from '../../art/people.js';

const P = () => CONFIG.levels.jaffa;
const WOOD = '#6B4226';
const WOOD_L = '#8A5A33';
const VELVETS = ['#A3283A', '#2E6B5E', '#C98A2E', '#5B3A8C'];

// ---------- ספה עתיקה ----------
function sofaParts(cx, w, velvet) {
  const parts = [];
  const hw = w / 2;
  parts.push(box(w, 0.32, 0.8, WOOD, cx, 0.12, 0)); // בסיס
  for (const x of [-hw + 0.12, hw - 0.12]) for (const z of [-0.3, 0.3]) parts.push(cyl(0.05, 0.035, 0.14, WOOD, 5, cx + x, 0, z));
  parts.push(box(w - 0.3, 0.14, 0.7, velvet, cx, 0.42, 0.04)); // מושב
  parts.push(box(w - 0.2, 0.5, 0.16, velvet, cx, 0.42, -0.32)); // משענת
  parts.push(box(w * 0.5, 0.1, 0.18, WOOD_L, cx, 0.92, -0.32)); // עיטור עץ מעל המשענת
  parts.push(ball(0.07, WOOD_L, cx, 1.02, -0.32));
  for (const s of [-1, 1]) {
    // ידיות מעוגלות
    parts.push(box(0.16, 0.26, 0.74, velvet, cx + s * (hw - 0.08), 0.42, 0.02));
    const roll = new THREE.CylinderGeometry(0.11, 0.11, 0.74, 8);
    roll.rotateX(Math.PI / 2);
    roll.translate(cx + s * (hw - 0.08), 0.7, 0.02);
    parts.push(paint(roll, WOOD_L));
  }
  // כריות
  parts.push(box(0.4, 0.3, 0.12, '#F2C14E', cx - w * 0.2, 0.55, -0.2), box(0.4, 0.3, 0.12, '#E8E0D0', cx + w * 0.2, 0.55, -0.2));
  return parts;
}
export const sofa = {
  id: 'sofa',
  kind: 'low',
  hitbox: { yMin: 0, yMax: 0.6, depth: 0.8 },
  build(width) {
    const laneW = CONFIG.lanes.width;
    const n = Math.max(1, Math.round(width / laneW));
    const parts = [];
    for (let i = 0; i < n; i++) parts.push(...sofaParts(-width / 2 + laneW * (i + 0.5), laneW * 0.88, VELVETS[(i + n) % VELVETS.length]));
    return merge(parts);
  },
};

// ---------- קשת אבן נמוכה ----------
export const stoneArch = {
  id: 'stoneArch',
  kind: 'high',
  alwaysFullWidth: true,
  hitbox: { yMin: 1.05, yMax: 2.6, depth: 1.2 },
  build(width) {
    const parts = [];
    const half = width / 2;
    const stone = ['#E1C595', '#D9BC88', '#E8D2A8'];
    // שני עמודי אבן בצדדים, מחוץ לנתיבים
    for (const s of [-1, 1]) {
      for (let y = 0; y < 2.3; y += 0.6) parts.push(box(1.0, 0.6, 1.2, stone[Math.round(y / 0.6) % 3], s * (half + 0.55), y, 0));
    }
    // הקיר מעל הקשת
    parts.push(box(width + 2.1, 0.55, 1.2, '#E1C595', 0, 2.0, 0));
    for (let x = -half - 1; x < half + 1; x += 0.9) parts.push(box(0.04, 0.55, 1.22, '#C9A86E', x, 2.0, 0));
    // אבני הקשת: קשת נמוכה ושטוחה, מ-1.35 בצדדים עד 1.6 באמצע
    const n = 11;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const x = -half - 0.05 + f * (width + 0.1);
      const y = 1.35 + Math.sin(f * Math.PI) * 0.25;
      parts.push(box((width + 0.1) / n - 0.04, 2.0 - y + 0.1, 1.26, i === (n - 1) / 2 ? '#C9A86E' : '#D9BC88', x, y, 0));
    }
    // עציץ ופנס על הקשת
    parts.push(cyl(0.22, 0.18, 0.3, '#C0643A', 6, -half - 0.55, 2.55, 0.1), ball(0.3, '#4C8A43', -half - 0.55, 2.95, 0.1));
    parts.push(box(0.24, 0.36, 0.24, '#2B2F36', half + 0.55, 1.7, 0.65), box(0.16, 0.26, 0.16, '#FFE3A0', half + 0.55, 1.75, 0.65));
    return merge(parts);
  },
};

// ---------- דוכן פשפשים ----------
const CLOTHS = ['#B5533C', '#2E6B5E', '#C98A2E', '#3A5A9E'];
function stallParts(cx, w, k) {
  const parts = [];
  const hw = w / 2;
  // שולחן עם מפה, ועליו עתיקות
  parts.push(box(w, 0.9, 1.0, CLOTHS[k % CLOTHS.length], cx, 0, 0));
  parts.push(box(w + 0.05, 0.06, 1.05, '#F2E6D0', cx, 0.9, 0));
  parts.push(cyl(0.12, 0.18, 0.5, '#2E7DA8', 8, cx - hw * 0.6, 0.96, 0.1)); // כד
  parts.push(box(0.4, 0.3, 0.3, WOOD_L, cx - hw * 0.1, 0.96, -0.1)); // תיבה
  parts.push(cyl(0.04, 0.04, 0.5, '#C9A04E', 5, cx + hw * 0.4, 0.96, 0)); // מנורה
  parts.push(cone(0.22, 0.25, '#F2C14E', 8, cx + hw * 0.4, 1.4, 0));
  parts.push(cyl(0.16, 0.16, 0.05, '#1B1B1B', 12, cx + hw * 0.1, 0.96, 0.3)); // תקליט
  // ערימת שטיחים ומראה עתיקה לפני השולחן
  parts.push(box(w * 0.5, 0.35, 0.5, '#8C2F39', cx + hw * 0.3, 0, 0.75));
  parts.push(box(w * 0.5, 0.1, 0.5, '#E3B04B', cx + hw * 0.3, 0.35, 0.75));
  parts.push(box(0.6, 1.6, 0.08, '#C9A04E', cx - hw * 0.55, 0, 0.62), box(0.48, 1.45, 0.06, '#B8D4DC', cx - hw * 0.55, 0.08, 0.66));
  // גגון בד על עמודים
  for (const x of [-hw + 0.05, hw - 0.05]) parts.push(cyl(0.04, 0.04, 2.3, WOOD, 5, cx + x, 0, -0.45));
  const roof = new THREE.BoxGeometry(w + 0.3, 0.06, 1.5);
  roof.rotateX(-0.25);
  roof.translate(cx, 2.25, 0.1);
  parts.push(paint(roof, CLOTHS[(k + 1) % CLOTHS.length]));
  return parts;
}
export const fleaStall = {
  id: 'fleaStall',
  kind: 'block',
  hitbox: { yMin: 0, yMax: 2.6, depth: 1.4 },
  build(width) {
    const laneW = CONFIG.lanes.width;
    const n = Math.max(1, Math.round(width / laneW));
    if (n >= 2) return merge(stallParts(0, width * 0.92, 2)); // דוכן גדול על שני נתיבים
    return merge(stallParts(0, laneW * 0.88, 0));
  },
};

// ---------- מפולת העתיקות ----------
// החפץ עף מאחור מעל הראש, נוחת בנתיב שלפני הרץ ומתגלגל במורד לאט יותר ממנו.
// t = שניות עד שהרץ מגיע לנקודת המפגש. speed = מהירות הרץ. החפץ נמצא בנקודת המפגש בדיוק ב-t = 0.
const shadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.25, depthWrite: false });
const shadowGeo = new THREE.CircleGeometry(0.6, 12).rotateX(-Math.PI / 2);

function flying(build, { restY = 0, spin = 'tumble', shadowScale = 1, tilt = 0, still = false, fixed = null } = {}) {
  return (width) => {
    const root = new THREE.Group();
    const item = new THREE.Group();
    item.add(mesh(build(width)));
    root.add(item);
    if (fixed) root.add(mesh(fixed(width)));
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.y = 0.02;
    shadow.scale.setScalar(shadowScale);
    root.add(shadow);
    root.userData = { item, shadow, restY, spin, tilt, still };
    return root;
  };
}

// הזמן נמדד לפי המרחק ובמהירות השלב הקבועה, ולא במהירות הרגעית: כך שינוי מהירות (סוף הסקייטבורד, מעידה)
// לא "מחזיר" את החפץ אחורה באוויר ולא משאיר אותו תקוע במקום על המסך. עם הסקייטבורד הכל פשוט קורה מהר יותר
function animateFlying(root, { dist, time, seed, pace, baseSpeed }) {
  const u = root.userData;
  const speed = baseSpeed;
  const t = dist / Math.max(1, speed);
  const C = P().challenge;
  const v = u.still ? 0 : C.rollSpeedSlow + (C.rollSpeedFast - C.rollSpeedSlow) * (pace || 0);
  const tLand = C.landSecondsSlow + (C.landSecondsFast - C.landSecondsSlow) * (pace || 0);
  const tFrom = CONFIG.view.obstacleSeconds; // החפץ מופיע (באוויר) כשנשארות כך-וכך שניות
  // לפני שהחפץ נזרק (הוא כבר בטווח הראייה, למשל עם הסקייטבורד שמכפיל אותו): עוד לא רואים אותו
  const thrown = t <= tFrom;
  u.item.visible = thrown;
  u.shadow.visible = thrown;
  if (!thrown) return;
  let z;
  let y;
  if (t > tLand) {
    // באוויר: מ-2.5 מטרים מאחורי הרץ, בגובה, עד נקודת הנחיתה לפניו
    const k = Math.min(1, Math.max(0, (tFrom - t) / (tFrom - tLand)));
    const rStart = -2.5;
    const rLand = (speed - v) * tLand;
    const r = rStart + (rLand - rStart) * k;
    z = speed * t - r;
    y = u.restY + (1 - k) * 4.2 + Math.sin(k * Math.PI) * 1.6;
    u.item.rotation.x = u.tilt - (1 - k) * 4;
  } else {
    // על הקרקע: מתגלגל במורד, לאט יותר מהרץ
    z = v * t;
    const hop = u.spin === 'tumble' ? Math.abs(Math.sin(time * 7 + seed)) * 0.12 : 0;
    y = u.restY + hop;
    if (u.spin === 'tumble') u.item.rotation.x = Math.sin(time * 7 + seed) * 0.25;
    else if (u.spin === 'rope') u.item.rotation.x = Math.sin(time * 3 + seed) * 0.1; // מתנדנד על החבל
    else u.item.rotation.x = Math.sin(time * 5 + seed) * 0.08; // שעון: מתנדנד ומחליק
  }
  u.item.position.set(0, y, z);
  u.shadow.position.z = z;
  const s = Math.max(0.35, 1 - y / 7);
  u.shadow.scale.set(s, 1, s);
}

function armchairGeo() {
  const parts = [];
  parts.push(box(0.95, 0.35, 0.85, WOOD, 0, 0.1, 0));
  parts.push(box(0.8, 0.14, 0.75, '#A3283A', 0, 0.42, 0.04));
  parts.push(box(0.9, 0.7, 0.18, '#A3283A', 0, 0.42, -0.34));
  parts.push(ball(0.09, WOOD_L, 0, 1.15, -0.34));
  for (const s of [-1, 1]) parts.push(box(0.16, 0.32, 0.8, '#A3283A', s * 0.42, 0.45, 0.02));
  for (const x of [-0.38, 0.38]) for (const z of [-0.32, 0.32]) parts.push(cyl(0.05, 0.035, 0.12, WOOD, 5, x, 0, z));
  return merge(parts);
}
function carpetGeo(width) {
  // שטיח פרסי שנתפס על חבל: תלוי מהחבל (גובה 0 כאן) ומטה, קפול קצר מאחור, ושוליים בתחתית
  const w = width + 0.2;
  const parts = [];
  parts.push(box(w, 1.45, 0.06, '#8C2F39', 0, -1.45, 0.06));
  parts.push(box(w - 0.3, 1.15, 0.07, '#2E4A7A', 0, -1.3, 0.065));
  parts.push(box(w - 0.6, 0.85, 0.08, '#8C2F39', 0, -1.15, 0.07));
  for (let x = -w / 2 + 0.6; x < w / 2 - 0.4; x += 0.7) parts.push(box(0.24, 0.24, 0.09, '#E3B04B', x, -0.85, 0.075));
  parts.push(box(w, 0.5, 0.06, '#8C2F39', 0, -0.5, -0.06)); // הקפול מאחורי החבל
  parts.push(box(w, 0.08, 0.18, '#8C2F39', 0, -0.04, 0)); // הקיפול מעל החבל
  for (let x = -w / 2 + 0.05; x < w / 2; x += 0.2) parts.push(box(0.05, 0.14, 0.02, '#F2E6D0', x, -1.58, 0.06));
  return merge(parts);
}
// חבל כביסה מתוח מעל השביל בין שני עמודים, והשטיח נתפס עליו
function ropeGeo(width) {
  const half = width / 2 + 0.7;
  const parts = [];
  for (const sx of [-1, 1]) {
    parts.push(cyl(0.07, 0.07, 3.0, '#6B4A2B', 6, sx * half, 0, 0));
    parts.push(box(0.3, 0.08, 0.08, '#6B4A2B', sx * (half - 0.1), 2.85, 0));
  }
  parts.push(rod([-half, 2.75, 0], [half, 2.75, 0], 0.025, '#F2E6D0'));
  // כביסה קטנה בקצוות, כדי שיהיה ברור שזה חבל כביסה
  parts.push(box(0.35, 0.45, 0.03, '#12A4B4', -half + 0.5, 2.3, 0), box(0.3, 0.35, 0.03, '#FFC93C', half - 0.5, 2.4, 0));
  return merge(parts);
}
function clockGeo() {
  const parts = [];
  parts.push(box(0.7, 0.25, 0.5, WOOD, 0, 0, 0));
  parts.push(box(0.55, 1.4, 0.42, WOOD_L, 0, 0.25, 0));
  parts.push(box(0.3, 0.8, 0.05, '#C9A04E', 0, 0.45, 0.22)); // מטוטלת מאחורי זכוכית
  parts.push(box(0.7, 0.6, 0.5, WOOD, 0, 1.65, 0));
  const face = new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14);
  face.rotateX(Math.PI / 2);
  face.translate(0, 1.95, 0.26);
  parts.push(paint(face, '#F2E6D0'));
  parts.push(box(0.03, 0.16, 0.02, '#1B2333', 0, 2.0, 0.29), box(0.12, 0.03, 0.02, '#1B2333', 0.05, 1.95, 0.29));
  parts.push(cone(0.38, 0.3, WOOD, 4, 0, 2.25, 0));
  return merge(parts);
}
function gramophoneGeo() {
  const parts = [box(0.55, 0.3, 0.55, WOOD_L, 0, 0, 0)];
  parts.push(cyl(0.22, 0.22, 0.03, '#1B1B1B', 14, 0, 0.3, 0));
  parts.push(rod([0.15, 0.32, -0.15], [0.05, 0.55, -0.1], 0.025, '#C9A04E'));
  const horn = new THREE.ConeGeometry(0.32, 0.6, 12, 1, true);
  horn.rotateZ(Math.PI / 2 + 0.5);
  horn.translate(-0.18, 0.75, -0.08);
  parts.push(paint(horn, '#E3B04B'));
  return merge(parts);
}
function kettleGeo() {
  const parts = [];
  const body = ball(0.3, '#C9A04E', 0, 0.28, 0, 1);
  body.scale(1, 0.85, 1);
  parts.push(body);
  parts.push(cone(0.12, 0.16, '#C9A04E', 8, 0, 0.5, 0), ball(0.05, '#8A5A33', 0, 0.68, 0));
  parts.push(rod([0.22, 0.2, 0], [0.45, 0.42, 0], 0.045, '#C9A04E'));
  parts.push(rod([-0.2, 0.45, 0], [-0.32, 0.25, 0], 0.03, '#8A5A33'));
  parts.push(box(0.5, 0.06, 0.5, '#B58A3A', 0, 0, 0));
  return merge(parts);
}

const flyDef = (id, kind, warnSound, build, opts, hitbox) => ({
  id, kind, warnSound, noPop: true, hitbox,
  buildObject: flying(build, opts),
  animate: animateFlying,
});
export const flyArmchair = flyDef('flyArmchair', 'low', 'creak', armchairGeo, { spin: 'tumble' }, { yMin: 0, yMax: 0.6, depth: 0.9 });
export const flyCarpet = flyDef('flyCarpet', 'high', 'rustle', carpetGeo, { restY: 2.75, spin: 'rope', shadowScale: 1.8, still: true, fixed: ropeGeo }, { yMin: 1.05, yMax: 2.6, depth: 1.2 });
export const flyClock = flyDef('flyClock', 'block', 'dingdong', clockGeo, { spin: 'stand' }, { yMin: 0, yMax: 2.6, depth: 0.9 });
export const flyGramophone = flyDef('flyGramophone', 'low', 'scratch', gramophoneGeo, { spin: 'tumble' }, { yMin: 0, yMax: 0.55, depth: 0.8 });
export const flyKettle = flyDef('flyKettle', 'low', 'clang', kettleGeo, { spin: 'tumble', shadowScale: 0.7 }, { yMin: 0, yMax: 0.5, depth: 0.7 });

// מסלול המפולת: חפצים לסירוגין, לא אותו סוג יותר מפעמיים ברצף, ולא שני חוסמים ברצף באותו נתיב.
// הקצב עולה לאורך האתגר
export function planCollapse({ C, rnd, speed, start, end, allLanes, obstacles }) {
  let g = start;
  let lastDef = null;
  let run = 0;
  let lastLane = -1;
  const pool = [
    [flyArmchair, 0.26], [flyCarpet, 0.24], [flyClock, 0.26], [flyGramophone, 0.12], [flyKettle, 0.12],
  ];
  while (g < end - C.spacingEnd * speed) {
    const p = Math.min(1, (g - start) / (end - start));
    let def;
    do {
      let r = rnd.next();
      def = pool[pool.length - 1][0];
      for (const [d, w] of pool) { if (r < w) { def = d; break; } r -= w; }
    } while (def === lastDef && run >= 2);
    run = def === lastDef ? run + 1 : 1;
    lastDef = def;
    const pace = p;
    if (def === flyCarpet) {
      obstacles.push({ d: g, kind: 'high', def, lanes: [...allLanes], challenge: true, pace });
      lastLane = -1;
    } else {
      const lane = rnd.pick(allLanes.filter((l) => l !== lastLane));
      obstacles.push({ d: g, kind: def.kind, def, lanes: [lane], challenge: true, pace });
      lastLane = lane;
    }
    const spacingSec = C.spacingStart + (C.spacingEnd - C.spacingStart) * p;
    g += spacingSec * speed;
  }
}

// המוכר רץ אחרי הסחורה: מאחורי הרץ בשניות האחרונות, מנופף וצועק (קישוט, לא פוגע)
export function buildSeller() {
  const p = buildPerson({
    skin: '#C68A5E', shirt: '#F2E6D0', pants: '#5E4A3A', hair: '#8A8A8A', mustache: true, belly: true, hat: 'cap', capColor: '#B5533C',
  });
  // הסחורה שהוא רודף אחריה: עפה באוויר הרחק לפני הרץ, גבוה מעל הראש. קישוט בלבד, לא יכולה לפגוע
  const goods = [kettleGeo, gramophoneGeo, armchairGeo, kettleGeo, gramophoneGeo].map((g, i) => {
    const m = mesh(g());
    m.scale.setScalar(1.1);
    m.userData.base = [(i - 2) * 1.5, 3.2 + (i % 3) * 0.7, 8 + i * 2.2];
    p.add(m);
    return m;
  });
  p.userData.goods = goods;
  return p;
}
export function animateSeller(p, time, age = 99) {
  const E = CONFIG.chaser;
  for (const [i, m] of (p.userData.goods || []).entries()) {
    const [x, y, z] = m.userData.base;
    // נכנסים מקדמת המסך: כל חפץ עף מאחורי המצלמה, מעל הרץ, קדימה אל מקומו באוויר, בזה אחר זה ולא מופיע פתאום
    const e = Math.min(1, Math.max(0, (age - i * E.goodsStagger) / E.goodsEnterSeconds));
    const k = 1 - (1 - e) * (1 - e); // מאט כשהוא מגיע
    const back = (1 - k) * (z + E.goodsFromBehindMeters); // כמה הוא עוד מאחורי מקומו
    m.visible = e > 0;
    // לרוחב: קבועה ביחס לנתיבים, לא זזה עם המוכר כשהוא עובר נתיב (הוא מסובב ב-180°, ולכן ה-x המקומי הפוך)
    const worldX = x + Math.sin(time * 1.3 + i) * 0.5;
    m.position.set((p.userData.worldX || 0) - worldX, y + Math.sin(time * 3 + i * 2) * 0.5, z - back + Math.sin(time * 0.9 + i) * 1.2 * k);
    m.rotation.set(time * (1.5 + i * 0.3), time * 0.8 + i, 0);
  }
  walk(p, time * 10, 0.75, true);
  p.userData.person.arms[1].rotation.x = -2.7 + Math.sin(time * 9) * 0.4;
  p.userData.person.arms[0].rotation.x = -2.3 + Math.cos(time * 9) * 0.4;
}

export const jaffaObstacles = { low: sofa, high: stoneArch, block: fleaStall };
