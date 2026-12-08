// מכשולי הנמל (גרסה זמנית לשלב 1, צורות פשוטות).
// כל מכשול: סוג (low = קופצים, high = גולשים, block = עוברים נתיב), גבולות פגיעה ומודל.
// הוספת מכשול חדש = אובייקט חדש כזה, בלי לגעת במנוע.
import * as THREE from 'three';
import { box, cyl, ball, rod, ring, merge, moved, paint } from '../../art/kit.js';

const WOOD = '#B9824F';
const WOOD_DARK = '#8A5A33';
const NAIL = '#3A3A3A';

// קרשים בולטים בדק: קופצים מעליהם
export const plank = {
  id: 'plank',
  kind: 'low',
  hitbox: { yMin: 0, yMax: 0.55, depth: 0.7 },
  build(width) {
    const parts = [];
    const w = width - 0.25;
    // שלושה קרשים שהתרוממו בזווית
    for (let i = 0; i < 3; i++) {
      const p = box(w, 0.12, 0.34, i === 1 ? WOOD : WOOD_DARK);
      moved(p, 0, 0.02, 0, -0.35 - i * 0.12, 0, (i - 1) * 0.04);
      p.translate(0, i * 0.12 + 0.05, (i - 1) * 0.22);
      parts.push(p);
    }
    // מסמרים בולטים בקצוות
    for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) {
      parts.push(cyl(0.03, 0.03, 0.25, NAIL, 4, sx, 0.3, 0.1));
    }
    // תמיכה מתחת
    parts.push(box(w * 0.9, 0.18, 0.3, WOOD_DARK, 0, 0, 0.15));
    return merge(parts);
  },
};

// שמשייה של בית קפה: גולשים מתחתיה.
// שמשייה "תלויה" (עמוד בצד וזרוע מעל), כמו בבתי הקפה של הנמל. החופה נמוכה, בגובה הראש.
// במכשול על כל הנתיבים: 3 שמשיות צמודות, אחת לכל נתיב.
const PARASOL_COLORS = [
  ['#FF6B35', '#FFF4E2'],
  ['#12A4B4', '#FFF4E2'],
  ['#FFC93C', '#FFFFFF'],
];

// חופה מפוספסת: חרוט נמוך עם 8 פאות בשני צבעים לסירוגין, ושוליים משתלשלים
function canopy(radius, height, colors) {
  const g = new THREE.ConeGeometry(radius, height, 8, 1, true).toNonIndexed();
  g.computeVertexNormals();
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c0 = new THREE.Color(colors[0]);
  const c1 = new THREE.Color(colors[1]);
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const seg = Math.floor(((Math.atan2(cz, cx) + Math.PI) / (Math.PI * 2)) * 8);
    const c = seg % 2 ? c0 : c1;
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  const parts = [g];
  // שוליים: פס קצר שמשתלשל מקצה החופה
  const rim = new THREE.CylinderGeometry(radius, radius, 0.12, 8, 1, true);
  rim.translate(0, -height / 2 - 0.06, 0);
  parts.push(paint(rim, colors[0]));
  return parts;
}

function parasol(cx, laneW, colors, poleSide) {
  const parts = [];
  const r = laneW / 2 - 0.08; // החופה מכסה את רוחב הנתיב
  const rimY = 1.12; // גובה שולי החופה: מעל דמות גולשת, מתחת לדמות עומדת
  const h = 0.45;
  const topY = rimY + 0.12 + h;
  for (const g of canopy(r, h, colors)) {
    g.translate(cx, rimY + 0.12 + h / 2, 0);
    parts.push(g);
  }
  parts.push(ball(0.07, '#FFFFFF', cx, topY + 0.03, 0));
  // עמוד בצד הנתיב, וזרוע שמחזיקה את החופה מלמעלה
  const px = cx + poleSide * (laneW / 2 - 0.1);
  parts.push(cyl(0.05, 0.06, topY + 0.25, '#3A4556', 6, px, 0, 0.45));
  parts.push(rod([px, topY + 0.25, 0.45], [cx, topY + 0.2, 0], 0.04, '#3A4556', 5));
  parts.push(rod([cx, topY + 0.2, 0], [cx, topY + 0.02, 0], 0.03, '#3A4556', 4));
  // בסיס כבד בצורת צלב
  parts.push(box(0.7, 0.08, 0.12, '#2A2F38', px, 0, 0.45));
  parts.push(box(0.12, 0.08, 0.7, '#2A2F38', px, 0, 0.45));
  return parts;
}

