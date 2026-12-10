// תפאורת הטיילת (שלב 2): ריצוף בהיר, חוף וים מימין, כביש ושורת מלונות משמאל, סוכות מצילים על החוף,
// ויפו העתיקה באופק, שמתקרבת לאורך השלב. צהריים: שמש גבוהה ושמיים כחולים.
// הכל בצורות Low-poly שנבנות בקוד, בלי שמות ובלי לוגואים.
import * as THREE from 'three';
import { box, cyl, ball, cone, gable, merge, paint } from './kit.js';
import { buildPalm, buildBoat, makeSea, makeSky } from './harbor.js';

export const PROMENADE_COLORS = {
  sky: ['#3FA9E6', '#9ED6F2', '#E6F5FA'], // למעלה ← אופק
  fog: '#D3ECF5',
  sea: '#17B2C2',
  seaDeep: '#0B8BA3',
  tileA: '#EFE3CC',
  tileB: '#E4D3B4',
  wave: '#D98C5F',
  sand: '#F0D49C',
  sandWet: '#DDBB7E',
  road: '#5E6670',
  // תאורת צהריים: שמש גבוהה כמעט מעל הראש
  light: { hemi: ['#FFFFFF', '#D9B98A', 1.55], sun: ['#FFF8E8', 1.75], sunOffset: [-3, 14, 2] },
};

const EDGE_R = 6.0; // קצה הטיילת בצד הים
const EDGE_L = -7.6; // קצה הטיילת בצד הכביש
const SEA_X = 34; // קו המים

