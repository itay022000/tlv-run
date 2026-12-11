// תפאורת שוק הכרמל (שלב 5): נכנסים מכיכר מגן דוד ויורדים דרומה, בין דוכנים משני הצדדים ומתחת ליריעות.
// צבעים נאמנים למקור ולא מוגזמים: פירות וירקות, תבלינים, יריעות דהויות ועמודי ברזל. צהריים.
// הכל בצורות Low-poly שנבנות בקוד, בלי שמות ובלי לוגואים.
import * as THREE from 'three';
import { box, cyl, ball, cone, merge, paint, mesh as meshFn } from './kit.js';
import { buildPerson as buildPersonFn } from './people.js';
import { makeSky } from './harbor.js';

export const CARMEL_COLORS = {
  sky: ['#7DBEE3', '#CFE6F0', '#F4EAD6'],
  fog: '#ECE0CA',
  ground: '#B7AE9F',
  path: '#C9C1B3',
  pathB: '#BFB6A6',
  iron: '#4A4F57',
  // שמש צהריים גבוהה. מתחת ליריעות קצת מוצל
  light: { hemi: ['#FFF6E6', '#CDBFA3', 1.45], sun: ['#FFF0D2', 1.6], sunOffset: [-4, 12, 2] },
};

// יריעות דהויות: צבעים רגועים, כמו בד שעמד הרבה בשמש
export const TARPS = ['#C9B48A', '#A9B8A6', '#C7A49A', '#B9B2A2', '#9FB0BD', '#CDBB98'];
export const TARP_Y = 5.2; // גובה תקרת היריעות מעל השביל
const EDGE = 4.4; // שפת השביל
const STALL_X = 5.0; // חזית הדוכנים

// סחורה על דוכן: ערימות קטנות של פירות, ירקות ותבלינים, בצבעים טבעיים
const GOODS = [
  ['#E8742A', 0.13], // תפוזים
  ['#C9302C', 0.12], // עגבניות
  ['#7FA23A', 0.12], // מלפפונים / תפוחים ירוקים
  ['#E9C23A', 0.12], // לימונים
  ['#6A2C5A', 0.11], // חצילים / ענבים
  ['#B8452A', 0.1], // פפריקה
  ['#D9A441', 0.1], // כורכום
  ['#5E7A3A', 0.1], // זעתר
];
function goodsPile(parts, x, y, z, k, w) {
  const [col, r] = GOODS[k % GOODS.length];
  if (k % GOODS.length >= 5) {
    // תבלינים: ערימה חרוטית בתוך שק פתוח
    parts.push(cyl(0.26, 0.22, 0.28, '#D8C7A3', 8, x, y, z));
    parts.push(cone(0.25, 0.22, col, 8, x, y + 0.28, z));
    return;
  }
  // ארגז עץ קטן, ובו כדורים
  parts.push(box(w, 0.16, 0.5, '#A9814F', x, y, z));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    parts.push(ball(r, col, x - w / 2 + 0.12 + i * ((w - 0.24) / 2), y + 0.2 + (i + j) % 2 * 0.04, z - 0.12 + j * 0.24));
  }
}

// דוכן בשוק: שולחן משופע עם סחורה, ומאחוריו מחסן קטן עם תריס
function stall(parts, side, z0, w, k) {
  const front = side * STALL_X;
  const zc = z0 - w / 2;
  // מחסן / חנות מאחור
  parts.push(box(3.4, 3.6, w, ['#D9CDB5', '#CFC2A6', '#E1D6C0'][k % 3], front + side * 2.4, 0, zc));
  parts.push(box(0.06, 2.6, w - 0.6, '#8C8F94', front + side * 0.72, 0, zc)); // תריס פתוח
  // שולחן הסחורה
  parts.push(box(1.3, 0.8, w - 0.3, '#7A5A3A', front + side * 0.65, 0, zc));
  const n = Math.max(2, Math.floor((w - 0.4) / 0.75));
  for (let i = 0; i < n; i++) {
    const z = z0 - 0.35 - i * ((w - 0.7) / Math.max(1, n - 1));
    goodsPile(parts, front + side * 0.45, 0.8, z, k + i, 0.62);
  }
  // שלט קרטון קטן עם מחיר (בלי טקסט)
  if (k % 2 === 0) parts.push(box(0.04, 0.3, 0.45, '#F4EFE2', front - side * 0.02, 0.82, zc));
}

