// תפאורת רוטשילד ולב העיר (שלב 3): שדרה עם שביל מרכזי בין שתי שורות של עצי פיקוס, ספסלים, קיוסקים
// ושביל אופניים. משני הצדדים כבישים ובנייני באוהאוס לבנים עם מרפסות מעוגלות. באופק גורדי השחקים
// ומגדל שלום, שמתקרבים לאורך השלב. בהתחלה: כיכר הבימה, עם התיאטרון והפסל "התרוממות". אור בוקר.
// הכל בצורות Low-poly שנבנות בקוד, בלי שמות ובלי לוגואים.
import * as THREE from 'three';
import { box, cyl, ball, ring, merge, paint } from './kit.js';
import { makeSky } from './harbor.js';

export const ROTHSCHILD_COLORS = {
  sky: ['#6FB8E6', '#C7E3F1', '#FBE5CB'], // למעלה ← אופק (בוקר: אופק חמים)
  fog: '#E9DDCB',
  path: '#E7D7B9',
  pathEdge: '#D3BF99',
  grass: '#9BC46B',
  road: '#646B73',
  sidewalk: '#D8D0C2',
  bikePath: '#C96F55',
  // תאורת בוקר: שמש נמוכה ונעימה מהמזרח (משמאל)
  light: { hemi: ['#FFF7EA', '#B9A27A', 1.5], sun: ['#FFE3BC', 1.7], sunOffset: [-9, 8, -3] },
};

const EDGE = 4.6; // שפת השביל המרכזי
const TREE_X = 6.0; // שורות הפיקוסים
const ROAD_IN = 9.2; // תחילת הכביש
const ROAD_OUT = 16.5; // סוף הכביש
const BUILD_X = 20; // חזית הבניינים

// עץ פיקוס: גזע עבה ונמוך, ונוף רחב וכהה שנפרש מעל השביל
function ficus(x, z, rnd, side) {
  const parts = [];
  parts.push(cyl(0.38, 0.55, 3.0, '#7B6A58', 7, x, -0.05, z));
  parts.push(cyl(0.22, 0.3, 2.8, '#7B6A58', 6, x - side * 0.4, 2.6, z + 0.3));
  const greens = ['#3F7A3A', '#4C8A43', '#356B33'];
  for (let i = 0; i < 5; i++) {
    const r = 1.5 + rnd() * 0.6;
    // הנוף נפרש מעט מעל השביל, אבל גבוה מהמצלמה, כדי לא להסתיר את הדרך
    const b = ball(r, greens[i % 3], x - side * (i * 0.3 - 0.4) + (rnd() - 0.5) * 1.0, 6.0 + rnd() * 1.0, z + (rnd() - 0.5) * 2.6, 0);
    parts.push(b);
  }
  return parts;
}

// ספסל ירוק של שדרה
function bench(x, z, side) {
  return [
    box(0.5, 0.08, 1.8, '#3E6B4A', x, 0.42, z),
    box(0.1, 0.45, 1.8, '#3E6B4A', x + side * 0.22, 0.5, z),
    box(0.06, 0.42, 0.06, '#2B2F36', x, 0, z - 0.75),
    box(0.06, 0.42, 0.06, '#2B2F36', x, 0, z + 0.75),
  ];
}

// קיוסק עגול עם סוכך מפוספס (קישוט, מחוץ לנתיבים)
function kiosk(x, z) {
  const parts = [];
  parts.push(cyl(1.4, 1.4, 2.4, '#F4EFE6', 8, x, 0, z));
  parts.push(cyl(1.45, 1.45, 0.7, '#9FD3DD', 8, x, 1.2, z));
  for (let i = 0; i < 8; i++) {
    const g = new THREE.ConeGeometry(2.3, 0.7, 8, 1, true, (i * Math.PI) / 4, Math.PI / 4);
    g.translate(x, 2.75, z);
    parts.push(paint(g, i % 2 ? '#FFFFFF' : '#12A4B4'));
  }
  parts.push(ball(0.15, '#FFC93C', x, 3.2, z));
  // שולחנות וכיסאות קטנים לידו
  for (const dz of [-2.2, 2.2]) {
    parts.push(cyl(0.45, 0.45, 0.05, '#FFFFFF', 8, x + 0.6, 0.72, z + dz));
    parts.push(cyl(0.05, 0.05, 0.72, '#2B2F36', 5, x + 0.6, 0, z + dz));
  }
  return parts;
}

