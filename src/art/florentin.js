// תפאורת פלורנטין (שלב 7, שלב אחרון): לילה. קירות גרפיטי, ברים עם ניאונים, תאורת רחוב כתומה ואורות המגדלים ברקע.
// הכל בצורות Low-poly שנבנות בקוד, בלי שמות, בלי טקסט ובלי לוגואים.
import * as THREE from 'three';
import { box, cyl, ball, rod, merge, mesh, paint } from './kit.js';
import { buildPerson, SKINS, HAIRS } from './people.js';

export const FLORENTIN_COLORS = {
  sky: ['#0B1022', '#18203A', '#2A2547'],
  fog: '#1A1F35',
  // לילה: אור כללי כחול-כהה וחלש, ו"ירח" חלש. הניאונים והפנסים זוהרים בעצמם
  light: { hemi: ['#7C8CC0', '#3A2E48', 1.6], sun: ['#B4C4F0', 0.55], sunOffset: [-3, 12, 4] },
};

export const NEON = ['#FF3D8B', '#19E3D6', '#FFC93C', '#FF6B35', '#9B7BFF', '#7CFF6B'];

// ---------- חומרים זוהרים ----------
// ניאון: לא מושפע מהאור בסצנה (זוהר בעצמו)
let glowMat = null;
export function glowMaterial() {
  if (!glowMat) glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  return glowMat;
}
// הילה רכה סביב ניאון: שקופה ומוסיפה אור
let haloMat = null;
export function haloMaterial() {
  if (!haloMat) {
    haloMat = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false,
    });
  }
  return haloMat;
}
export const glowMesh = (geo) => new THREE.Mesh(geo, glowMaterial());
export const haloMesh = (geo) => new THREE.Mesh(geo, haloMaterial());

// צינור ניאון לאורך קשת (חצי עיגול) בגובה y0, ברדיוס r
function arcTube(parts, r, y0, color, thick = 0.07, seg = 18, z = 0) {
  let prev = null;
  for (let i = 0; i <= seg; i++) {
    const a = Math.PI * (i / seg);
    const p = [Math.cos(a) * r, y0 + Math.sin(a) * r, z];
    if (prev) parts.push(rod(prev, p, thick, color, 5));
    prev = p;
  }
}

// ---------- חבורת מבלים ----------
const OUTFITS = [
  { shirt: '#19E3D6', pants: '#7FA6D8', hat: 'cap', capColor: '#1B2333' },
  { shirt: '#FF3D8B', pants: '#1E1F26', glitter: true },
  { shirt: '#FFC93C', pants: '#3A4556' },
  { shirt: '#9B7BFF', pants: '#7FA6D8', glitter: true },
  { shirt: '#1E1F26', pants: '#7FA6D8', hat: 'cap', capColor: '#FF6B35' },
  { shirt: '#FFFFFF', pants: '#2E3A59' },
];

// size: 2-4 מבלים, כתף אל כתף ברוחב נתיב אחד, ידיים על הכתפיים. אחד מרים בקבוק בירה
export function buildPartyGroup(size, variant = 0) {
  const root = new THREE.Group();
  const members = [];
  const span = 1.5; // רוחב החבורה (בערך רוחב נתיב)
  for (let i = 0; i < size; i++) {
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
      // נצנצים על החולצה
      for (let k = 0; k < 10; k++) extra.push(box(0.04, 0.04, 0.02, k % 2 ? '#FFE9A8' : '#FFFFFF', -0.17 + (k % 5) * 0.085, 1.0 + Math.floor(k / 5) * 0.22 + (k % 2) * 0.08, 0.13));
    }
    if (o.pants === '#7FA6D8') {
      // ג'ינס קרוע: חורים בברכיים
      for (const x of [-0.1, 0.1]) extra.push(box(0.1, 0.07, 0.02, skin, x, 0.42, 0.095));
    }
    if (extra.length) person.add(mesh(merge(extra)));
    const x = size === 1 ? 0 : -span / 2 + (span * i) / (size - 1);
    p.position.x = x;
    const raise = i === (variant % size);
    if (raise) {
      // בקבוק בירה ביד מורמת
      const bottle = mesh(merge([cyl(0.045, 0.05, 0.2, '#3E7A3A', 6, 0, -0.8, 0.02), cyl(0.02, 0.03, 0.08, '#3E7A3A', 5, 0, -0.6, 0.02), box(0.07, 0.06, 0.01, '#FFC93C', 0, -0.74, 0.07)]));
      arms[1].add(bottle);
    }
    root.add(p);
    members.push({ p, raise, side: i < size / 2 ? -1 : 1, first: i === 0, last: i === size - 1 });
  }
  root.userData = { members, size };
  return root;
}