// עמודי ברזל ויריעות: תקרת בד מעל השביל, עם פסי אור בין היריעות
function ironAndTarps(parts, length, variant) {
  for (let z = 1 + (variant % 2) * 2; z < length; z += 6) {
    for (const s of [-1, 1]) {
      parts.push(cyl(0.07, 0.07, TARP_Y + 0.3, CARMEL_COLORS.iron, 6, s * (STALL_X - 0.2), 0, -z));
    }
    parts.push(box(STALL_X * 2, 0.08, 0.08, CARMEL_COLORS.iron, 0, TARP_Y + 0.2, -z));
  }
  for (let z = 0, i = 0; z < length; z += 4.6, i++) {
    if ((i + variant) % 4 === 3) continue; // פס אור בין היריעות
    const w = STALL_X * 2 + 3.6;
    const g = new THREE.BoxGeometry(w, 0.05, 4.2);
    // מעט שקוע באמצע, כמו בד מתוח
    const pos = g.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v);
      pos.setY(v, pos.getY(v) - Math.cos((x / w) * Math.PI) * 0.35);
    }
    g.translate(0, TARP_Y + 0.25, -z - 2.3);
    parts.push(paint(g, TARPS[(i + variant * 2) % TARPS.length]));
  }
}

// ריצוף אספלט ישן ואבנים, וקווים עדינים בין הנתיבים
function marketPath(parts, length) {
  parts.push(box(EDGE * 2, 0.1, length, CARMEL_COLORS.path, 0, -0.1, -length / 2));
  for (let z = 2; z < length; z += 5.5) parts.push(box(1.4 + (z % 3), 0.02, 0.9, CARMEL_COLORS.pathB, (z % 5) - 2.5, 0, -z));
  for (const x of [-1.15, 1.15]) parts.push(box(0.05, 0.012, length, '#ADA493', x, 0, -length / 2));
  // מרזב קטן בשולי השביל
  for (const s of [-1, 1]) parts.push(box(0.3, 0.03, length, '#9E9585', s * (EDGE - 0.15), 0, -length / 2));
}

export function buildMarketChunk(length, variant) {
  const parts = [];
  marketPath(parts, length);
  for (const side of [-1, 1]) {
    let z = (variant * 2 + (side > 0 ? 1.5 : 0)) % 3;
    let k = variant * 5 + (side > 0 ? 3 : 0);
    while (z < length - 1) {
      const w = 3.2 + ((k * 7) % 3) * 0.6;
      stall(parts, side, -z, Math.min(w, length - z), k);
      z += w + 0.15;
      k++;
    }
  }
  ironAndTarps(parts, length, variant);
  // ארגזים ריקים ועגלת יד בצד, מחוץ לנתיבים
  parts.push(box(0.6, 0.4, 0.5, '#A9814F', -STALL_X + 0.4, 0, -length * 0.4), box(0.6, 0.4, 0.5, '#A9814F', -STALL_X + 0.4, 0.4, -length * 0.4 - 0.1));
  if (variant % 2) parts.push(box(0.6, 0.4, 0.5, '#A9814F', STALL_X - 0.4, 0, -length * 0.7));
  return merge(parts);
}