export const umbrella = {
  id: 'umbrella',
  kind: 'high',
  hitbox: { yMin: 1.0, yMax: 2.6, depth: 1.2 },
  build(width) {
    const laneW = 2.3;
    const n = Math.max(1, Math.round(width / laneW));
    const parts = [];
    for (let i = 0; i < n; i++) {
      const cx = -width / 2 + laneW * (i + 0.5);
      // העמודים בצדדים החיצוניים / בין הנתיבים, לא באמצע נתיב
      const side = n === 1 ? -1 : i === 0 ? -1 : 1;
      parts.push(...parasol(cx, laneW, PARASOL_COLORS[(i + (n === 1 ? 0 : 1)) % 3], side));
    }
    return merge(parts);
  },
};

// אופני השכרה ירוקים בתחנת עגינה (גנריים, בלי שם ובלי לוגו): חוסמים נתיב.
// האופניים עומדים לרוחב הדרך, כך שרואים אותם מהצד: שני גלגלים עגולים, שלדה, סל ומושב.
const GREEN = '#2E9E5B';
const TIRE = '#262B33';
const SPOKE = '#C9D1D9';

function bicycle(z, flip) {
  const parts = [];
  const f = flip ? -1 : 1; // לאיזה צד הכידון
  const P = (x, y) => [x * f, y, z];
  const wheelR = 0.34;
  for (const wx of [-0.56, 0.56]) {
    parts.push(ring(wheelR, 0.045, TIRE, wx * f, 0.36, z, 4, 16, 'z'));
    // חישורים
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      const dx = Math.cos(a) * (wheelR - 0.03);
      const dy = Math.sin(a) * (wheelR - 0.03);
      parts.push(rod([wx * f - dx, 0.36 - dy, z], [wx * f + dx, 0.36 + dy, z], 0.012, SPOKE, 3));
    }
    parts.push(cyl(0.05, 0.05, 0.1, '#8D99A6', 6, wx * f, 0.31, z)); // ציר
  }
  const R = P(-0.56, 0.36), F = P(0.56, 0.36), B = P(-0.06, 0.33);
  const S = P(-0.2, 0.92), Ht = P(0.38, 0.98), Hb = P(0.44, 0.74);
  const t = 0.042;
  parts.push(rod(B, S, t, GREEN)); // צינור מושב
  parts.push(rod(Hb, B, t * 1.2, GREEN)); // צינור תחתון (אופני עיר, מעבר נמוך)
  parts.push(rod(P(0.4, 0.86), P(-0.13, 0.6), t, GREEN));
  parts.push(rod(B, R, t * 0.8, GREEN)); // משולש אחורי
  parts.push(rod(P(-0.18, 0.84), R, t * 0.8, GREEN));
  parts.push(rod(Ht, Hb, t * 1.2, GREEN)); // צינור ראש
  parts.push(rod(Hb, F, t, '#1F7A45')); // מזלג
  parts.push(rod(Ht, P(0.34, 1.12), 0.03, '#2A2F38')); // סטם
  parts.push(rod([0.33 * f, 1.13, z - 0.3], [0.33 * f, 1.13, z + 0.3], 0.025, '#2A2F38')); // כידון
  parts.push(box(0.26, 0.07, 0.14, '#1B2333', -0.21 * f, 0.94, z)); // מושב
  parts.push(box(0.26, 0.2, 0.3, '#3DBE74', 0.66 * f, 0.82, z)); // סל קדמי
  parts.push(box(0.3, 0.03, 0.08, GREEN, -0.5 * f, 0.72, z)); // כנף אחורית
  parts.push(box(0.26, 0.03, 0.08, GREEN, 0.52 * f, 0.72, z)); // כנף קדמית
  parts.push(box(0.1, 0.1, 0.06, '#FFC93C', 0.7 * f, 1.0, z)); // פנס
  return parts;
}

