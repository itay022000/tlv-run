// תפאורת דיזנגוף סנטר (שלב 6): מתחילים ברחוב ונכנסים לסנטר, עולים ברמפות של המבנה הראשון בין חנויות וצמחייה,
// חוצים את הגשר מעל רחוב דיזנגוף (רואים את הרחוב דרך החלונות), ויורדים ברמפות של המבנה השני עד היציאה.
// משמאל חנויות, מימין מעקה ומאחוריו חלל האטריום עם הקומות שמתחת ומעל. המגדלים לא נראים. תאורת קניון.
// הכל בצורות Low-poly שנבנות בקוד, בלי שמות ובלי לוגואים.
import * as THREE from 'three';
import { box, cyl, ball, rod, merge, paint } from './kit.js';
import { makeSky } from './harbor.js';

export const DIZENGOFF_COLORS = {
  sky: ['#8FC3E6', '#D5E8F2', '#F3EBDD'],
  fog: '#E6DDCD',
  floor: '#D8CFBF',
  floorB: '#CBC1AF',
  slab: '#DDD4C4', // רצפות ותקרות בטון
  fascia: '#E9E2D4', // חזית הקומות באטריום
  rail: '#8E959C',
  // תאורת קניון: אור לבן-חמים מכל הכיוונים, בלי שמש חזקה
  light: { hemi: ['#FFF8EC', '#E2D8C6', 1.8], sun: ['#FFF2DC', 0.9], sunOffset: [-3, 12, 4] },
};

export const EDGE = 4.6; // שפת המעבר (שמאל: חנויות, ימין: מעקה)
export const CEIL = 7.8; // גובה התקרה מעל המעבר
const FLOOR_H = 5.4; // גובה קומה באטריום
// חזיתות חנויות: צבע השלט, צבע הפנים והסחורה (בלי טקסט ובלי לוגואים)
const SHOPS = [
  ['#E63946', '#F4E1D2'], ['#12A4B4', '#DDEFF1'], ['#FFC93C', '#F6EBD0'], ['#3D6BC8', '#E1E6F2'],
  ['#7BC67E', '#E3F0DF'], ['#FF8FB1', '#F7E2E8'], ['#1B2333', '#E8E4DC'], ['#FF6B35', '#F7E4D6'],
];

// רצפת אבן מבריקה עם קווי אריחים
function mallFloor(parts, length, x0 = -EDGE, x1 = EDGE + 0.3) {
  const w = x1 - x0;
  parts.push(box(w, 0.1, length, DIZENGOFF_COLORS.floor, (x0 + x1) / 2, -0.1, -length / 2));
  for (let z = 1.5; z < length; z += 3) parts.push(box(w, 0.012, 0.05, DIZENGOFF_COLORS.floorB, (x0 + x1) / 2, 0, -z));
  for (const x of [-1.15, 1.15]) parts.push(box(0.04, 0.012, length, DIZENGOFF_COLORS.floorB, x, 0, -length / 2));
}

// סוגי חנויות: בגדים, נעליים, אלקטרוניקה, בית קפה, צעצועים וממתקים
const SHOP_TYPES = ['clothes', 'shoes', 'tech', 'cafe', 'toys'];
const SKIN_M = '#EDE7DC'; // בובות ראווה לבנות

// בובת ראווה: בסיס, מוט, רגליים, גוף בבגד צבעוני וראש
function mannequin(parts, x, y, z, color, pants = '#3A4250') {
  parts.push(cyl(0.22, 0.25, 0.06, '#8E959C', 8, x, y, z));
  parts.push(box(0.1, 0.8, 0.12, pants, x, y + 0.06, z - 0.08), box(0.1, 0.8, 0.12, pants, x, y + 0.06, z + 0.08));
  parts.push(box(0.26, 0.6, 0.38, color, x, y + 0.86, z));
  parts.push(box(0.1, 0.5, 0.1, color, x, y + 0.95, z - 0.25), box(0.1, 0.5, 0.1, color, x, y + 0.95, z + 0.25));
  parts.push(cyl(0.05, 0.05, 0.1, SKIN_M, 5, x, y + 1.46, z), ball(0.13, SKIN_M, x, y + 1.66, z, 1));
}