// מקטע הפתיחה: כיכר מגן דוד. צומת פתוח עם בניינים מעוגלים, והכניסה לשוק בסוף
export function buildMagenDavidChunk(length) {
  const parts = [];
  // רחבת הכיכר
  const plaza = new THREE.CylinderGeometry(14, 14, 0.1, 24);
  plaza.translate(0, -0.06, -length * 0.4);
  parts.push(paint(plaza, '#C2B9A8'));
  marketPath(parts, length);
  // בניינים מעוגלים בפינות הכיכר, עם מרפסות
  for (const [x, z, h] of [[-15, -length * 0.15, 14], [15, -length * 0.2, 12], [-16, -length * 0.62, 11], [15, -length * 0.65, 15]]) {
    parts.push(cyl(6, 6, h, '#E3D8C2', 10, x, 0, z));
    for (let y = 3.5; y < h; y += 3) parts.push(cyl(6.4, 6.4, 0.2, '#CFC3AB', 10, x, y, z));
    parts.push(cyl(6.1, 6.1, 0.4, '#B9AE98', 10, x, h, z));
  }
  // קיוסק קטן ותמרור תנועה
  parts.push(box(1.6, 2.4, 1.6, '#3A8F7A', -8, 0, -length * 0.4), box(2.0, 0.2, 2.0, '#E6DCC6', -8, 2.4, -length * 0.4));
  parts.push(cyl(0.05, 0.05, 2.4, '#8C9196', 5, 7, 0, -length * 0.3), box(0.6, 0.6, 0.05, '#2E6FB5', 7, 2.0, -length * 0.3));
  // הכניסה לשוק: הדוכנים והיריעות מתחילים בסוף המקטע
  const start = length * 0.72;
  for (const side of [-1, 1]) {
    let z = start;
    let k = side > 0 ? 2 : 0;
    while (z < length - 0.5) {
      stall(parts, side, -z, Math.min(3.4, length - z), k++);
      z += 3.55;
    }
  }
  for (let z = start; z < length; z += 6) {
    for (const s of [-1, 1]) parts.push(cyl(0.07, 0.07, TARP_Y + 0.3, CARMEL_COLORS.iron, 6, s * (STALL_X - 0.2), 0, -z));
  }
  const g = new THREE.BoxGeometry(STALL_X * 2 + 3.6, 0.05, length - start);
  g.translate(0, TARP_Y + 0.1, -(start + length) / 2);
  parts.push(paint(g, TARPS[0]));
  return merge(parts);
}

export function buildCarmelGround() {
  const g = new THREE.PlaneGeometry(220, 260, 1, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, -0.3, 0);
  return paint(g, CARMEL_COLORS.ground);
}

export function buildCarmelSky() {
  return makeSky(CARMEL_COLORS.sky, [-60, 160, -300], '#FFF1C8');
}

// באופק: גגות העיר, ורחוק בדרום גם מגדלים
export function buildCarmelSkyline() {
  const parts = [];
  const cols = ['#D9CFBC', '#CFC4AE', '#E2D9C6', '#C6BBA5'];
  for (let i = 0; i < 14; i++) {
    const x = -70 + i * 11;
    if (Math.abs(x) < 8) continue;
    parts.push(box(10, 10 + (i * 7) % 12, 10, cols[i % cols.length], x, -2, (i % 3) * 5));
  }
  parts.push(box(12, 70, 12, '#A9BFCC', -30, -2, -30), box(10, 55, 10, '#B9CBD5', 34, -2, -25));
  return new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.8 }));
}

// הפריט: שקית תבלינים. שקית נייר חומה פתוחה, ובה ערימת פפריקה
export function buildSpiceBag() {
  const parts = [];
  parts.push(cyl(0.2, 0.17, 0.42, '#C9A36B', 8, 0, -0.35, 0)); // השקית
  parts.push(cyl(0.215, 0.205, 0.06, '#B38B55', 8, 0, 0.04, 0)); // שפה מקופלת
  parts.push(cone(0.19, 0.2, '#C8452A', 8, 0, 0.06, 0)); // ערימת התבלין
  parts.push(box(0.12, 0.08, 0.01, '#F4EFE2', 0, -0.2, 0.18)); // מדבקת מחיר קטנה (בלי טקסט)
  const g = merge(parts);
  g.translate(0, 0.12, 0);
  return g;
}

