// תפאורת יפו (שלב 4), בשלושה חלקים: כיכר מגדל השעון בהתחלה, סמטאות האבן של יפו העתיקה באמצע,
// והירידה לנמל יפו לקראת הסוף. הים מימין. אחר הצהריים, באור זהוב.
// הכל בצורות Low-poly שנבנות בקוד, בלי שמות ובלי לוגואים.
import * as THREE from 'three';
import { box, cyl, ball, cone, gable, merge, paint } from './kit.js';
import { buildPalm, buildBoat, makeSea, makeSky } from './harbor.js';

export const JAFFA_COLORS = {
  sky: ['#E9A15E', '#F6C98E', '#FCE2BD'], // למעלה ← אופק: שקיעה מתקרבת
  fog: '#F2D6AE',
  sea: '#2BA6B0',
  seaDeep: '#16808F',
  stoneA: '#E6CE9F',
  stoneB: '#DCC08C',
  stoneDark: '#C9A86E',
  // אור זהוב נמוך מהמערב (מהים, מימין)
  light: { hemi: ['#FFF1DC', '#B98F5A', 1.45], sun: ['#FFD39A', 1.85], sunOffset: [10, 7, -2] },
};

const STONES = ['#E8D2A8', '#E1C595', '#EBD9B6', '#D9BC88', '#E4C99A'];
const DOORS = ['#2E7DA8', '#3A8F7A', '#B5533C', '#2E5E9E'];

// ריצוף אבן: אבנים מלבניות בשתי שורות מתחלפות, וקווים עדינים בין הנתיבים
function stonePath(parts, length, half) {
  for (let z = 0; z < length; z += 1.2) {
    const row = Math.floor(z / 1.2) % 2;
    for (let x = -half + (row ? 0.6 : 0); x < half; x += 1.2) {
      const w = Math.min(1.16, half - x);
      parts.push(box(w, 0.1, 1.16, (Math.floor(x * 3 + z) % 3) ? JAFFA_COLORS.stoneA : JAFFA_COLORS.stoneB, x + w / 2, -0.1, -z - 0.6));
    }
  }
  for (const x of [-1.15, 1.15]) parts.push(box(0.05, 0.012, length, '#C9AE7C', x, 0, -length / 2));
}

// בית אבן של יפו העתיקה: קירות אבן, חלון קשתי, דלת צבעונית, ועציצים
function stoneHouse(parts, side, z0, w, h, depth, i) {
  const xFront = side * 5.2;
  const xc = xFront + side * depth / 2;
  const zc = z0 - w / 2;
  const stone = STONES[i % STONES.length];
  parts.push(box(depth, h, w, stone, xc, 0, zc));
  // שורות אבנים כהות יותר, לתחושת בנייה
  for (let y = 0.8; y < h; y += 1.6) parts.push(box(0.06, 0.06, w, JAFFA_COLORS.stoneDark, xFront - side * 0.02, y, zc));
  // דלת קשתית צבעונית
  const door = DOORS[i % DOORS.length];
  parts.push(box(0.08, 2.0, 1.1, door, xFront - side * 0.03, 0, zc + w * 0.2));
  const arch = new THREE.CylinderGeometry(0.55, 0.55, 0.08, 10, 1, false, 0, Math.PI);
  arch.rotateZ(Math.PI / 2);
  arch.rotateX(Math.PI / 2);
  arch.rotateY(Math.PI / 2);
  arch.translate(xFront - side * 0.03, 2.0, zc + w * 0.2);
  parts.push(paint(arch, door));
  // חלון קשתי עם תריס בקומה העליונה
  if (h > 4.5) {
    parts.push(box(0.08, 1.1, 0.9, '#5A7C8C', xFront - side * 0.03, h - 2.6, zc - w * 0.2));
    parts.push(box(0.12, 0.12, 1.1, JAFFA_COLORS.stoneDark, xFront - side * 0.05, h - 1.5, zc - w * 0.2));
  }
  // עציצים וצמח מטפס
  parts.push(cyl(0.25, 0.2, 0.45, '#C0643A', 6, xFront - side * 0.35, 0, zc - w * 0.35));
  parts.push(ball(0.35, '#4C8A43', xFront - side * 0.35, 0.7, zc - w * 0.35));
  if (i % 3 === 0) parts.push(box(0.15, h * 0.6, 1.2, '#D14E8A', xFront - side * 0.08, h * 0.35, zc - w * 0.1)); // בוגנוויליה
  // כיפה קטנה על חלק מהגגות
  if (i % 4 === 1) parts.push(ball(1.3, stone, xc, h, zc));
}