// בניין באוהאוס: קופסה לבנה, מרפסות מעוגלות בפינה, פסי חלונות לרוחב, וגג שטוח
function bauhaus(side, z0, w, floors, color, rnd) {
  const parts = [];
  const d = 11;
  const fh = 3.1;
  const h = floors * fh + 1;
  const xFront = side * BUILD_X;
  const xc = xFront + side * (d / 2);
  const zc = z0 - w / 2;
  parts.push(box(d, h, w, color, xc, 0, zc));
  // קומת עמודים (פילוטיס): קו כהה בתחתית
  parts.push(box(0.2, 1.0, w - 1, '#8E8678', xFront + side * 0.05, 0.1, zc));
  for (let f = 1; f < floors + 1; f++) {
    const y = f * fh - 0.6;
    // פס חלונות ארוך
    parts.push(box(0.1, 1.1, w * 0.62, '#5F7E92', xFront - side * 0.02, y, zc + w * 0.12));
    // מרפסת מעוגלת בפינה הקרובה לשדרה
    const bal = new THREE.CylinderGeometry(1.5, 1.5, 0.9, 10, 1, false, side > 0 ? Math.PI : 0, Math.PI);
    bal.translate(xFront - side * 0.1, y - 0.15 + 0.45, z0 - 1.6);
    parts.push(paint(bal, '#FFFFFF'));
  }
  // חדר מדרגות עם פס חלונות אנכי
  parts.push(box(0.15, h - 2, 1.0, '#9DBBC8', xFront - side * 0.02, 1.5, zc - w * 0.35));
  parts.push(box(d + 0.3, 0.35, w + 0.3, '#EEE8DC', xc, h, zc)); // מעקה הגג
  if (rnd() < 0.5) parts.push(box(2.2, 1.6, 2.2, '#E2DBCC', xc, h, zc + 1)); // חדר על הגג
  return parts;
}

export function buildRothschildChunk(length, variant, rnd, square = false) {
  const parts = [];
  const C = ROTHSCHILD_COLORS;
  // השביל המרכזי: חצץ / מרצפות בהירות, עם שוליים בצבע כהה יותר
  parts.push(box(EDGE * 2, 0.1, length, C.path, 0, -0.1, -length / 2));
  for (const s of [-1, 1]) parts.push(box(0.25, 0.04, length, C.pathEdge, s * (EDGE - 0.12), 0, -length / 2));
  // קווים עדינים בין הנתיבים
  for (const x of [-1.15, 1.15]) parts.push(box(0.05, 0.012, length, '#D9C8A8', x, 0, -length / 2));
  // רצועות דשא ועצים בשני הצדדים
  for (const s of [-1, 1]) {
    parts.push(box(ROAD_IN - EDGE, 0.08, length, C.grass, s * (EDGE + ROAD_IN) / 2, -0.1, -length / 2));
  }
  // שביל אופניים אדמדם בצד ימין, עם קו לבן באמצע
  parts.push(box(1.8, 0.03, length, C.bikePath, 7.8, -0.02, -length / 2));
  for (let z = 1; z < length; z += 4) parts.push(box(0.08, 0.012, 1.8, '#FFFFFF', 7.8, 0.01, -z - 0.9));

  if (square) {
    parts.push(...habimaSquare(length));
  } else {
  // פיקוסים משני הצדדים
  for (let z = 4 + variant * 1.5; z < length; z += 9) {
    for (const s of [-1, 1]) parts.push(...ficus(s * TREE_X, -z - (s > 0 ? 3 : 0), rnd, s));
  }
  // ספסלים ופנסים
  for (let z = 8 + variant * 2; z < length; z += 18) {
    parts.push(...bench(-EDGE - 0.6, -z, -1));
    parts.push(cyl(0.06, 0.08, 4.2, '#2B2F36', 6, -EDGE - 0.5, 0, -z - 5));
    parts.push(ball(0.3, '#FFF3D0', -EDGE - 0.5, 4.4, -z - 5));
    parts.push(cyl(0.06, 0.08, 4.2, '#2B2F36', 6, EDGE + 0.5, 0, -z - 12));
    parts.push(ball(0.3, '#FFF3D0', EDGE + 0.5, 4.4, -z - 12));
  }
  // קיוסק בחלק מהמקטעים
  if (variant % 2 === 0) parts.push(...kiosk(variant === 0 ? -7.2 : 7.6, -length * 0.55));
  }

  // כבישים, מדרכות וקווי הפרדה
  for (const s of square ? [1] : [-1, 1]) {
    const rc = s * (ROAD_IN + ROAD_OUT) / 2;
    parts.push(box(ROAD_OUT - ROAD_IN, 0.1, length, C.road, rc, -0.14, -length / 2));
    for (let z = 2; z < length; z += 6) parts.push(box(0.14, 0.012, 2.4, '#F4EFE6', rc, -0.03, -z - 1.2));
    parts.push(box(BUILD_X - ROAD_OUT, 0.16, length, C.sidewalk, s * (ROAD_OUT + BUILD_X) / 2, -0.1, -length / 2));
    // מכונית חונה מדי פעם
    if ((variant + (s > 0 ? 1 : 0)) % 2 === 0) {
      const cz = -length * (0.3 + 0.1 * variant);
      const cx = s * (ROAD_OUT - 1.2);
      const cc = ['#E63946', '#12A4B4', '#FFFFFF', '#FFC93C'][(variant + (s > 0 ? 2 : 0)) % 4];
      parts.push(box(1.8, 0.75, 4.0, cc, cx, 0.25, cz));
      parts.push(box(1.6, 0.6, 2.2, '#2F3A48', cx, 1.0, cz + 0.2));
      for (const dz of [-1.3, 1.3]) for (const dx of [-0.85, 0.85]) parts.push(cyl(0.33, 0.33, 0.25, '#1B1B1B', 8, cx + dx, 0, cz + dz));
    }
  }

  // בנייני באוהאוס משני הצדדים
  const whites = ['#F7F4EE', '#F1ECE2', '#F4EFE6', '#EFE7DA', '#F8F1E4'];
  for (const s of square ? [1] : [-1, 1]) {
    let z = 1 + ((variant * 5 + (s > 0 ? 3 : 0)) % 6);
    let i = 0;
    while (z < length - 2) {
      const w = 12 + ((variant + i + (s > 0 ? 1 : 0)) % 3) * 3;
      const floors = 3 + ((variant * 3 + i * 2 + (s > 0 ? 1 : 0)) % 2);
      parts.push(...bauhaus(s, -z, Math.min(w, length - z), floors, whites[(variant + i * 2 + (s > 0 ? 1 : 0)) % whites.length], rnd));
      z += w + 2.5;
      i++;
    }
  }
  return merge(parts);
}