// בדיקת השוואה זמנית: ברירת מחדל = ערימת אופניים, #wall = אופניים מול קיר תחנה
const PILE = !(typeof location !== 'undefined' && location.hash.includes('wall'));

// אפשרות א: שני אופניים עגונים מול לוח תחנה ירוק גבוה ברוחב הנתיב (קיר, בלי רווח מתחת)
function stationWall(width) {
  const parts = [];
  const w = width - 0.2;
  const zw = -0.62; // הקיר מאחורי האופניים
  // הלוח עצמו: מהקרקע ועד מעל הראש
  parts.push(box(w, 2.45, 0.16, GREEN, 0, 0, zw));
  parts.push(box(w + 0.12, 0.14, 0.24, '#1F7A45', 0, 2.45, zw)); // כרכוב עליון
  parts.push(box(w + 0.08, 0.22, 0.22, '#2A2F38', 0, 0, zw)); // בסיס כהה
  // מפה מופשטת (בלי טקסט ובלי לוגו): רקע בהיר, ים, רחובות ונקודות תחנה
  const mz = zw + 0.09;
  parts.push(box(w * 0.78, 1.15, 0.03, '#E8F3E0', 0, 0.95, mz));
  parts.push(box(w * 0.2, 1.15, 0.035, '#12A4B4', w * 0.29, 0.95, mz)); // הים (בצד הים, +X)
  parts.push(box(w * 0.55, 0.05, 0.04, '#FFFFFF', -0.1, 1.3, mz));
  parts.push(box(w * 0.55, 0.05, 0.04, '#FFFFFF', -0.1, 1.7, mz));
  parts.push(box(0.05, 1.0, 0.04, '#FFFFFF', -0.35, 1.0, mz));
  parts.push(box(0.05, 1.0, 0.04, '#FFFFFF', 0.25, 1.0, mz));
  for (const [x, y] of [[-0.35, 1.3], [0.25, 1.7], [-0.6, 1.7]]) {
    parts.push(ball(0.07, '#FF6B35', x, y + 0.03, mz + 0.03));
  }
  // סמל אופניים מופשט מעל המפה: שני עיגולים לבנים
  parts.push(ring(0.17, 0.035, '#FFFFFF', -0.22, 2.2 - 0.05, mz, 4, 12, 'z'));
  parts.push(ring(0.17, 0.035, '#FFFFFF', 0.22, 2.2 - 0.05, mz, 4, 12, 'z'));
  // שני אופניים עגונים לפני הלוח
  parts.push(...bicycle(-0.15, false));
  parts.push(...bicycle(0.4, false));
  for (const z of [-0.15, 0.4]) {
    parts.push(box(0.14, 0.75, 0.14, '#C9D1D9', 0.95, 0, z));
    parts.push(box(0.16, 0.12, 0.16, GREEN, 0.95, 0.75, z));
  }
  parts.push(box(0.1, 0.1, 0.9, '#8D99A6', 0.95, 0.12, 0.12));
  return parts;
}

// אפשרות ב: ערימה מצחיקה של אופני השכרה, גבוהה מהדמות
function bikeOnPile(x, y, z, rx, ry, rz, flip) {
  const g = merge(bicycle(0, flip));
  moved(g, x, y, z, rx, ry, rz);
  return g;
}
function bikePile() {
  return [
    bikeOnPile(0, 0, 0.35, 0, 0, 0, false),
    bikeOnPile(0, 0, -0.35, 0, 0, 0, true),
    bikeOnPile(-0.15, 0.7, 0.05, 0.25, 0, 0.22, false),
    bikeOnPile(0.2, 1.0, -0.2, -0.3, 0.2, -0.3, true),
    bikeOnPile(-0.05, 1.45, 0.15, 0.35, -0.15, 0.12, false),
  ];
}

export const bikes = {
  id: 'bikes',
  kind: 'block',
  hitbox: { yMin: 0, yMax: 2.6, depth: 1.5 },
  build(width) {
    return merge(PILE ? bikePile() : stationWall(width));
  },
};

export const harborObstacles = { low: plank, high: umbrella, block: bikes };