// סמל פשוט על השלט (בלי טקסט): חולצה, נעל, מסך, כוס, כדור
// facing: true = הסמל פונה אל הרץ (על שלט תלוי), false = על חזית החנות
function shopIcon(parts, type, x, y, z, facing = false) {
  const from = parts.length;
  drawIcon(parts, type, 0, 0, 0);
  for (let i = from; i < parts.length; i++) {
    parts[i].scale(1, 1.5, 1.5); // גדול יותר, כדי שיהיה ברור מרחוק
    if (facing) parts[i].rotateY(Math.PI / 2);
    parts[i].translate(x, y, z);
  }
}
function drawIcon(parts, type, x, y, z) {
  const W = '#FFFFFF';
  const t = 0.08;
  if (type === 'clothes') {
    parts.push(box(t, 0.34, 0.3, W, x, y - 0.17, z), box(t, 0.12, 0.5, W, x, y + 0.05, z));
  } else if (type === 'shoes') {
    parts.push(box(t, 0.14, 0.5, W, x, y - 0.12, z), box(t, 0.22, 0.18, W, x, y - 0.02, z + 0.16));
  } else if (type === 'tech') {
    parts.push(box(t, 0.3, 0.46, W, x, y - 0.17, z), box(t * 1.2, 0.2, 0.36, '#1B2333', x, y - 0.12, z));
  } else if (type === 'cafe') {
    parts.push(box(t, 0.26, 0.26, W, x, y - 0.17, z), box(t, 0.12, 0.08, W, x, y - 0.1, z - 0.18));
    for (const dz of [-0.06, 0.06]) parts.push(box(t, 0.12, 0.03, W, x, y + 0.12, z + dz));
  } else {
    parts.push(ball(0.17, W, x, y, z, 0));
  }
}