// אין ים ברוטשילד: משטח עירוני גדול מתחת לכל התפאורה (נע עם הדמות, כמו הים בשלבים האחרים)
export function buildRothschildGround() {
  const g = new THREE.PlaneGeometry(220, 260, 1, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, -0.3, 0);
  return paint(g, '#CFC5B4');
}

export function buildRothschildSky() {
  // שמש בוקר נמוכה, משמאל ומלפנים
  return makeSky(ROTHSCHILD_COLORS.sky, [-200, 90, -320], '#FFE6B0');
}

// גורדי השחקים ומגדל שלום באופק: מתקרבים לאורך השלב (לקראת הדרום)
export function buildCitySkyline() {
  const parts = [];
  const glass = ['#9DBCD0', '#B4CAD6', '#8FB0C4', '#C3D3DC', '#A8C1CF'];
  const towers = [
    [-60, 70, 14], [-44, 95, 12], [-28, 58, 16], [32, 88, 13], [48, 62, 15], [64, 110, 12], [-76, 52, 14], [80, 74, 14],
  ];
  towers.forEach(([x, h, w], i) => {
    parts.push(box(w, h, w, glass[i % glass.length], x, -2, 10 + (i % 3) * 6));
    for (let y = 6; y < h - 2; y += 6) parts.push(box(w + 0.3, 0.5, w + 0.3, '#E8EEF2', x, y - 2, 10 + (i % 3) * 6));
    if (i % 3 === 0) parts.push(cyl(0.3, 0.3, 10, '#C9D1D9', 4, x, h - 2, 10 + (i % 3) * 6)); // אנטנה
  });
  // מגדל שלום: מגדל צר וגבוה עם פסים אנכיים, באמצע
  parts.push(box(16, 118, 12, '#C9CDC8', 4, -2, 0));
  for (let x = -3; x <= 11; x += 2.4) parts.push(box(0.5, 116, 0.4, '#8E9AA3', x, -1, 6.2));
  parts.push(box(17, 2, 13, '#ADB4B0', 4, 116, 0));
  // בניינים נמוכים יותר מלפנים
  for (let i = 0; i < 12; i++) {
    const x = -90 + i * 16;
    parts.push(box(12, 16 + (i * 7) % 14, 10, ['#EFE7DA', '#E3DDD2', '#F4EFE6'][i % 3], x, -2, -14));
  }
  const geo = merge(parts);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.9 });
  return new THREE.Mesh(geo, mat);
}