// הליכה איטית לקראת הרץ, התנדנדות משותפת מצד לצד (כמו בשירה), ידיים על הכתפיים של השכנים
export function animatePartyGroup(root, time) {
  const { members } = root.userData;
  const sway = Math.sin(time * 2.6) * 0.12;
  for (const m of members) {
    const { person, legs, arms } = m.p.userData.person;
    const ph = time * 5.2 + (m.side > 0 ? Math.PI : 0);
    legs[0].rotation.x = Math.sin(ph) * 0.35;
    legs[1].rotation.x = -Math.sin(ph) * 0.35;
    person.rotation.z = sway;
    person.position.y = Math.abs(Math.cos(ph)) * 0.03;
    // ידיים על הכתפיים: יד שמאל על השכן משמאל, יד ימין על השכן מימין (אלא אם מרים בירה)
    arms[0].rotation.set(-0.25, 0, m.first ? 0.15 : -1.25);
    if (m.raise) arms[1].rotation.set(-0.2, 0, 2.7 + Math.sin(time * 4) * 0.15);
    else arms[1].rotation.set(-0.25, 0, m.last ? -0.15 : 1.25);
  }
}

// ---------- קו הסיום: שער ניאון ----------
export function buildNeonFinish() {
  const root = new THREE.Group();
  const solid = [];
  const glow = [];
  const halo = [];
  const W = 4.6;
  // עמודים כהים ובסיסים
  for (const x of [-W, W]) {
    solid.push(box(0.5, 0.4, 0.5, '#2A2F3E', x, 0, 0), box(0.3, 5.4, 0.3, '#1B2333', x, 0.4, 0));
    // פסי ניאון לאורך העמודים
    glow.push(box(0.06, 5.0, 0.06, '#19E3D6', x - Math.sign(x) * 0.17, 0.6, 0.16));
    halo.push(box(0.5, 5.2, 0.05, '#19E3D6', x - Math.sign(x) * 0.17, 0.5, 0.2));
  }
  // שלוש קשתות ניאון: כתום, טורקיז, זהב
  arcTube(glow, W, 5.4, '#FF6B35', 0.09);
  arcTube(glow, W - 0.35, 5.4, '#19E3D6', 0.07);
  arcTube(glow, W - 0.7, 5.4, '#FFC93C', 0.07);
  // הילה רחבה מאחורי הקשתות
  for (let i = 0; i < 3; i++) arcTube(halo, W - 0.35, 5.4, ['#FF6B35', '#19E3D6', '#FFC93C'][i], 0.35 - i * 0.08, 18, -0.05 * i);
  // קורה עליונה עם משבצות זוהרות
  solid.push(box(2 * W + 0.4, 0.6, 0.3, '#1B2333', 0, 5.1, 0));
  for (let c = 0; c < 14; c++) glow.push(box(0.6, 0.25, 0.05, c % 2 ? '#FFFFFF' : '#FF3D8B', -W + 0.35 + c * 0.66, 5.27, 0.17));
  // שרשראות נורות צבעוניות שמשתלשלות בין העמודים
  for (let k = 0; k < 2; k++) {
    const y = 4.6 - k * 0.5;
    const n = 18;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = -W + 2 * W * t;
      const yy = y - Math.sin(Math.PI * t) * (0.9 + k * 0.3);
      if (i > 0) {
        const tp = (i - 1) / n;
        solid.push(rod([-W + 2 * W * tp, y - Math.sin(Math.PI * tp) * (0.9 + k * 0.3), 0.1], [x, yy, 0.1], 0.01, '#1B2333', 4));
      }
      glow.push(ball(0.08, NEON[(i + k * 3) % NEON.length], x, yy - 0.08, 0.1));
    }
  }
  // פס משבצות זוהר על הרצפה
  const cols = 12;
  const w = (2 * W) / cols;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      const g = box(w, 0.025, 0.5, (r + c) % 2 ? '#FFFFFF' : '#FF3D8B', -W + w / 2 + c * w, 0.0, -r * 0.5);
      ((r + c) % 2 ? glow : solid).push(g);
      if (!((r + c) % 2)) halo.push(box(w, 0.03, 0.5, '#FF3D8B', -W + w / 2 + c * w, 0.0, -r * 0.5));
    }
  }
  halo.push(box(2 * W, 0.02, 2.4, '#FF3D8B', 0, 0.01, -0.5));
  root.add(mesh(merge(solid)), glowMesh(merge(glow)), haloMesh(merge(halo)));
  return root;
}