// פנס רחוב ישן, תלוי על הקיר
function lantern(parts, side, z) {
  const x = side * 5.0;
  parts.push(box(0.6, 0.06, 0.06, '#2B2F36', x - side * 0.3, 3.4, z));
  parts.push(box(0.26, 0.4, 0.26, '#2B2F36', x - side * 0.6, 2.95, z));
  parts.push(box(0.18, 0.3, 0.18, '#FFE3A0', x - side * 0.6, 3.0, z));
}

// ---------- חלק 1: כיכר מגדל השעון ----------
export function buildClockSquareChunk(length, variant, rnd) {
  const parts = [];
  stonePath(parts, length, 4.6);
  // רחבה פתוחה משני הצדדים
  parts.push(box(20, 0.1, length, '#E9D6AE', -14.6, -0.1, -length / 2));
  parts.push(box(10, 0.1, length, '#E9D6AE', 9.6, -0.1, -length / 2));
  // מבנים עם קשתות משני הצדדים. מימין צמודים זה לזה, כך שהים לא נראה עד הירידה לנמל
  for (const side of [-1, 1]) {
    const step = side < 0 ? 16 : 12.5;
    const x0 = side < 0 ? -17 : 15;
    for (let z = (side < 0 ? 2 + variant * 4 : variant * 6); z < length + (side < 0 ? -6 : 6); z += step) {
      const zc = -z - 6;
      const h = side < 0 ? 7 : 6 + ((z / step + variant) % 2) * 2;
      parts.push(box(10, h, 12, STONES[(Math.round(z) + variant + (side > 0 ? 2 : 0)) % STONES.length], x0, 0, zc));
      const xf = x0 - side * 5.05;
      for (let k = -1; k <= 1; k++) {
        parts.push(box(0.1, 2.6, 2.2, '#7A6A55', xf, 0, zc + k * 3.6));
        const a = new THREE.CylinderGeometry(1.1, 1.1, 0.1, 10, 1, false, 0, Math.PI);
        a.rotateZ(Math.PI / 2);
        a.rotateX(Math.PI / 2);
        a.rotateY(Math.PI / 2);
        a.translate(xf, 2.6, zc + k * 3.6);
        parts.push(paint(a, '#7A6A55'));
      }
      parts.push(box(10.4, 0.5, 12.4, '#C9A86E', x0, h, zc));
    }
  }
  // דקלים בכיכר
  parts.push(...buildPalm(-6.5, -length * (variant ? 0.7 : 0.3)));
  if (variant === 0) parts.push(...buildPalm(6.5, -length * 0.8));
  return merge(parts);
}