// חנות: מסגרת, ויטרינת זכוכית, שלט עם סמל, ובפנים תצוגה לפי סוג החנות
function shopFront(parts, side, z0, w, k, y = 0, depth = 3.4) {
  const [sign, inside] = SHOPS[k % SHOPS.length];
  const type = SHOP_TYPES[k % SHOP_TYPES.length];
  const x = side * EDGE;
  const zc = z0 - w / 2;
  const h = FLOOR_H - 0.4;
  const back = x + side * depth; // הקיר האחורי
  const at = (d) => x + side * d; // עומק מתוך החנות
  // פנים החנות: קיר אחורי, רצפה, ומנורות תלויות
  parts.push(box(0.2, h, w, inside, back, y, zc));
  parts.push(box(depth, 0.06, w, type === 'cafe' ? '#C9A27A' : '#EDE7DC', at(depth / 2), y, zc));
  parts.push(box(depth, 0.1, w, '#F6F1E6', at(depth / 2), y + h - 1.0, zc)); // תקרה נמוכה בתוך החנות
  for (let zz = z0 - 1.2; zz > z0 - w + 0.6; zz -= 1.8) parts.push(box(0.5, 0.05, 0.5, '#FFF6D6', at(depth / 2), y + h - 1.05, zz));
  const n = Math.max(2, Math.floor((w - 1) / 1.6));
  const step = (w - 1.2) / (n - 1);
  if (type === 'clothes') {
    // מתלה עם בגדים תלויים לאורך הקיר, ושתי בובות ראווה בוויטרינה
    parts.push(rod([at(depth - 0.6), y + 1.7, z0 - 0.5], [at(depth - 0.6), y + 1.7, z0 - w + 0.5], 0.03, '#8E959C'));
    for (let zz = z0 - 0.7, i = 0; zz > z0 - w + 0.6; zz -= 0.28, i++) {
      parts.push(box(0.5, 0.75, 0.12, SHOPS[(k + i) % SHOPS.length][0], at(depth - 0.6), y + 0.9, zz));
    }
    mannequin(parts, at(0.9), y, z0 - w * 0.3, sign);
    mannequin(parts, at(1.0), y, z0 - w * 0.65, SHOPS[(k + 3) % SHOPS.length][0]);
  } else if (type === 'shoes') {
    // קיר מדפים עם זוגות נעליים, וספסלי מדידה
    for (let r = 0; r < 4; r++) {
      parts.push(box(0.4, 0.05, w - 0.6, '#B9AE9C', at(depth - 0.3), y + 0.5 + r * 0.55, zc));
      for (let zz = z0 - 0.6, i = 0; zz > z0 - w + 0.6; zz -= 0.5, i++) {
        const c = SHOPS[(k + r + i) % SHOPS.length][0];
        parts.push(box(0.3, 0.14, 0.12, c, at(depth - 0.3), y + 0.55 + r * 0.55, zz - 0.07), box(0.3, 0.14, 0.12, c, at(depth - 0.3), y + 0.55 + r * 0.55, zz + 0.08));
      }
    }
    parts.push(box(0.6, 0.45, 1.6, '#3A4250', at(1.6), y, zc));
    parts.push(box(0.8, 0.5, 0.8, '#F4EFE6', at(0.8), y, z0 - w * 0.3), box(0.3, 0.16, 0.12, sign, at(0.8), y + 0.5, z0 - w * 0.3));
  } else if (type === 'tech') {
    // מסכים מוארים על הקיר האחורי, ושולחנות תצוגה עם טלפונים
    for (let i = 0; i < n; i++) {
      const zz = z0 - 0.6 - i * step;
      parts.push(box(0.1, 0.8, 1.2, '#1B2333', back - side * 0.12, y + 1.3, zz), box(0.04, 0.66, 1.06, i % 2 ? '#7FD0F0' : '#9EE6C8', back - side * 0.18, y + 1.37, zz));
    }
    for (const f of [0.35, 0.7]) {
      const zz = z0 - w * f;
      parts.push(box(0.9, 0.85, 1.4, '#F4F1EC', at(1.6), y, zz));
      for (let j = -1; j <= 1; j++) parts.push(box(0.2, 0.03, 0.12, '#1B2333', at(1.6), y + 0.85, zz + j * 0.4));
    }
  } else if (type === 'cafe') {
    // דלפק עם מכונת קפה וויטרינת מאפים, ושולחנות קטנים עם כיסאות
    parts.push(box(0.8, 1.05, w - 1.2, '#7A5A3E', at(depth - 0.7), y, zc), box(0.9, 0.06, w - 1.1, '#EDE7DC', at(depth - 0.7), y + 1.05, zc));
    parts.push(box(0.5, 0.5, 0.7, '#8E959C', at(depth - 0.7), y + 1.1, z0 - 1.0), box(0.5, 0.3, 1.0, '#F4E1D2', at(depth - 0.7), y + 1.1, z0 - w + 1.4));
    for (let i = 0; i < n - 1; i++) {
      const zz = z0 - 1.0 - i * step;
      parts.push(cyl(0.38, 0.38, 0.05, '#F4EFE6', 8, at(1.4), y + 0.75, zz), cyl(0.05, 0.05, 0.75, '#4A4F57', 5, at(1.4), y, zz));
      for (const dz of [-0.55, 0.55]) parts.push(box(0.38, 0.45, 0.38, sign, at(1.4), y, zz + dz), box(0.38, 0.45, 0.06, sign, at(1.4), y + 0.45, zz + dz * 1.3));
    }
  } else {
    // צעצועים וממתקים: מדפים צבעוניים, כדורים, ודובי גדול בוויטרינה
    for (let r = 0; r < 3; r++) {
      parts.push(box(0.5, 0.05, w - 0.6, '#F4EFE6', at(depth - 0.35), y + 0.6 + r * 0.7, zc));
      for (let zz = z0 - 0.6, i = 0; zz > z0 - w + 0.6; zz -= 0.45, i++) {
        const c = SHOPS[(k + r * 2 + i) % SHOPS.length][0];
        parts.push(i % 2 ? ball(0.17, c, at(depth - 0.35), y + 0.82 + r * 0.7, zz, 0) : box(0.3, 0.4, 0.3, c, at(depth - 0.35), y + 0.65 + r * 0.7, zz));
      }
    }
    const zb = z0 - w * 0.35;
    const bear = '#B07A4A';
    parts.push(box(0.9, 0.5, 0.9, '#F4EFE6', at(0.9), y, zb));
    parts.push(ball(0.38, bear, at(0.9), y + 0.85, zb, 1), ball(0.27, bear, at(0.9), y + 1.42, zb, 1));
    for (const dz of [-0.2, 0.2]) parts.push(ball(0.1, bear, at(0.9), y + 1.64, zb + dz, 0));
    parts.push(ball(0.1, '#E6C9A8', at(0.9) - side * 0.22, y + 1.36, zb, 0));
  }
  // מסגרת: עמודים, ויטרינת זכוכית (משקופים דקים ופס עליון כחלחל), פתח כניסה ושלט עם סמל
  for (const zz of [z0 - 0.1, z0 - w + 0.1]) parts.push(box(0.35, h, 0.3, '#EFEAE0', x, y, zz));
  const doorZ = z0 - w * 0.75;
  for (const zz of [z0 - w * 0.5, doorZ + 0.7, doorZ - 0.7]) parts.push(box(0.1, h - 0.9, 0.08, '#8E959C', x, y, zz));
  parts.push(box(0.06, 0.6, w - 0.4, '#BCD8DE', x, y + h - 1.5, zc)); // פס זכוכית עליון
  parts.push(box(0.04, 0.02, 1.4, '#5E656D', at(0.5), y, doorZ), box(1.0, 0.015, 1.3, '#5E656D', at(0.5), y + 0.01, doorZ)); // שטיח כניסה
  parts.push(box(0.4, 0.9, w, sign, x + side * 0.05, y + h - 0.9, zc));
  shopIcon(parts, type, x - side * 0.2, y + h - 0.45, zc);
  // שלט תלוי שבולט מהחזית ופונה אל הרץ, עם הסמל של החנות
  const bx = x - side * 0.75;
  const bz = z0 - 0.5;
  parts.push(rod([bx - side * 0.3, y + h + 0.6, bz], [bx - side * 0.3, y + h, bz], 0.02, '#8E959C'), rod([bx + side * 0.3, y + h + 0.6, bz], [bx + side * 0.3, y + h, bz], 0.02, '#8E959C'));
  parts.push(box(1.0, 0.95, 0.1, sign, bx, y + h - 0.95, bz));
  shopIcon(parts, type, bx, y + h - 0.47, bz + 0.07, true);
  // מסגרת ויטרינה דקה למטה
  parts.push(box(0.12, 0.25, w - 0.4, '#C9C2B6', x, y, zc));
}

