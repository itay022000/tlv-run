// תפאורת פלורנטין (שלב 7, שלב אחרון): לילה. רחוב צר עם קירות גרפיטי בשני הצדדים, ברים עם דלתות מוארות ושלטי ניאון,
// פנסי רחוב כתומים, שרשראות נורות מעל הרחוב, ואורות המגדלים ברקע.
// הכל בצורות Low-poly שנבנות בקוד, בלי שמות, בלי טקסט ובלי לוגואים. ניאון ונורות זוהרים בעצמם (mergeLit).
import * as THREE from 'three';
import { box, cyl, ball, rod, merge, mesh, paint, mergeLit } from './kit.js';
import { buildPerson, SKINS, HAIRS } from './people.js';
import { makeSky } from './harbor.js';

export const FLORENTIN_COLORS = {
  sky: ['#070B1A', '#121A33', '#2A2547'],
  fog: '#191D33',
  ground: '#1A1C26',
  // לילה: אור כללי כחול-כהה וחלש, ו"ירח" חלש. הניאונים והפנסים זוהרים בעצמם
  light: { hemi: ['#8A9AD0', '#4A3C5A', 1.9], sun: ['#C4D2F4', 0.65], sunOffset: [-3, 12, 4] },
};

export const NEON = ['#FF3D8B', '#19E3D6', '#FFC93C', '#FF6B35', '#9B7BFF', '#7CFF6B'];

export const WALL_X = 5.9; // קירות הבניינים (הרחוב צר)
const ROAD_X = 3.9; // שפת הכביש (המדרכה מעבר לה)

// ---------- שלטי ניאון: צורות פשוטות בלי טקסט ----------
function neonSign(glow, halo, kind, x, y, z, side, c) {
  const t = 0.05;
  const fx = x - side * 0.08; // מעט לפני הקיר
  if (kind === 0) {
    // כוס קוקטייל: משולש וקנה
    glow.push(rod([fx, y + 0.5, z - 0.45], [fx, y + 0.5, z + 0.45], t, c, 4), rod([fx, y + 0.5, z - 0.45], [fx, y, z], t, c, 4), rod([fx, y + 0.5, z + 0.45], [fx, y, z], t, c, 4));
    glow.push(rod([fx, y, z], [fx, y - 0.4, z], t, c, 4), rod([fx, y - 0.4, z - 0.25], [fx, y - 0.4, z + 0.25], t, c, 4));
  } else if (kind === 1) {
    // כוכב: שלושה קווים חוצים
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      glow.push(rod([fx, y + Math.sin(a) * 0.5, z + Math.cos(a) * 0.5], [fx, y - Math.sin(a) * 0.5, z - Math.cos(a) * 0.5], t, c, 4));
    }
  } else if (kind === 2) {
    // גל: זיגזג
    for (let k = 0; k < 5; k++) glow.push(rod([fx, y + (k % 2 ? 0.25 : -0.25), z - 0.6 + k * 0.3], [fx, y + (k % 2 ? -0.25 : 0.25), z - 0.3 + k * 0.3], t, c, 4));
  } else {
    // עיגול עם נקודה
    let prev = null;
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const p = [fx, y + Math.sin(a) * 0.45, z + Math.cos(a) * 0.45];
      if (prev) glow.push(rod(prev, p, t, c, 4));
      prev = p;
    }
    glow.push(ball(0.1, c, fx, y, z));
  }
  halo.push(box(0.04, 1.5, 1.6, c, x - side * 0.05, y - 0.75, z));
}

// בר: חזית כהה, דלת פתוחה עם אור חם, חלון מואר עם צלליות, ושלט ניאון. side: 1 = הצד הימני
function barFront(solid, glow, halo, side, zc, w, k) {
  const x = side * WALL_X;
  const c = NEON[k % NEON.length];
  solid.push(box(0.2, 3.2, w - 0.1, ['#2A2232', '#1F2A33', '#33242A'][k % 3], x - side * 0.05, 0, zc));
  solid.push(box(0.28, 0.3, w, '#14161E', x - side * 0.1, 3.2, zc));
  const dz = zc + w * 0.25;
  glow.push(box(0.05, 2.2, 1.1, '#FFB35A', x - side * 0.17, 0, dz));
  lightPool(halo, x - side * 0.9, dz, 1.2, '#FFB35A', 0.03);
  halo.push( box(0.05, 2.4, 1.6, '#FFB35A', x - side * 0.2, 0, dz));
  const wz = zc - w * 0.2;
  glow.push(box(0.05, 1.1, 1.6, c === '#FFC93C' ? '#FF8FB1' : '#FFD08A', x - side * 0.17, 1.0, wz));
  for (let i = 0; i < 3; i++) solid.push(box(0.06, 0.55 + (i % 2) * 0.2, 0.22, '#14161E', x - side * 0.2, 1.0, wz - 0.5 + i * 0.5));
  neonSign(glow, halo, k % 4, x, 2.6, wz, side, c);
}