// ---------- רחוב לילי לדוגמה (לתצוגה מקדימה; התפאורה המלאה תיבנה בהמשך) ----------
export function buildNightStreetPreview(length = 60) {
  const root = new THREE.Group();
  const solid = [];
  const glow = [];
  const halo = [];
  solid.push(box(9.4, 0.1, length, '#2B2E38', 0, -0.1, -length / 2)); // כביש
  for (const s of [-1, 1]) {
    solid.push(box(2.2, 0.25, length, '#3A3D48', s * 5.8, -0.1, -length / 2)); // מדרכה
    // קירות עם גרפיטי: כתמים וצורות צבעוניות
    for (let z = 0, i = 0; z < length; z += 7, i++) {
      solid.push(box(0.4, 6 + (i % 3), 7, ['#4A4352', '#3E4656', '#55484A'][i % 3], s * 7.2, 0, -z - 3.5));
      for (let k = 0; k < 5; k++) {
        const c = NEON[(i * 2 + k) % NEON.length];
        solid.push(box(0.05, 0.5 + (k % 3) * 0.4, 0.8 + (k % 2) * 0.9, c, s * 6.98, 0.4 + (k % 3) * 0.7, -z - 1 - k * 1.1));
      }
      if (i % 2 === 0) {
        // בר: דלת מוארת ושלט ניאון (צורות, בלי טקסט)
        const zc = -z - 3.5;
        glow.push(box(0.06, 2.2, 1.4, '#FFB35A', s * 6.96, 0, zc));
        const c = NEON[i % NEON.length];
        glow.push(box(0.05, 0.12, 1.8, c, s * 6.95, 2.8, zc), box(0.05, 0.5, 0.12, c, s * 6.95, 2.4, zc - 0.84), box(0.05, 0.5, 0.12, c, s * 6.95, 2.4, zc + 0.84));
        halo.push(box(0.05, 1.6, 3.0, c, s * 6.9, 1.9, zc), box(1.6, 0.02, 2.0, '#FFB35A', s * 6.0, 0.02, zc));
      }
      // פנס רחוב כתום
      if (i % 2 === 1) {
        solid.push(cyl(0.07, 0.09, 4.6, '#22252E', 6, s * 6.2, 0, -z - 3.5), box(0.9, 0.08, 0.12, '#22252E', s * 5.8, 4.55, -z - 3.5));
        glow.push(box(0.35, 0.12, 0.25, '#FFB35A', s * 5.45, 4.42, -z - 3.5));
        halo.push(cyl(1.6, 1.6, 0.02, '#FF9A3C', 10, s * 5.2, 0.02, -z - 3.5));
      }
    }
  }
  // אורות המגדלים ברקע
  for (let i = 0; i < 6; i++) {
    const x = -30 + i * 12;
    const h = 40 + (i % 3) * 18;
    solid.push(box(7, h, 7, '#141A2E', x, 0, -length - 60 - (i % 2) * 20));
    for (let y = 4; y < h - 2; y += 4) for (let k = -1; k <= 1; k++) if ((y + k + i) % 3) glow.push(box(1.0, 0.6, 0.05, '#FFE3A0', x + k * 2, y, -length - 56.4 - (i % 2) * 20));
  }
  root.add(mesh(merge(solid)), glowMesh(merge(glow)), haloMesh(merge(halo)));
  return root;
}