export function buildPromenadeChunk(length, variant, rnd) {
  const parts = [];
  const C = PROMENADE_COLORS;
  const width = EDGE_R - EDGE_L;
  const center = (EDGE_R + EDGE_L) / 2;

  // ריצוף: פסים לרוחב בשני גוונים, וגלים כתומים לאורך שני צדי הטיילת
  const tile = 1.5;
  for (let z = 0; z < length; z += tile) {
    const c = Math.floor(z / tile) % 2 === 0 ? C.tileA : C.tileB;
    parts.push(box(width, 0.1, tile, c, center, -0.1, -z - tile / 2));
  }
  for (const x0 of [EDGE_L + 0.9, EDGE_R - 1.4]) {
    for (let z = 0; z < length; z += 0.75) {
      const off = Math.sin((z / length) * Math.PI * 6) * 0.35;
      parts.push(box(0.32, 0.012, 0.8, C.wave, x0 + off, 0, -z - 0.375));
    }
  }
  // קווים עדינים בין הנתיבים
  for (const x of [-1.15, 1.15]) parts.push(box(0.05, 0.012, length, '#D8C7A6', x, 0, -length / 2));

  // מעקה לבן בצד הים, וירידה לחוף
  parts.push(box(0.35, 0.55, length, '#F4EFE6', EDGE_R + 0.15, -0.1, -length / 2));
  for (let z = 1; z < length; z += 3) parts.push(box(0.09, 0.6, 0.09, '#FFFFFF', EDGE_R + 0.15, 0.45, -z));
  parts.push(box(0.08, 0.07, length, '#FFFFFF', EDGE_R + 0.15, 1.02, -length / 2));
  // חול: מתחיל מעט מתחת לגובה הטיילת, ונהיה רטוב ליד המים
  parts.push(box(SEA_X - EDGE_R + 2, 0.1, length, C.sand, (EDGE_R + SEA_X) / 2 + 1, -0.75, -length / 2));
  parts.push(box(3, 0.1, length, C.sandWet, SEA_X - 0.5, -0.74, -length / 2));

  // שמשיות וכיסאות נוח על החול
  const umbCols = [['#FF6B35', '#FFFFFF'], ['#12A4B4', '#FFFFFF'], ['#FFC93C', '#FF6B35'], ['#E63946', '#FFF4E2']];
  for (let i = 0; i < 4; i++) {
    const z = -(length * (0.1 + i * 0.24) + rnd() * 3);
    const x = 10 + ((i + variant) % 3) * 6 + rnd() * 3;
    const cols = umbCols[(i + variant) % umbCols.length];
    parts.push(cyl(0.04, 0.04, 2.3, '#FFFFFF', 4, x, -0.7, z));
    const c = new THREE.ConeGeometry(1.3, 0.55, 8);
    c.translate(x, 1.65, z);
    parts.push(paint(c, cols[0]));
    parts.push(ball(0.07, cols[1], x, 1.95, z));
    for (const dz of [-0.8, 0.8]) {
      const chair = box(0.6, 0.12, 1.3, cols[1], x + 1.1, -0.55, z + dz);
      parts.push(chair);
      const back = box(0.6, 0.6, 0.1, cols[0], 0, 0, 0);
      back.rotateX(-0.6);
      back.translate(x + 1.1, -0.45, z + dz - 0.6);
      parts.push(back);
    }
  }
  // סוכת מציל על עמודים, עם גג משולש ודגל
  if (variant !== 2) {
    const hz = -length * (variant === 1 ? 0.3 : 0.65);
    const hx = 21;
    for (const dx of [-1.1, 1.1]) for (const dz of [-1.1, 1.1]) parts.push(box(0.16, 2.6, 0.16, '#E9E1D2', hx + dx, -0.7, hz + dz));
    parts.push(box(2.8, 0.15, 2.8, '#C9B28A', hx, 1.9, hz));
    parts.push(box(2.5, 1.5, 2.5, '#FFFFFF', hx, 2.05, hz));
    parts.push(box(2.55, 0.35, 2.55, '#E63946', hx, 2.8, hz));
    parts.push(box(0.08, 0.9, 2.52, '#5EC3DA', hx - 1.27, 2.35, hz)); // חלון לכיוון הטיילת
    parts.push(gable(3.2, 1.0, 3.2, '#E63946', hx, 3.55, hz));
    parts.push(box(0.6, 0.1, 1.6, '#8A5A33', hx - 1.7, -0.6, hz)); // מדרגות
    parts.push(cyl(0.04, 0.04, 2.4, '#FFFFFF', 4, hx + 1.4, 3.5, hz + 1.4));
    parts.push(box(0.05, 0.5, 0.8, variant === 0 ? '#E63946' : '#2E9E5B', hx + 1.4, 5.4, hz + 1.8)); // דגל: אדום / ירוק
  }
  // סירה או גלשן ים במים
  if (variant % 2 === 1) parts.push(...buildBoat(SEA_X + 12 + rnd() * 10, -length * 0.5, rnd));

  // דקלים, ספסלים ופנסים בצד הכביש של הטיילת
  for (const z of [length * 0.18 + variant * 2, length * 0.68]) parts.push(...buildPalm(EDGE_L + 0.6, -z));
  for (let z = 10; z < length; z += 22) {
    parts.push(cyl(0.07, 0.09, 4.6, '#F4EFE6', 6, EDGE_L + 0.4, 0, -z));
    parts.push(ball(0.28, '#FFF6D8', EDGE_L + 0.4, 4.8, -z));
  }
  if (variant % 2 === 0) {
    const bz = -length * 0.42;
    parts.push(box(0.5, 0.45, 1.8, '#3D6BC8', EDGE_L + 1.2, 0, bz));
    parts.push(box(0.12, 0.5, 1.8, '#3D6BC8', EDGE_L + 0.98, 0.45, bz));
  }
  // כיוסק קטן של מיץ / גלידה בצד הכביש (לא בכל מקטע)
  if (variant === 3) {
    const kz = -length * 0.45;
    parts.push(box(2.2, 2.2, 2.6, '#FFFFFF', EDGE_L - 1.0, 0, kz));
    parts.push(box(2.6, 0.25, 3.0, '#FF6B35', EDGE_L - 1.0, 2.2, kz));
    parts.push(box(0.1, 0.9, 1.8, '#9FD3DD', EDGE_L + 0.12, 1.0, kz));
  }

  // כביש עם קווים מקווקווים, ומדרכה מעבר לו
  parts.push(box(10, 0.1, length, C.road, EDGE_L - 5, -0.12, -length / 2));
  for (let z = 1; z < length; z += 6) parts.push(box(0.15, 0.012, 2.6, '#F4EFE6', EDGE_L - 5, -0.02, -z - 1.3));
  parts.push(box(4, 0.16, length, '#D9D2C5', EDGE_L - 12, -0.1, -length / 2));

  // שורת המלונות: בניינים גבוהים עם מרפסות, בגוונים בהירים
  const hotelCols = ['#F6EEE0', '#E9F0F2', '#F2E2D0', '#E6EBF3', '#FFF4E2'];
  const glass = ['#9FD3DD', '#A9C9E8', '#8CC7CF'];
  let z = 2 + variant * 3;
  let i = 0;
  while (z < length) {
    const w = 11 + ((variant + i) % 3) * 3; // לאורך המסלול
    const h = 22 + ((variant * 7 + i * 11) % 4) * 7;
    const d = 12;
    const hx = EDGE_L - 14 - d / 2;
    const col = hotelCols[(variant + i) % hotelCols.length];
    const zc = -z - w / 2;
    parts.push(box(d, h, w, col, hx, 0, zc));
    // מרפסות: פסים בולטים לכל קומה, וחלונות כהים
    for (let y = 3; y < h - 1; y += 3) {
      parts.push(box(0.6, 0.18, w + 0.2, '#FFFFFF', hx + d / 2 + 0.3, y, zc));
      parts.push(box(0.08, 1.6, w - 1, glass[(i + variant) % glass.length], hx + d / 2 + 0.03, y + 0.4, zc));
    }
    parts.push(box(d + 0.4, 0.6, w + 0.4, '#D9D2C5', hx, h, zc)); // גג
    z += w + 3 + ((i * 5) % 4);
    i++;
  }
  return merge(parts);
}