// כתם אור על הרצפה: שלוש טבעות חופפות, כך שהמרכז בהיר והשוליים רכים
export function lightPool(halo, x, z, r, color, y = 0.02) {
  const c = new THREE.Color(color);
  // הטבעת החיצונית חלשה מאוד, כך שהשוליים נמסים ברצפה
  for (const [k, rr, f] of [[0, 1, 0.35], [1, 0.68, 0.6], [2, 0.38, 1]]) {
    halo.push(cyl(r * rr, r * rr, 0.01, '#' + c.clone().multiplyScalar(f).getHexString(), 18, x, y + k * 0.004, z));
  }
}

// ---------- מקטע רחוב ----------
export function buildFlorentinChunk(length, variant) {
  const solid = [];
  const glow = [];
  const halo = [];
  // כביש, קווים דהויים ושפות מדרכה
  solid.push(box(ROAD_X * 2, 0.1, length, '#262833', 0, -0.1, -length / 2));
  for (let z = 2; z < length; z += 6) for (const x of [-1.15, 1.15]) solid.push(box(0.1, 0.012, 2.4, '#4A4C58', x, 0, -z));
  for (const s of [-1, 1]) {
    solid.push(box(0.2, 0.18, length, '#4A4D58', s * (ROAD_X + 0.1), -0.05, -length / 2));
    solid.push(box(WALL_X - ROAD_X - 0.2, 0.16, length, '#33353F', s * (ROAD_X + (WALL_X - ROAD_X) / 2 + 0.1), -0.05, -length / 2));
  }
  // בניינים בשני הצדדים: קומת רחוב עם גרפיטי וברים, ומעליה קומות עם מרפסות, מזגנים וחלונות (חלק מוארים)
  for (const s of [-1, 1]) {
    let z = (variant * 3 + (s > 0 ? 4 : 0)) % 7;
    let k = variant * 5 + (s > 0 ? 2 : 0);
    while (z < length - 1) {
      const w = Math.min(7 + ((k * 3) % 4), length - z);
      const zc = -z - w / 2;
      const h = 9 + ((k * 7) % 3) * 3;
      const wall = ['#3B3646', '#2F3A44', '#463A3A', '#363C4C'][k % 4];
      solid.push(box(1.2, h, w - 0.1, wall, s * (WALL_X + 0.6), 0, zc));
      for (let f = 1; f * 3 + 0.4 < h - 1; f++) {
        const y = f * 3 + 0.4;
        solid.push(box(0.9, 0.12, w * 0.55, '#262833', s * (WALL_X - 0.4), y - 0.4, zc + w * 0.1));
        solid.push(box(0.06, 0.8, w * 0.55, '#5A5E6A', s * (WALL_X - 0.82), y - 0.28, zc + w * 0.1));
        for (let i = 0; i < 2; i++) {
          const lit = (k + f + i) % 3 === 0;
          const wz = zc - w * 0.3 + i * w * 0.6;
          (lit ? glow : solid).push(box(0.05, 1.3, 1.0, lit ? ['#FFD08A', '#FFB35A', '#BFD8FF'][(k + i) % 3] : '#1E2028', s * (WALL_X - 0.02), y, wz));
        }
        if ((k + f) % 4 === 1) solid.push(box(0.5, 0.45, 0.7, '#9AA0AA', s * (WALL_X - 0.28), y - 0.3, zc - w * 0.35));
      }
      if ((k + variant) % 3 === 0) {
        barFront(solid, glow, halo, s, zc, w, k);
      } else {
        solid.push(box(0.18, 3.2, w - 0.1, '#2C2E38', s * (WALL_X - 0.02), 0, zc));
        // גרפיטי: צורות וכתמים צבעוניים, ו"בועות" מעליהם
        const G = ['#E05A9A', '#3FC7C0', '#E8B83A', '#E0703A', '#8E78E0', '#6FD86A', '#FFFFFF'];
        for (let i = 0; i < 7; i++) {
          const gw = 0.6 + ((k + i) % 3) * 0.5;
          const gh = 0.4 + ((k * 2 + i) % 4) * 0.35;
          solid.push(box(0.04, gh, gw, G[(k + i * 3) % G.length], s * (WALL_X - 0.12), 0.3 + ((i * 5) % 4) * 0.55, zc - w / 2 + 0.6 + (i * (w - 1.2)) / 6));
        }
        for (let i = 0; i < 3; i++) solid.push(ball(0.28, G[(k + i) % G.length], s * (WALL_X - 0.14), 2.3 + (i % 2) * 0.3, zc - w * 0.3 + i * w * 0.3));
        if (w > 7.5) solid.push(box(0.06, 2.4, 2.0, '#6A6E78', s * (WALL_X - 0.1), 0, zc + w * 0.3)); // תריס חנות סגור
      }
      z += w;
      k++;
    }
    // פנסי רחוב כתומים, עם הילה על המדרכה והכביש
    for (let lz = 6 + variant * 4 + (s > 0 ? 11 : 0); lz < length; lz += 22) {
      const x = s * (WALL_X - 0.5);
      solid.push(cyl(0.07, 0.09, 4.8, '#1E2028', 6, x, 0, -lz), box(1.1, 0.08, 0.12, '#1E2028', x - s * 0.5, 4.75, -lz));
      glow.push(box(0.4, 0.12, 0.28, '#FFB35A', x - s * 0.95, 4.6, -lz));
      lightPool(halo, x - s * 1.3, -lz, 2.4, '#FFB066');
    }
  }
  // שרשראות נורות גבוהות מעל הרחוב, בין הבניינים (גבוה מעל הרץ, לא מכשול)
  for (let i = 0; i < 2; i++) {
    const z = -((10 + variant * 6 + i * 22) % length);
    const n = 14;
    let prev = null;
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      const p = [-WALL_X + 0.3 + (2 * WALL_X - 0.6) * t, 6.2 - Math.sin(Math.PI * t) * 1.1, z - 1.5 * Math.sin(Math.PI * t)];
      if (prev) solid.push(rod(prev, p, 0.012, '#14161E', 4));
      glow.push(ball(0.09, NEON[(j + i + variant) % NEON.length], p[0], p[1] - 0.1, p[2]));
      prev = p;
    }
  }
  // חוטי חשמל
  for (const s of [-1, 1]) solid.push(rod([s * (WALL_X - 0.3), 7.4, 0], [s * (WALL_X - 0.3), 7.1, -length], 0.015, '#14161E', 4));
  return mergeLit(solid, glow, halo);
}