// מקטע הפתיחה: מגדל השעון בכיכר, משמאל
export function buildClockTowerChunk(length, rnd) {
  const geo = buildClockSquareChunk(length, 0, rnd);
  const parts = [geo];
  const tx = -8.5;
  const tz = -length * 0.55;
  const stone = '#E1C595';
  parts.push(box(4.2, 1.2, 4.2, '#C9A86E', tx, 0, tz));
  parts.push(box(3.4, 15, 3.4, stone, tx, 1.2, tz));
  for (const y of [4, 8, 12]) parts.push(box(3.7, 0.35, 3.7, '#C9A86E', tx, y, tz));
  // חלונות קשתיים
  for (const y of [5.5, 9.5]) {
    parts.push(box(0.1, 1.4, 0.9, '#6B5A45', tx + 1.72, y, tz));
    parts.push(box(0.9, 1.4, 0.1, '#6B5A45', tx, y, tz + 1.72));
  }
  // השעון: פרצופים לבנים משני כיווני המבט, עם מחוגים
  for (const [dx, dz, ry] of [[1.75, 0, Math.PI / 2], [0, 1.75, 0]]) {
    const face = new THREE.CylinderGeometry(1.1, 1.1, 0.12, 16);
    face.rotateX(Math.PI / 2);
    face.rotateY(ry);
    face.translate(tx + dx, 14.2, tz + dz);
    parts.push(paint(face, '#FFFFFF'));
    parts.push(box(dz ? 0.1 : 0.08, 0.75, dz ? 0.08 : 0.1, '#1B2333', tx + dx * 1.05, 14.2, tz + dz * 1.05));
    parts.push(box(dz ? 0.55 : 0.08, 0.08, dz ? 0.08 : 0.55, '#1B2333', tx + dx * 1.05, 14.15, tz + dz * 1.05));
  }
  parts.push(box(3.8, 0.4, 3.8, '#C9A86E', tx, 16.2, tz));
  parts.push(box(2.2, 2.2, 2.2, stone, tx, 16.6, tz));
  parts.push(cone(1.6, 2.2, '#C9A86E', 4, tx, 18.8, tz));
  parts.push(cyl(0.06, 0.06, 1.4, '#2B2F36', 4, tx, 21, tz));
  return merge(parts);
}

// ---------- חלק 2: סמטאות האבן ----------
export function buildAlleyChunk(length, variant, rnd) {
  const parts = [];
  stonePath(parts, length, 5.2);
  // משמאל: בתי אבן צמודים. מימין: לסירוגין בתים, ופתחים עם מעקה אבן ונוף לים
  for (const side of [-1, 1]) {
    let z = 0.5 + ((variant * 3 + (side > 0 ? 2 : 0)) % 4);
    let i = variant * 3 + (side > 0 ? 7 : 0);
    while (z < length - 1) {
      const w = 6 + ((i * 5) % 4);
      const opening = false; // הים נראה רק בירידה לנמל
      if (opening) {
        // מעקה אבן ונוף לים
        parts.push(box(0.6, 1.0, w, JAFFA_COLORS.stoneDark, side * 5.5, -0.1, -z - w / 2));
        parts.push(box(6, 0.1, w, JAFFA_COLORS.stoneB, side * 8.5, -0.15, -z - w / 2));
      } else {
        const h = 4.5 + ((i * 7) % 4) * 1.4;
        stoneHouse(parts, side, -z, w, h, 6, i);
      }
      z += w + 0.2;
      i++;
    }
  }
  for (let z = 6 + variant * 3; z < length; z += 14) lantern(parts, z % 28 < 14 ? -1 : 1, -z);
  // מדרגות קטנות שעולות לסמטה צדדית
  if (variant % 2 === 0) {
    for (let k = 0; k < 5; k++) parts.push(box(2.0, 0.25 * (k + 1), 0.6, JAFFA_COLORS.stoneB, -6.2 - k * 0.6, 0, -length * 0.5));
  }
  if (rnd() < 0.12) parts.push(...buildPalm(9.5, -length * 0.4));
  return merge(parts);
}