// עציץ צמחייה גדול
function planter(parts, x, z, s = 1) {
  parts.push(cyl(0.55 * s, 0.45 * s, 0.7 * s, '#B9A88E', 8, x, 0, z));
  const greens = ['#4E8A45', '#5F9C4E', '#3F7A3A'];
  for (let i = 0; i < 4; i++) parts.push(ball(0.45 * s, greens[i % 3], x + Math.sin(i * 2.1) * 0.3 * s, 0.9 * s + (i % 2) * 0.35 * s, z + Math.cos(i * 2.1) * 0.3 * s, 0));
}

// המעקה ומאחוריו האטריום: קומות מתחת ומעל, וחזיתות חנויות בצד השני של החלל
function atrium(parts, length, variant) {
  const R = DIZENGOFF_COLORS;
  // מעקה: לוחות זכוכית (פס כחלחל נמוך), עמודונים ומאחז עליון
  parts.push(box(0.08, 0.9, length, '#C7DADF', EDGE + 0.2, 0, -length / 2));
  parts.push(box(0.14, 0.08, length, R.rail, EDGE + 0.2, 0.98, -length / 2));
  for (let z = 1; z < length; z += 3) parts.push(box(0.08, 1.0, 0.08, R.rail, EDGE + 0.2, 0, -z));
  // שפת הרצפה מעבר למעקה (חזית בטון)
  parts.push(box(0.8, 0.6, length, R.fascia, EDGE + 0.6, -0.6, -length / 2));
  // הצד השני של האטריום: קומות עם חזיתות, מתחת לרצפה ומעליה
  const far = 15;
  for (let f = -3; f <= 1; f++) {
    const y = f * FLOOR_H;
    if (f !== 0) parts.push(box(far - 9, 0.5, length, R.fascia, (far + 9) / 2, y - 0.5, -length / 2)); // מרפסת של קומה אחרת
    parts.push(box(0.6, 0.35, length, R.slab, 9.3, y - 0.35, -length / 2));
    for (let z = 0, k = variant * 3 + f + 4; z < length - 1; z += 7.5, k++) {
      const [sign, inside] = SHOPS[k % SHOPS.length];
      parts.push(box(0.3, FLOOR_H - 0.6, 7.2, inside, far, y, -z - 3.75));
      parts.push(box(0.35, 0.7, 7.2, sign, far - 0.05, y + FLOOR_H - 1.4, -z - 3.75));
    }
    if (f !== 0) for (let z = 2; z < length; z += 3) parts.push(box(0.06, 0.9, 0.06, R.rail, 9.3, y, -z)); // מעקות בקומות האחרות
  }
  // רצפת התחתית של האטריום ומזרקה קטנה
  parts.push(box(far - EDGE, 0.2, length, '#CFC6B6', (far + EDGE) / 2, -3 * FLOOR_H - 0.2, -length / 2));
  if (variant % 2 === 0) parts.push(cyl(2.2, 2.4, 0.6, '#BFD6DA', 12, 11, -3 * FLOOR_H, -length * 0.5));
  // עמודי בטון עגולים שעולים לאורך כל החלל
  for (let z = 4 + (variant % 2) * 6; z < length; z += 12) parts.push(cyl(0.45, 0.45, 5 * FLOOR_H + 6, '#D8D0C2', 8, 8.8, -3 * FLOOR_H - 0.2, -z));
  // צמחייה תלויה מהמרפסות
  for (let z = 3 + variant; z < length; z += 9) {
    for (let i = 0; i < 4; i++) parts.push(box(0.12, 1.2 + (i % 3) * 0.5, 0.12, '#4E8A45', 9.4 + (i % 2) * 0.15, FLOOR_H - 1.8 - (i % 3) * 0.5, -z - i * 0.4));
  }
}