export function buildPromenadeSea() {
  return makeSea(PROMENADE_COLORS.sea, PROMENADE_COLORS.seaDeep, SEA_X);
}

export function buildPromenadeSky() {
  // שמש צהריים גבוהה, מעט מאחור
  return makeSky(PROMENADE_COLORS.sky, [-60, 380, -150], '#FFF7D6');
}

// יפו העתיקה באופק: גבעה עם בתי אבן, מגדל השעון ומגדל הפעמונים של הכנסייה, והנמל למרגלותיה
export function buildJaffaSkyline() {
  const parts = [];
  const stone = ['#E8D2A8', '#E1C595', '#EBD9B6', '#D9BC88'];
  // הגבעה
  const hill = new THREE.SphereGeometry(40, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  hill.scale(1.4, 0.42, 0.6);
  parts.push(paint(hill, '#C9B07C'));
  // בתים מדורגים על הגבעה
  for (let i = 0; i < 26; i++) {
    const x = -44 + i * 3.4 + ((i * 7) % 3);
    const t = 1 - Math.min(1, Math.abs(x) / 56);
    const base = 16.8 * Math.sqrt(Math.max(0, 1 - (x / 56) ** 2)) - 2;
    const h = 4 + ((i * 13) % 5);
    parts.push(box(3.2, h, 4, stone[i % stone.length], x, base - 1, 6 + (i % 3)));
    if (i % 4 === 1) parts.push(ball(1.3, stone[(i + 1) % 4], x, base + h - 0.6, 6 + (i % 3))); // כיפה
    if (t < 0) continue;
  }
  // מגדל הפעמונים של הכנסייה בראש הגבעה
  parts.push(box(4, 16, 4, '#D8B985', 8, 12, 4));
  parts.push(box(4.6, 1.2, 4.6, '#C9A46E', 8, 27.5, 4));
  parts.push(cone(2.6, 5, '#C9A46E', 4, 8, 28.5, 4));
  // מגדל השעון למרגלות הגבעה
  parts.push(box(2.6, 12, 2.6, '#E1C595', -26, 0, 12));
  parts.push(box(2, 2, 0.2, '#FFFFFF', -26, 8.5, 13.4));
  parts.push(cone(1.9, 3, '#D9BC88', 4, -26, 12, 12));
  // מגדלור קטן ושובר גלים בנמל יפו
  parts.push(cyl(0.9, 1.1, 10, '#FFFFFF', 8, 46, -1, 10));
  parts.push(cyl(1.0, 1.0, 1.6, '#E63946', 8, 46, 9, 10));
  parts.push(box(30, 1.4, 2, '#BFB4A0', 34, -1, 14));
  const geo = merge(parts);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.88 });
  return new THREE.Mesh(geo, mat);
}

// ארטיק קרח: הפריט לאיסוף בטיילת. כמו הסמל במונה: גוף כתום עם קצה עליון מעוגל, כיפה אדומה,
// פס ברק בהיר בצד, ומקל עץ
export function buildPopsicle() {
  const parts = [];
  const w = 0.36;
  const d = 0.12;
  const r = w / 2;
  parts.push(box(0.1, 0.26, 0.06, '#E2C08D', 0, -0.5, 0)); // מקל
  parts.push(box(w, 0.3, d, '#FF6B35', 0, -0.26, 0)); // גוף כתום
  // קצה עליון מעוגל: חצי גליל (הקשת של הסמל), עם פס כתום בתחתית הכיפה האדומה
  const arch = (color, y0, rr, dd) => {
    const g = new THREE.CylinderGeometry(rr, rr, dd, 14, 1, false, -Math.PI / 2, Math.PI);
    g.rotateX(-Math.PI / 2); // הקשת כלפי מעלה
    g.translate(0, y0, 0);
    return paint(g, color);
  };
  parts.push(box(w, 0.08, d, '#E63946', 0, 0.04, 0)); // הכיפה האדומה יורדת מעט מתחת לקשת
  parts.push(arch('#E63946', 0.12, r, d));
  // פס ברק בהיר, משני הצדדים
  for (const z of [d / 2 + 0.003, -d / 2 - 0.003]) parts.push(box(0.05, 0.2, 0.01, '#FFD3B8', -0.09, -0.2, z));
  return merge(parts);
}