export function buildFlorentinGround() {
  const g = new THREE.PlaneGeometry(220, 260, 1, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, -0.3, 0);
  return paint(g, FLORENTIN_COLORS.ground);
}

// שמיים: לילה כחול-כהה, ירח וכוכבים
export function buildFlorentinSky() {
  const sky = makeSky(FLORENTIN_COLORS.sky, [-70, 150, -320], '#F2EEDC');
  const pts = [];
  for (let i = 0; i < 160; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const y = 0.25 + ((i * 0.618) % 1) * 0.7;
    const r = Math.sqrt(1 - y * y) * 430;
    pts.push(Math.cos(a) * r, y * 430, Math.sin(a) * r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  sky.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#FFFFFF', size: 1.6, sizeAttenuation: false, fog: false })));
  return sky;
}

// באופק: מגדלי תל אביב עם חלונות מוארים ונורה אדומה על הגג
export function buildFlorentinSkyline() {
  const parts = [];
  const lights = [];
  for (let i = 0; i < 9; i++) {
    const x = -64 + i * 16;
    if (Math.abs(x) < 6) continue;
    const h = 45 + ((i * 13) % 4) * 14;
    const z = -((i * 7) % 3) * 12;
    parts.push(box(9, h, 9, '#141A2E', x, -2, z));
    for (let y = 4; y < h - 3; y += 3.5) {
      for (let k = -1; k <= 1; k++) if ((Math.floor(y) + k * 3 + i) % 4) lights.push(box(1.6, 0.9, 0.05, (i + k) % 3 ? '#FFE3A0' : '#CFE2FF', x + k * 2.6, y - 2, z + 4.55));
    }
    lights.push(ball(0.5, '#FF3D3D', x, h - 1.5, z));
  }
  const basic = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  return new THREE.Mesh(mergeLit(parts, lights), [basic, basic, basic]);
}

// הפריט: כוס בירה עם קצף. הבירה זוהרת קלות, כדי שתיראה טוב בלילה
export function buildBeer() {
  const solid = [];
  const glow = [];
  glow.push(cyl(0.19, 0.15, 0.46, '#FFB52E', 10, 0, -0.42, 0));
  glow.push(cyl(0.21, 0.2, 0.12, '#FFF6E2', 10, 0, 0.03, 0), ball(0.1, '#FFF6E2', 0.08, 0.15, 0.04), ball(0.09, '#FFF6E2', -0.08, 0.14, -0.03));
  solid.push(box(0.05, 0.26, 0.16, '#FFE3A0', 0.22, -0.3, 0));
  solid.push(box(0.12, 0.05, 0.16, '#FFE3A0', 0.17, -0.06, 0), box(0.12, 0.05, 0.16, '#FFE3A0', 0.17, -0.32, 0));
  const g = mergeLit(solid, glow);
  g.translate(0, 0.12, 0);
  return g;
}

// ---------- מבלים ----------
const OUTFITS = [
  { shirt: '#19E3D6', pants: '#7FA6D8', hat: 'cap', capColor: '#1B2333' },
  { shirt: '#FF3D8B', pants: '#1E1F26', glitter: true },
  { shirt: '#FFC93C', pants: '#3A4556' },
  { shirt: '#9B7BFF', pants: '#7FA6D8', glitter: true },
  { shirt: '#1E1F26', pants: '#7FA6D8', hat: 'cap', capColor: '#FF6B35' },
  { shirt: '#FFFFFF', pants: '#2E3A59' },
];

// מבלה אחד: בגדים צבעוניים, נצנצים או ג'ינס קרוע. beer: בקבוק ביד ימין
export function buildPartyPerson(variant, i, beer = false) {
  const o = OUTFITS[(variant * 2 + i) % OUTFITS.length];
  const skin = SKINS[(variant + i * 2) % SKINS.length];
  const p = buildPerson({
    skin,
    hair: HAIRS[(variant * 3 + i) % HAIRS.length],
    shoes: '#FFFFFF',
    height: 1.68 + ((variant + i) % 3) * 0.07,
    ...o,
  });
  const { person, arms } = p.userData.person;
  const extra = [];
  if (o.glitter) {
    for (let k = 0; k < 10; k++) extra.push(box(0.04, 0.04, 0.02, k % 2 ? '#FFE9A8' : '#FFFFFF', -0.17 + (k % 5) * 0.085, 1.0 + Math.floor(k / 5) * 0.22 + (k % 2) * 0.08, 0.13));
  }
  if (o.pants === '#7FA6D8') {
    for (const x of [-0.1, 0.1]) extra.push(box(0.1, 0.07, 0.02, skin, x, 0.42, 0.095)); // ג'ינס קרוע
  }
  if (extra.length) person.add(mesh(merge(extra)));
  if (beer) {
    arms[1].add(mesh(merge([cyl(0.045, 0.05, 0.2, '#3E7A3A', 6, 0, -0.8, 0.02), cyl(0.02, 0.03, 0.08, '#3E7A3A', 5, 0, -0.6, 0.02), box(0.07, 0.06, 0.01, '#FFC93C', 0, -0.74, 0.07)])));
  }
  return p;
}

// חבורה: size מבלים כתף אל כתף ברוחב נתיב אחד, ידיים על הכתפיים. אחד מרים בקבוק בירה
export function buildPartyGroup(size, variant = 0) {
  const root = new THREE.Group();
  const members = [];
  const span = 1.5;
  for (let i = 0; i < size; i++) {
    const raise = i === (variant % size);
    const p = buildPartyPerson(variant, i, raise);
    p.position.x = size === 1 ? 0 : -span / 2 + (span * i) / (size - 1);
    root.add(p);
    members.push({ p, raise, side: i < size / 2 ? -1 : 1, first: i === 0, last: i === size - 1 });
  }
  root.userData = { members, size };
  return root;
}

// הליכה איטית, התנדנדות משותפת מצד לצד (כמו בשירה), ידיים על הכתפיים של השכנים
export function animatePartyGroup(root, time, walking = true) {
  const { members } = root.userData;
  const sway = Math.sin(time * 2.6) * 0.12;
  for (const m of members) {
    const { person, legs, arms } = m.p.userData.person;
    const ph = time * 5.2 + (m.side > 0 ? Math.PI : 0);
    const a = walking ? Math.sin(ph) * 0.35 : 0;
    legs[0].rotation.x = a;
    legs[1].rotation.x = -a;
    person.rotation.z = sway;
    person.position.y = walking ? Math.abs(Math.cos(ph)) * 0.03 : 0;
    arms[0].rotation.set(-0.25, 0, m.first ? 0.15 : -1.25);
    if (m.raise) arms[1].rotation.set(-0.2, 0, 2.7 + Math.sin(time * 4) * 0.15);
    else arms[1].rotation.set(-0.25, 0, m.last ? -0.15 : 1.25);
  }
}

// מבלים שעומדים מחוץ לברים (קישוט, על המדרכה): מחזיקים בירה ומדברים
export function buildBarCrowd(j) {
  const root = new THREE.Group();
  const n = 1 + (j % 2);
  for (let i = 0; i < n; i++) {
    const p = buildPartyPerson(j + 3, i, true);
    p.position.set(0, 0, (i - (n - 1) / 2) * 0.8);
    p.userData.face = i ? -0.9 : 0.9;
    root.add(p);
  }
  return root;
}
export function animateBarCrowd(root, { time, i, side }) {
  root.children.forEach((p, k) => {
    // פונים זה לזה ומעט אל הרחוב
    p.rotation.y = -side * Math.PI / 2 + (root.children.length > 1 ? p.userData.face : 0.4 * side);
    const { arms } = p.userData.person;
    arms[1].rotation.set(-1.0 + Math.sin(time * 1.3 + i + k) * 0.25, 0, 0.2);
    arms[0].rotation.set(0, 0, -0.1 + Math.sin(time * 2 + k) * 0.1);
  });
}

// ---------- קו הסיום: גרסה משודרגת וצבעונית של שער הסיום הרגיל ----------
// אותה צורה: שני עמודים, קורה עליונה עם משבצות ופס משבצות על הרצפה. אבל הכל זוהר: טבעות ניאון בצבעים,
// משבצות צבעוניות זוהרות, נורות לאורך הקורה (כמו שלט של תיאטרון) ושרשרת נורות שמשתלשלת מתחתיה
export function buildNeonFinish() {
  const solid = [];
  const glow = [];
  const halo = [];
  const W = 4.5;
  const top = 4.6;
  const COLS = ['#FF6B35', '#19E3D6', '#FFC93C', '#FF3D8B', '#9B7BFF', '#7CFF6B'];
  for (const x of [-W, W]) {
    solid.push(cyl(0.22, 0.24, 5.2, '#1B2333', 6, x, 0, 0));
    for (let k = 0; k < 6; k++) {
      const c = COLS[k % COLS.length];
      glow.push(cyl(0.245, 0.245, 0.32, c, 6, x, 0.4 + k * 0.74, 0));
      halo.push(cyl(0.45, 0.45, 0.5, c, 6, x, 0.3 + k * 0.74, 0));
    }
  }
  solid.push(box(2 * W + 0.9, 1.3, 0.3, '#1B2333', 0, top, 0));
  const n = 13;
  const cw = (2 * W) / n;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < n; c++) {
      const col = (r + c) % 2 ? '#FFFFFF' : COLS[(c + r) % COLS.length];
      glow.push(box(cw - 0.06, 0.42, 0.05, col, -W + cw / 2 + c * cw, top + 0.2 + r * 0.46, 0.16));
    }
  }
  halo.push(box(2 * W + 1.6, 2.0, 0.05, '#FF3D8B', 0, top - 0.35, 0.05));
  for (let c = 0; c <= 26; c++) {
    const x = -W - 0.35 + c * ((2 * W + 0.7) / 26);
    for (const y of [top + 0.06, top + 1.24]) glow.push(ball(0.06, c % 2 ? '#FFE9A8' : '#FFFFFF', x, y, 0.17));
  }
  const m = 20;
  let prev = null;
  for (let i = 0; i <= m; i++) {
    const t = i / m;
    const p = [-W + 2 * W * t, top - 0.05 - Math.sin(Math.PI * t) * 0.8, 0.1];
    if (prev) solid.push(rod(prev, p, 0.012, '#1B2333', 4));
    glow.push(ball(0.08, COLS[i % COLS.length], p[0], p[1] - 0.09, p[2]));
    prev = p;
  }
  const cols = 10;
  const w = (2 * W - 0.2) / cols;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      const col = (r + c) % 2 ? '#FFFFFF' : COLS[(c + r * 3) % COLS.length];
      glow.push(box(w, 0.025, 0.55, col, -W + 0.1 + w / 2 + c * w, 0.0, -r * 0.55));
    }
  }
  halo.push(box(2 * W, 0.02, 2.2, '#FFC93C', 0, 0.01, -0.3));
  return mergeLit(solid, glow, halo);
}