// תקרה: לוחות בטון ופסי אור (גגונים שקופים) מעל המעבר, ומנורות קטנות
function ceiling(parts, length, variant) {
  for (let z = 0, i = 0; z < length; z += 5, i++) {
    const light = (i + variant) % 3 === 1;
    parts.push(box(EDGE * 2 + 1, 0.3, 5, light ? '#F6F1E6' : DIZENGOFF_COLORS.slab, 0, CEIL, -z - 2.5));
    if (!light) parts.push(box(0.6, 0.08, 0.6, '#FFF6D6', 0, CEIL - 0.08, -z - 2.5));
  }
  // קורות
  for (let z = 0; z < length; z += 10) parts.push(box(EDGE * 2 + 1, 0.5, 0.4, '#CFC6B4', 0, CEIL - 0.45, -z));
}

// מקטע במבנה: משמאל חנויות, מימין מעקה ואטריום, ובאמצע עציצים בשוליים
export function buildMallChunk(length, variant) {
  const parts = [];
  mallFloor(parts, length);
  let z = (variant * 2.3) % 4;
  let k = variant * 3;
  while (z < length - 2) {
    const w = 6 + ((k * 5) % 3);
    shopFront(parts, -1, -z, Math.min(w, length - z), k);
    z += w;
    k++;
  }
  // קיר מעל החנויות עד התקרה
  parts.push(box(0.3, CEIL - FLOOR_H + 0.4, length, '#EFEAE0', -EDGE, FLOOR_H - 0.4, -length / 2));
  atrium(parts, length, variant);
  ceiling(parts, length, variant);
  // עציצים וספסל בשולי המעבר (מחוץ לנתיבים)
  planter(parts, EDGE - 0.6, -length * 0.3, 0.8);
  if (variant % 2) planter(parts, EDGE - 0.6, -length * 0.8, 0.8);
  parts.push(box(0.5, 0.45, 1.8, '#9A7B58', EDGE - 0.55, 0, -length * 0.55));
  return merge(parts);
}

// הגשר מעל רחוב דיזנגוף: מעבר מזוגג, ודרך החלונות רואים את הרחוב למטה (כביש, מכוניות, עצים ובניינים)
// גג תל אביבי: גג בהיר עם מעקה, דודי שמש עם קולטים כהים, ועוד אחד מאלה: פרגולה עם שמשייה וצמחים, חדר יציאה לגג, או מזגנים ואנטנה
function rooftop(parts, s, x, y, z, w, i) {
  const roofs = ['#F2EEE6', '#E8D9C2', '#EFE7DA', '#E5C7A8'];
  parts.push(box(6, 0.2, w - 0.5, roofs[i % roofs.length], x, y, z));
  // מעקה גג
  for (const dz of [-(w - 0.5) / 2, (w - 0.5) / 2]) parts.push(box(6.1, 0.7, 0.18, '#D6CEC0', x, y, z + dz));
  parts.push(box(0.18, 0.7, w - 0.5, '#D6CEC0', x - s * 3, y, z));
  // דודי שמש: קולט כהה משופע ודוד לבן
  const n = 1 + (i % 3);
  for (let j = 0; j < n; j++) {
    const zz = z - (w - 2) / 2 + 1 + j * 1.6;
    const panel = new THREE.BoxGeometry(1.1, 0.06, 1.3);
    panel.rotateZ(s * 0.6);
    panel.translate(x + s * 1.6, y + 0.85, zz);
    parts.push(paint(panel, '#2C3E66'), box(0.06, 0.6, 0.06, '#8E959C', x + s * 1.9, y + 0.2, zz));
    const tank = new THREE.CylinderGeometry(0.32, 0.32, 1.3, 8);
    tank.rotateX(Math.PI / 2);
    tank.translate(x + s * 2.3, y + 1.15, zz);
    parts.push(paint(tank, '#F7F4EE'));
  }
  const extra = i % 3;
  const z2 = z + (w - 2) / 2 - 1.6;
  if (extra === 0) {
    // פרגולה מעץ עם שמשייה צבעונית ועציצים
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) parts.push(box(0.12, 2.2, 0.12, '#9A7550', x - s * 0.8 + dx, y + 0.2, z2 + dz));
    for (let k = -1; k <= 1; k++) parts.push(box(2.3, 0.1, 0.12, '#9A7550', x - s * 0.8, y + 2.4, z2 + k * 0.9));
    parts.push(cyl(0.04, 0.04, 2.0, '#EFEAE0', 5, x - s * 2.2, y + 0.2, z2), cyl(0.05, 1.1, 0.4, SHOPS[i % SHOPS.length][0], 8, x - s * 2.2, y + 2.1, z2));
    for (let k = 0; k < 3; k++) parts.push(box(0.5, 0.4, 0.5, '#B07A4A', x - s * (0.2 + k * 0.6), y + 0.2, z2 + 1.4), ball(0.35, '#4E8A45', x - s * (0.2 + k * 0.6), y + 0.85, z2 + 1.4, 0));
  } else if (extra === 1) {
    // חדר יציאה לגג עם דלת ואנטנה
    parts.push(box(2.2, 2.2, 2.4, '#E4DCCB', x - s * 1.0, y + 0.2, z2), box(0.05, 1.6, 0.8, '#5E7B8A', x - s * 1.0 + s * 1.12, y + 0.2, z2));
    parts.push(rod([x - s * 1.0, y + 2.4, z2], [x - s * 1.0, y + 4.0, z2], 0.03, '#8E959C'), box(0.05, 0.05, 0.9, '#8E959C', x - s * 1.0, y + 3.6, z2));
  } else {
    // מזגנים וצלחת לוויין
    for (let k = 0; k < 3; k++) parts.push(box(0.8, 0.6, 0.6, '#DCDFE2', x - s * (0.3 + k * 0.95), y + 0.2, z2), cyl(0.2, 0.2, 0.05, '#8E959C', 8, x - s * (0.3 + k * 0.95), y + 0.8, z2));
    const dish = new THREE.CylinderGeometry(0.5, 0.15, 0.2, 8);
    dish.rotateZ(-s * 0.9);
    dish.translate(x - s * 2.3, y + 1.0, z2 + 1.2);
    parts.push(paint(dish, '#F2EEE6'), box(0.06, 0.8, 0.06, '#8E959C', x - s * 2.3, y + 0.2, z2 + 1.2));
  }
}