// כיכר הבימה בתחילת השלב: רחבה פתוחה, התיאטרון משמאל, והפסל "התרוממות" (שלושה עיגולי פלדה זה מעל זה
// באלכסון) מימין, ליד גינה שקועה. מקטע מיוחד בנקודת ההתחלה ומאחוריה
function habimaSquare(length) {
  const parts = [];
  // רחבה מרוצפת משני צידי השביל
  parts.push(box(40, 0.1, length, '#ECE5D7', -EDGE - 20, -0.06, -length / 2));
  parts.push(box(ROAD_IN - EDGE, 0.1, length, '#ECE5D7', (EDGE + ROAD_IN) / 2, -0.06, -length / 2));
  for (let z = 3; z < length; z += 3) parts.push(box(30, 0.012, 0.08, '#D9D0BF', -EDGE - 15, 0, -z));
  // התיאטרון: מבנה לבן ורחב, חזית זכוכית, גג שטוח בולט ועמודים דקים
  const tx = -24;
  const tz = -length / 2;
  parts.push(box(16, 12, 36, '#F3F0EA', tx, 0, tz));
  parts.push(box(0.3, 7, 28, '#8FB3C6', tx + 8.05, 1, tz));
  parts.push(box(22, 1.0, 40, '#E4DFD5', tx + 2.5, 12, tz));
  for (let z = -18; z <= 18; z += 4) parts.push(cyl(0.25, 0.25, 9, '#FFFFFF', 6, tx + 12.5, 0, tz + z));
  parts.push(box(4, 0.7, 40, '#E4DFD5', tx + 12.5, 9, tz));
  parts.push(box(10, 3, 24, '#F3F0EA', tx - 4, 12.5, tz)); // מגדל הבמה מאחור
  // ספסלים ועציצים ברחבה
  for (const z of [8, 20, 32]) {
    parts.push(...bench(-EDGE - 1.2, -z, -1));
    parts.push(cyl(0.6, 0.5, 0.6, '#C9B28A', 8, -EDGE - 4, 0, -z - 3), ball(0.6, '#4C8A43', -EDGE - 4, 0.9, -z - 3));
  }
  // גינה שקועה מימין
  parts.push(box(6, 0.12, 20, '#8DBB5E', 12.5, -0.08, -length * 0.45));
  parts.push(box(6.4, 0.3, 0.3, '#D9D0BF', 12.5, 0, -length * 0.45 + 10));
  parts.push(box(6.4, 0.3, 0.3, '#D9D0BF', 12.5, 0, -length * 0.45 - 10));
  // הפסל: שלוש טבעות פלדה בגוון חלודה, מוטות באלכסון, על בסיס נמוך
  const sx = 6.6;
  const sz = -length * 0.62;
  parts.push(box(3.4, 0.45, 3.4, '#B9B2A4', sx + 1.3, 0, sz));
  for (let i = 0; i < 3; i++) {
    parts.push(ring(1.45, 0.2, '#A55A33', sx + i * 1.05, 2.0 + i * 2.15, sz, 6, 20, 'z'));
  }
  return parts;
}

export function buildHabimaChunk(length, rnd) {
  return buildRothschildChunk(length, 1, rnd, true);
}

// כוס קפה הפוך: הפריט לאיסוף. כמו הסמל במונה: כוס נייר לבנה שמתרחבת למעלה, שרוול חום ומכסה
export function buildCoffeeCup() {
  const parts = [];
  parts.push(cyl(0.2, 0.15, 0.5, '#FFFFFF', 10, 0, -0.42, 0)); // הכוס
  parts.push(cyl(0.188, 0.168, 0.2, '#B8784A', 10, 0, -0.3, 0)); // השרוול
  parts.push(cyl(0.225, 0.225, 0.07, '#F4EFE6', 10, 0, 0.08, 0)); // שפת המכסה
  parts.push(cyl(0.13, 0.17, 0.07, '#F4EFE6', 10, 0, 0.15, 0)); // ראש המכסה
  parts.push(box(0.08, 0.03, 0.05, '#8A5A33', 0.07, 0.22, 0)); // פתח השתייה
  const g = merge(parts);
  g.translate(0, 0.12, 0);
  return g;
}