// ---------- רוכלים בדוכנים ----------
// עומדים בחזית הדוכן, פונים אל השביל ואל הרץ, ומוכרים: מנופפים, מושיטים פרי, מחזיקים שקית ומכריזים
const HAWKERS = [
  { skin: '#C68A5E', shirt: '#2E6B8A', pants: '#3A3F4A', hair: '#1B1B1B', mustache: true, belly: true, pose: 'wave' },
  { skin: '#E0AC83', shirt: '#F2E6D0', pants: '#5E4A3A', hair: '#5A3A22', hat: 'cap', capColor: '#C0643A', pose: 'offer' },
  { skin: '#9C6644', shirt: '#7BA35A', pants: '#2E3A59', hair: '#2B1D14', chain: true, pose: 'shout' },
  { skin: '#F2C9A5', shirt: '#B5533C', pants: '#3A4556', hair: '#8A8A8A', mustache: true, pose: 'wave' },
  { skin: '#C68A5E', shirt: '#E9C23A', pants: '#2E3A59', hair: '#1B1B1B', hat: 'cap', capColor: '#2E6B8A', pose: 'offer' },
  { skin: '#E0AC83', shirt: '#FFFFFF', pants: '#5E6B78', hair: '#A0703C', bun: true, pose: 'shout' },
];
export const HAWKER_KINDS = HAWKERS.length;
export function buildHawker(i) {
  const o = HAWKERS[i % HAWKERS.length];
  const p = buildPersonFn({ ...o, height: 1.72 + (i % 3) * 0.05 });
  // סינר, ופרי ביד למי שמושיט
  p.userData.person.person.add(meshFn(merge([box(0.36, 0.5, 0.04, '#E8E0CE', 0, 0.62, 0.14)])));
  if (o.pose === 'offer') {
    p.userData.person.arms[1].add(meshFn(merge([ball(0.09, ['#E8742A', '#C9302C', '#E9C23A'][i % 3], 0, -0.7, 0.06)])));
  }
  p.userData.pose = o.pose;
  return p;
}
// side: באיזה צד של השביל (1 = ימין). dz: כמה מטרים הרץ לפניו (חיובי: עוד לא הגיע)
export function animateHawker(p, { time, i, side, dz }) {
  const { arms, person } = p.userData.person;
  const ph = time * 1.0 + i * 1.7;
  // פונה אל השביל, ומסתובב אחרי הרץ כשהוא עובר
  const follow = Math.max(-0.9, Math.min(0.9, dz * 0.08));
  p.rotation.y = side > 0 ? -Math.PI / 2 + follow : Math.PI / 2 - follow;
  person.position.y = Math.abs(Math.sin(ph * 3)) * 0.02;
  const pose = p.userData.pose;
  if (pose === 'wave') {
    // מנופף ביד מורמת, ומדי פעם בשתי ידיים
    arms[1].rotation.x = -2.6 + Math.sin(time * 7 + i) * 0.35;
    arms[0].rotation.x = Math.sin(ph) > 0.6 ? -2.5 + Math.sin(time * 7 + i + 1) * 0.35 : -0.2;
  } else if (pose === 'offer') {
    // מושיט פרי לעוברים ושבים
    arms[1].rotation.x = -1.4 + Math.sin(time * 3 + i) * 0.15;
    arms[0].rotation.x = -0.3 + Math.sin(time * 2 + i) * 0.1;
  } else {
    // מכריז: יד ליד הפה, ויד שמצביעה על הסחורה
    arms[0].rotation.x = -2.0;
    arms[0].rotation.z = -0.6;
    arms[1].rotation.x = -0.9 + Math.sin(time * 4 + i) * 0.4;
  }
}