export function buildBridgeChunk(length, variant, bridgeHeight = 12) {
  const parts = [];
  mallFloor(parts, length, -EDGE - 0.3, EDGE + 0.3);
  const H = 6.4; // גובה התקרה בגשר
  for (const s of [-1, 1]) {
    const x = s * (EDGE + 0.3);
    parts.push(box(0.25, 0.2, length, '#E2DCD0', x, 0, -length / 2)); // שפה נמוכה: חלונות מהרצפה ועד התקרה
    parts.push(box(0.12, 0.05, length, '#9AA3AB', x, 1.0, -length / 2)); // מאחז
    parts.push(box(0.25, 0.5, length, '#E2DCD0', x, H - 0.5, -length / 2)); // קורה עליונה
    for (let z = 0; z < length; z += 4.5) parts.push(box(0.12, H, 0.14, '#8E959C', x, 0, -z)); // מסגרות חלונות
    parts.push(box(0.04, 0.3, length, '#A9C9D3', x, H - 0.8, -length / 2)); // פס זכוכית כחלחל
  }
  parts.push(box(EDGE * 2 + 1.2, 0.35, length, '#D6CEC0', 0, H, -length / 2)); // גג
  for (let z = 2.5; z < length; z += 5) parts.push(box(0.7, 0.08, 0.7, '#FFF6D6', 0, H - 0.08, -z));
  // הגשר עצמו: קורות מתחת לרצפה
  parts.push(box(EDGE * 2 + 0.6, 1.2, length, '#BDB3A2', 0, -1.3, -length / 2));
  // הרחוב למטה (הגשר בגובה bridgeHeight מעל הרחוב)
  const y = -bridgeHeight;
  parts.push(box(13, 0.1, length, '#5E656D', 0, y - 0.1, -length / 2)); // כביש
  for (let z = 2; z < length; z += 6) parts.push(box(0.15, 0.02, 2.5, '#F2EEE6', 0, y, -z));
  for (const s of [-1, 1]) {
    parts.push(box(3, 0.25, length, '#CFC7B9', s * 8, y - 0.1, -length / 2)); // מדרכה
    // עצים לאורך המדרכה
    for (let z = 3 + variant * 2; z < length; z += 9) {
      parts.push(cyl(0.15, 0.2, 2.6, '#7B6A58', 5, s * 7.8, y, -z));
      parts.push(ball(1.4, '#4E8A45', s * 7.8, y + 3.3, -z, 0));
    }
    // בניינים מעבר לרחוב, עם שורות חלונות ומרפסות
    for (let z = 0, i = variant * 2; z < length; i++) {
      const w = 9 + (i * 7) % 5;
      const h = 8 + ((i * 11) % 4) * 0.8; // מעט נמוכים מהגשר: רואים את הגגות ממש מתחת לחלונות, ואת השמיים מעליהם
      const col = ['#EDE6DA', '#E4DCCB', '#F1ECE3', '#DCD5C8'][i % 4];
      parts.push(box(6, h, w - 0.5, col, s * 12.5, y, -z - w / 2));
      for (let yy = 3; yy < h - 1; yy += 3) parts.push(box(6.1, 0.7, w - 1.2, '#AFB9C2', s * 12.5, y + yy, -z - w / 2));
      rooftop(parts, s, s * 12.5, y + h, -z - w / 2, w, i);
      parts.push(box(1, 3.2, w - 0.5, SHOPS[i % SHOPS.length][0], s * 9.6, y, -z - w / 2)); // חנויות בקומת הרחוב
      z += w;
    }
  }
  // מכוניות ואוטובוס על הכביש
  const cars = ['#E63946', '#FFFFFF', '#3D6BC8', '#FFC93C', '#5E6B78', '#12A4B4'];
  for (let i = 0; i < 5; i++) {
    const x = [-4.5, -1.6, 1.6, 4.5][(i + variant) % 4];
    const z = -((i * 9 + variant * 4) % (length - 4)) - 2;
    if (i === 2) {
      parts.push(box(2.5, 3, 11, '#2E8B57', x, y, Math.max(-length + 6, z)), box(2.55, 0.9, 10, '#BFD3DA', x, y + 1.6, Math.max(-length + 6, z)));
    } else {
      parts.push(box(1.8, 0.8, 4.2, cars[(i + variant) % cars.length], x, y, z), box(1.6, 0.6, 2.2, '#BFD3DA', x, y + 0.8, z));
    }
  }
  return merge(parts);
}