// ---------- חלק 3: הירידה לנמל ----------
export function buildPortChunk(length, variant, rnd) {
  const parts = [];
  stonePath(parts, length, 4.8);
  // משמאל: בתים מדורגים שיורדים במדרגות. מימין: רציף, סירות דייגים ומחסנים
  for (let z = 0; z < length; z += 9) {
    for (let t = 0; t < 3; t++) {
      const x = -7 - t * 5;
      const h = 4 + t * 3 + ((z + variant * 7) % 3);
      parts.push(box(5, h, 8, STONES[(t + Math.floor(z / 9) + variant) % STONES.length], x, -1.5 + t * 1.2, -z - 4.5));
      parts.push(box(0.1, 1.2, 1.2, '#5A7C8C', x + 2.55, -1.5 + t * 1.2 + h - 2.2, -z - 4.5));
    }
  }
  // רציף ומעקה
  parts.push(box(8, 0.1, length, '#CDBB98', 9, -0.15, -length / 2));
  for (let z = 1; z < length; z += 3) parts.push(cyl(0.12, 0.14, 0.6, '#3A3F47', 6, 12.8, -0.1, -z));
  // רשתות דייגים וארגזים
  for (let z = 5 + variant * 4; z < length; z += 15) {
    parts.push(box(1.4, 0.4, 2.0, '#2E7DA8', 9, -0.1, -z));
    parts.push(box(1.0, 0.5, 1.0, '#B5533C', 10.6, -0.1, -z - 2.5));
    const net = ball(0.8, '#7E8C5A', 7.8, 0.1, -z - 4, 0);
    net.scale(1.2, 0.45, 1);
    parts.push(net);
  }
  // מחסן נמל עם גג משולש
  if (variant % 2 === 1) {
    parts.push(box(10, 5, 14, '#D9C8A8', 18, -0.1, -length * 0.5));
    parts.push(gable(10.6, 2.5, 14.4, '#B5533C', 18, 4.9, -length * 0.5));
  }
  // סירות דייגים צבעוניות במים
  parts.push(...buildBoat(16 + rnd() * 6, -length * 0.3, rnd));
  if (variant !== 2) parts.push(...buildBoat(20 + rnd() * 8, -length * 0.75, rnd));
  return merge(parts);
}

export function buildJaffaSea() {
  return makeSea(JAFFA_COLORS.sea, JAFFA_COLORS.seaDeep, 13);
}

export function buildJaffaSky() {
  // שמש נמוכה מעל הים, מימין
  return makeSky(JAFFA_COLORS.sky, [260, 60, -260], '#FFD58A');
}

// באופק: הגבעות בדרום, המגדלור ושובר הגלים של נמל יפו
export function buildPortSkyline() {
  const parts = [];
  const hill = new THREE.SphereGeometry(50, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  hill.scale(1.8, 0.28, 0.6);
  parts.push(paint(hill, '#C9A56E'));
  for (let i = 0; i < 18; i++) {
    const x = -70 + i * 8 + ((i * 5) % 4);
    parts.push(box(6, 6 + ((i * 7) % 8), 5, STONES[i % STONES.length], x, 6, 8));
  }
  parts.push(cyl(1.2, 1.5, 14, '#FFFFFF', 8, 40, -1, -10));
  parts.push(cyl(1.3, 1.3, 2.2, '#E63946', 8, 40, 13, -10));
  parts.push(box(46, 1.6, 2.5, '#BFB4A0', 22, -1, -10));
  const geo = merge(parts);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.85 });
  return new THREE.Mesh(geo, mat);
}

// תפוז יפו: הפריט לאיסוף. כמו הסמל במונה: כדור כתום, עוקץ ועלה ירוק
export function buildOrange() {
  const parts = [];
  parts.push(ball(0.3, '#FF8A1F', 0, 0, 0, 1));
  parts.push(ball(0.06, '#E0701A', 0, -0.27, 0.08));
  parts.push(cyl(0.025, 0.03, 0.12, '#6B4A2B', 5, 0, 0.27, 0));
  const leaf = ball(0.12, '#3FA34D', 0, 0, 0, 0);
  leaf.scale(1.6, 0.35, 0.8);
  leaf.rotateZ(0.5);
  leaf.translate(0.13, 0.36, 0);
  parts.push(leaf);
  return merge(parts);
}