// הכניסה: מתחילים ברחוב, מול חזית הסנטר, ונכנסים בדלתות הזכוכית
function streetFront(parts, z0, z1) {
  const len = z1 - z0;
  parts.push(box(EDGE * 2 + 6, 0.1, len, '#CFC7B9', 0, -0.1, -(z0 + z1) / 2)); // מדרכה רחבה
  for (let z = z0 + 1; z < z1; z += 2) parts.push(box(EDGE * 2 + 6, 0.012, 0.05, '#BDB4A5', 0, 0, -z));
  for (const s of [-1, 1]) {
    parts.push(box(8, 0.1, len, '#5E656D', s * 12, -0.12, -(z0 + z1) / 2)); // כביש
    for (let z = z0 + 2; z < z1; z += 12) {
      parts.push(cyl(0.15, 0.2, 2.6, '#7B6A58', 5, s * 7.2, 0, -z));
      parts.push(ball(1.5, '#4E8A45', s * 7.2, 3.3, -z, 0));
    }
    for (let z = z0, i = s > 0 ? 1 : 0; z < z1; i++) {
      const w = 10;
      parts.push(box(8, 14 + (i % 3) * 3, w - 0.5, ['#EDE6DA', '#E4DCCB', '#F1ECE3'][i % 3], s * 21, 0, -z - w / 2));
      for (let yy = 3; yy < 14; yy += 3) parts.push(box(8.1, 0.7, w - 1.2, '#AFB9C2', s * 21, yy, -z - w / 2));
      z += w;
    }
  }
}
function entranceFacade(parts, z) {
  // חזית הבטון הגבוהה של הסנטר, ובה פתח הכניסה
  for (const s of [-1, 1]) parts.push(box(14, 12, 2, '#D8D0C2', s * (EDGE + 0.6 + 7), 0, z));
  parts.push(box(EDGE * 2 + 1.2, 12 - CEIL, 2, '#D8D0C2', 0, CEIL, z));
  // גגון מעל הכניסה ושלט צבעוני בלי טקסט
  parts.push(box(EDGE * 2 + 3, 0.3, 3, '#1B2333', 0, CEIL - 0.6, z + 2));
  parts.push(box(6, 1.4, 0.3, '#FF6B35', 0, CEIL + 1.2, z + 1.05));
  for (let i = 0; i < 4; i++) parts.push(box(0.9, 0.9, 0.32, ['#FFC93C', '#12A4B4', '#E63946', '#FFFFFF'][i], -1.8 + i * 1.2, CEIL + 1.45, z + 1.1));
  // מסגרות דלתות הזכוכית (פתוחות)
  for (const x of [-EDGE, -EDGE / 3, EDGE / 3, EDGE]) parts.push(box(0.15, CEIL - 0.6, 0.15, '#8E959C', x, 0, z + 1));
}
export function buildEntranceChunk(length) {
  const parts = [];
  const door = length * 0.45;
  streetFront(parts, 0, door);
  entranceFacade(parts, -door);
  // בפנים: מעבר רגיל
  const inner = [];
  const rest = length - door;
  mallFloor(inner, rest);
  let z = 0;
  for (let k = 2; z < rest - 2; k++) {
    shopFront(inner, -1, -z, Math.min(6.5, rest - z), k);
    z += 6.5;
  }
  inner.push(box(0.3, CEIL - FLOOR_H + 0.4, rest, '#EFEAE0', -EDGE, FLOOR_H - 0.4, -rest / 2));
  atrium(inner, rest, 1);
  ceiling(inner, rest, 0);
  for (const g of inner) g.translate(0, 0, -door);
  parts.push(...inner);
  return merge(parts);
}
// מאחורי נקודת ההתחלה: הרחוב
export function buildStreetChunk(length) {
  const parts = [];
  streetFront(parts, 0, length);
  return merge(parts);
}
// היציאה: המעבר נגמר בדלתות, ואחריהן שוב הרחוב (קו הסיום ממש לפני הדלתות)
export function buildExitChunk(length) {
  const parts = [];
  const door = length * 0.86;
  const inner = [];
  mallFloor(inner, door);
  for (let z = 0, k = 5; z < door - 2; k++) {
    shopFront(inner, -1, -z, Math.min(6.5, door - z), k);
    z += 6.5;
  }
  inner.push(box(0.3, CEIL - FLOOR_H + 0.4, door, '#EFEAE0', -EDGE, FLOOR_H - 0.4, -door / 2));
  atrium(inner, door, 0);
  ceiling(inner, door, 1);
  parts.push(...inner);
  entranceFacade(parts, -door - 1);
  const out = [];
  streetFront(out, 0, length - door + 40);
  for (const g of out) g.translate(0, 0, -door - 2);
  parts.push(...out);
  return merge(parts);
}

// מתחת לכל: רצפה כהה רחוקה (לא נראית כמעט, רק כדי שלא יהיה חור)
export function buildMallGround() {
  const g = new THREE.PlaneGeometry(220, 260, 1, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, -14.2, 0);
  return paint(g, '#BDB3A2');
}

export function buildMallSky() {
  return makeSky(DIZENGOFF_COLORS.sky, [-60, 160, -300], '#FFF1C8');
}

// באופק: בתוך הקניון לא רואים את העיר. רקע ריק
export function buildMallSkyline() {
  return new THREE.Group();
}

// הפריט: פופקורן. קופסת קרטון אדומה-לבנה בפסים, וגבעה של פופקורן
export function buildPopcorn() {
  const parts = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const g = new THREE.CylinderGeometry(0.22, 0.16, 0.42, n, 1, true, (i / n) * Math.PI * 2, (Math.PI * 2) / n);
    g.translate(0, -0.21, 0);
    parts.push(paint(g, i % 2 ? '#FFFFFF' : '#E63946'));
  }
  const bottom = new THREE.CircleGeometry(0.16, n);
  bottom.rotateX(Math.PI / 2);
  bottom.translate(0, -0.42, 0);
  parts.push(paint(bottom, '#E63946'));
  const puffs = ['#FFF4D6', '#FCEBB6', '#FFFFFF'];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const r = i < 6 ? 0.13 : 0.05;
    parts.push(ball(0.075, puffs[i % 3], Math.cos(a) * r, 0.04 + (i >= 6 ? 0.08 : 0) + (i % 2) * 0.02, Math.sin(a) * r, 0));
  }
  const g = merge(parts);
  g.translate(0, 0.12, 0);
  return g;
}

// ---------- קונים בחזית החנויות (קישוט) ----------
export const SHOPPER_COLORS = [
  { skin: '#F2C9A5', shirt: '#FF8FB1', pants: '#2E3A59', hair: '#5A3A22', bun: true, bag: '#FFC93C' },
  { skin: '#C68A5E', shirt: '#12A4B4', pants: '#3A4556', hair: '#1B1B1B', bag: '#E63946' },
  { skin: '#E0AC83', shirt: '#FFFFFF', pants: '#C9B28A', hair: '#A0703C', sunglasses: true, bag: '#3D6BC8' },
  { skin: '#9C6644', shirt: '#9B7BD8', pants: '#1F7A8C', hair: '#2B1D14', bag: '#7BC67E' },
  { skin: '#F7D7BC', shirt: '#FFC93C', pants: '#5E6B78', hair: '#D9B26A', bag: '#FF6B35' },
];
