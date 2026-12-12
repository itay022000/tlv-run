// מסיבת הסיום (שלב בנייה 13): זריחה על גג בפלורנטין.
// בניין תל אביבי עם מרפסות וגרפיטי, ועל הגג: דודי שמש, אנטנות, מעקה, שרשרת נורות, כיסאות פלסטיק וארגז בירות.
// ברקע: קו רקיע של מגדלים כלליים (צורות מקוריות, בלי מבנים מזוהים) והשמש שעולה במזרח.
import * as THREE from 'three';
import { box, cyl, ball, rod, merge, mesh, paint, mergeLit } from './kit.js';
import { NEON } from './florentin.js';

// כאן y הוא מרכז הצורה (ב-kit הוא התחתית)
const bx = (w, h, d, c, x = 0, y = 0, z = 0) => box(w, h, d, c, x, y - h / 2, z);
const cy = (a, b, h, c, seg, x = 0, y = 0, z = 0) => cyl(a, b, h, c, seg, x, y - h / 2, z);

export const ROOF_Y = 12; // גובה הגג
const W = 16; // רוחב הבניין
const D = 12; // עומק הבניין (החזית ב-Z חיובי)
const FRONT = D / 2;

// שמיים של זריחה: כחול-סגול למעלה, ורוד-כתום באופק
export function buildDawnSky() {
  const R = 450;
  const g = new THREE.SphereGeometry(R, 24, 14);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color('#2B3A6B');
  const mid = new THREE.Color('#B9729A');
  const hor = new THREE.Color('#FFB067');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / R;
    const east = Math.max(0, -pos.getZ(i) / R); // מזרח = Z שלילי: שם השמיים חמים יותר
    if (y > 0.18) c.copy(mid).lerp(top, Math.min(1, (y - 0.18) / 0.55));
    else c.copy(hor).lerp(mid, Math.max(0, y / 0.18));
    c.lerp(new THREE.Color('#5A4A7A'), (1 - east) * 0.35 * Math.min(1, Math.max(0, 1 - y * 1.5)));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  return sky;
}

// השמש העולה: עיגול זהוב והילה רכה סביבו
export function buildSun() {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(14, 32), new THREE.MeshBasicMaterial({ color: '#FFD45C', fog: false }));
  g.add(disc);
  for (const [r, o] of [[19, 0.22], [27, 0.14], [38, 0.09], [54, 0.05]]) {
    const h = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#FFB067', transparent: true, opacity: o, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    h.position.z = -0.5;
    g.add(h);
  }
  return g;
}

// קו הרקיע: מגדלים כלליים בצלליות סגלגלות, עם כמה חלונות שעוד דולקים
export function buildSkyline() {
  const solid = [];
  const glow = [];
  const towers = [
    [-150, 70, 'box'], [-118, 95, 'box'], [-92, 60, 'round'], [-64, 120, 'tri'], [-40, 80, 'box'],
    [-14, 55, 'box'], [22, 105, 'round'], [46, 128, 'box'], [72, 88, 'tri'], [100, 66, 'box'], [128, 98, 'box'], [156, 58, 'round'],
  ];
  towers.forEach(([x, h, kind], i) => {
    const z = -150 - (i % 3) * 18;
    const col = i % 2 ? '#4A3E66' : '#3E3558';
    if (kind === 'round') solid.push(cy(8, 8, h, col, 12, x, h / 2 - 5, z));
    else if (kind === 'tri') solid.push(cy(0, 12, h, col, 3, x, h / 2 - 5, z));
    else solid.push(bx(14, h, 12, col, x, h / 2 - 5, z));
    solid.push(bx(1, 8, 1, '#2E2742', x, h - 1, z)); // אנטנה
    glow.push(ball(0.7, '#FF3D3D', x, h + 3, z));
    for (let y = 4; y < h - 6; y += 5) {
      for (let k = -1; k <= 1; k++) if ((Math.floor(y) + k * 5 + i * 3) % 7 === 0) glow.push(bx(2, 1.2, 0.1, '#FFE3A0', x + k * 3.2, y, z + (kind === 'box' ? 6.1 : 7.5)));
    }
  });
  // השכונה מסביב: בניינים נמוכים, גגות עם דודי שמש, ממש מאחורי הגג
  for (let i = 0; i < 22; i++) {
    const x = -60 + (i % 11) * 11.5 + (i > 10 ? 5 : 0);
    const z = -16 - (i > 10 ? 24 : 0) - (i % 3) * 4;
    const h = 6.5 + ((i * 5) % 4) * 1.2; // נמוכים מהגג שלנו, כדי לא להסתיר את הזריחה
    solid.push(box(10, h, 9, i % 2 ? '#8A7090' : '#7C6484', x, h / 2, z));
    solid.push(box(10.2, 0.4, 9.2, '#6A5470', x, h + 0.2, z));
    for (let k = 0; k < 2; k++) solid.push(box(1.2, 0.6, 0.7, '#E8E4DC', x - 2 + k * 3, h + 0.2, z - 2), box(1.3, 0.05, 1.2, '#2A3E66', x - 2 + k * 3, h - 0.05, z - 0.8));
    for (let y = 2.5; y < h - 2; y += 3) for (const k of [-3, 0, 3]) if ((i + k + Math.floor(y)) % 5 === 0) glow.push(box(1.1, 1.2, 0.1, '#FFD9A0', x + k, y, z + 4.6));
  }
  // שאר העיר: גגות נמוכים עד האופק
  for (let i = 0; i < 40; i++) {
    const x = -190 + i * 9.7;
    const h = 8 + ((i * 7) % 5) * 4;
    solid.push(bx(9, h, 14, i % 2 ? '#56486E' : '#4C4064', x, h / 2 - 6, -110 - (i % 4) * 6));
  }
  const basic = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  return new THREE.Mesh(mergeLit(solid, glow), [basic, basic, basic]);
}

// דוד שמש: מיכל לבן שוכב על מסגרת, וקולט כחול נטוי לפניו
function solarHeater(solid, x, z) {
  const tank = new THREE.CylinderGeometry(0.36, 0.36, 1.5, 10);
  tank.rotateZ(Math.PI / 2);
  tank.translate(x, ROOF_Y + 1.35, z + 0.4);
  solid.push(paint(tank, '#EDEDE6'));
  for (const s of [-0.6, 0.6]) solid.push(bx(0.06, 1.0, 0.06, '#8A8F98', x + s, ROOF_Y + 0.5, z + 0.4), rod([x + s, ROOF_Y, z - 0.9], [x + s, ROOF_Y + 1.0, z + 0.3], 0.03, '#8A8F98', 4));
  const panel = new THREE.BoxGeometry(1.5, 0.06, 1.5);
  panel.rotateX(-0.75);
  panel.translate(x, ROOF_Y + 0.65, z - 0.45);
  solid.push(paint(panel, '#24426E'));
  const frame = new THREE.BoxGeometry(1.6, 0.04, 1.6);
  frame.rotateX(-0.75);
  frame.translate(x, ROOF_Y + 0.62, z - 0.43);
  solid.push(paint(frame, '#C9CED6'));
}

// כיסא פלסטיק לבן
function plasticChair(solid, x, z, ry = 0) {
  const parts = [bx(0.5, 0.06, 0.5, '#F4F4EF', 0, 0.45, 0), bx(0.5, 0.5, 0.06, '#F4F4EF', 0, 0.72, 0.24)];
  for (const [a, b] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) parts.push(bx(0.05, 0.45, 0.05, '#E6E6DF', a, 0.22, b));
  const g = merge(parts);
  g.rotateY(ry);
  g.translate(x, ROOF_Y, z);
  solid.push(g);
}

// הבניין והגג (בלי הדמויות)
export function buildRooftop() {
  const solid = [];
  const glow = [];
  const halo = [];

  // הרחוב שלמטה: כביש, מדרכה ופנס
  solid.push(bx(120, 0.2, 40, '#2A2B33', 0, -0.1, FRONT + 20));
  solid.push(bx(W + 30, 0.25, 3, '#8C857A', 0, 0.02, FRONT + 1.5));
  solid.push(bx(120, 0.2, 120, '#2A2B33', 0, -0.12, -40));

  // הבניין: טיח בהיר, חלונות ומרפסות תל אביביות
  solid.push(bx(W, ROOF_Y, D, '#E3D6C0', 0, ROOF_Y / 2, 0));
  for (let f = 1; f < 4; f++) {
    const y = f * 3;
    solid.push(bx(W - 1, 0.18, 1.2, '#CFC2AC', 0, y, FRONT + 0.6)); // מרפסת
    solid.push(bx(W - 1, 0.7, 0.08, '#F0E8D8', 0, y + 0.44, FRONT + 1.18)); // מעקה בנוי
    for (let k = -3; k <= 3; k++) {
      const lit = (k + f * 3) % 4 === 0;
      (lit ? glow : solid).push(bx(1.2, 1.6, 0.05, lit ? '#FFD27A' : '#3A4A63', k * 2.1, y + 1.4, FRONT + 0.03));
      solid.push(bx(1.3, 0.1, 0.1, '#B4A68E', k * 2.1, y + 2.25, FRONT + 0.06)); // תריס עליון
    }
  }
  // קומת הקרקע: בר עם דלת מוארת, גרפיטי ושלט ניאון
  glow.push(bx(2, 2.4, 0.05, '#FF9A4A', -4, 1.2, FRONT + 0.03));
  halo.push(bx(3.4, 3.4, 0.05, '#FF9A4A', -4, 1.4, FRONT + 0.1));
  const graffiti = ['#FF3D8B', '#19E3D6', '#FFC93C', '#9B7BFF', '#7CFF6B'];
  graffiti.forEach((c, i) => solid.push(bx(1.4 + (i % 2) * 0.8, 0.9 + (i % 3) * 0.3, 0.04, c, 0.5 + i * 1.5, 0.9 + (i % 2) * 0.6, FRONT + 0.03)));
  glow.push(rod([-6.6, 2.4, FRONT + 0.12], [-5.0, 2.4, FRONT + 0.12], 0.06, '#FF3D8B', 4), rod([-6.6, 2.4, FRONT + 0.12], [-5.8, 1.6, FRONT + 0.12], 0.06, '#FF3D8B', 4), rod([-5.0, 2.4, FRONT + 0.12], [-5.8, 1.6, FRONT + 0.12], 0.06, '#FF3D8B', 4));
  halo.push(bx(2.4, 1.6, 0.05, '#FF3D8B', -5.8, 2.1, FRONT + 0.15));

  // הגג: משטח בטון, מעקה נמוך, ויציאה של חדר המדרגות
  solid.push(bx(W, 0.12, D, '#B8B0A2', 0, ROOF_Y + 0.06, 0));
  solid.push(bx(W, 0.6, 0.25, '#D9CCB4', 0, ROOF_Y + 0.3, FRONT - 0.12));
  solid.push(bx(W, 0.6, 0.25, '#D9CCB4', 0, ROOF_Y + 0.3, -FRONT + 0.12));
  solid.push(bx(0.25, 0.6, D, '#D9CCB4', -W / 2 + 0.12, ROOF_Y + 0.3, 0));
  solid.push(bx(0.25, 0.6, D, '#D9CCB4', W / 2 - 0.12, ROOF_Y + 0.3, 0));
  solid.push(bx(3, 2.6, 2.6, '#D2C4AA', 5.8, ROOF_Y + 1.3, -4.2), bx(1, 2, 0.05, '#6A4A33', 5.4, ROOF_Y + 1.0, -2.88));

  // דודי שמש בשורה, ואנטנות
  for (const x of [-6, -3.6, -1.2, 1.2]) solarHeater(solid, x, -4.4);
  for (const [x, z, h] of [[3.2, -5.2, 3.2], [7.0, -1.5, 2.4]]) {
    solid.push(rod([x, ROOF_Y, z], [x, ROOF_Y + h, z], 0.04, '#7A7F88', 4));
    for (let k = 0; k < 3; k++) solid.push(rod([x - 0.6 + k * 0.1, ROOF_Y + h - 0.5 - k * 0.35, z], [x + 0.6 - k * 0.1, ROOF_Y + h - 0.5 - k * 0.35, z], 0.025, '#7A7F88', 3));
  }

  // כיסאות פלסטיק, ארגז בירות ובקבוקים
  plasticChair(solid, -6.4, 2.4, 0.6);
  plasticChair(solid, 6.6, 1.8, -0.5);
  plasticChair(solid, 6.9, 3.3, -0.9);
  solid.push(bx(0.8, 0.5, 0.55, '#F2C230', -6.9, ROOF_Y + 0.37, 4.2));
  for (let k = 0; k < 6; k++) solid.push(cy(0.04, 0.04, 0.32, k % 2 ? '#6B4220' : '#2E6B2E', 6, -7.2 + (k % 3) * 0.28, ROOF_Y + 0.75, 4.05 + Math.floor(k / 3) * 0.28));

  // שרשרת נורות צבעונית בין שני עמודים, מעל הרוקדים
  const LZ = -2.6; // השרשרת מאחורי הרוקדים
  const poles = [[-7.6, LZ], [7.6, LZ]];
  for (const [x, z] of poles) solid.push(rod([x, ROOF_Y, z], [x, ROOF_Y + 3.8, z], 0.05, '#3A3F4A', 4));
  const N = 26;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = -7.6 + t * 15.2;
    const y = ROOF_Y + 3.7 - Math.sin(t * Math.PI) * 0.7;
    if (i < N) {
      const t2 = (i + 1) / N;
      solid.push(rod([x, y, LZ], [-7.6 + t2 * 15.2, ROOF_Y + 3.7 - Math.sin(t2 * Math.PI) * 0.7, LZ], 0.012, '#1B1B1B', 3));
    }
    const c = NEON[i % NEON.length];
    glow.push(ball(0.09, c, x, y - 0.12, LZ));
    halo.push(ball(0.22, c, x, y - 0.12, LZ));
  }

  return mesh(mergeLit(solid, glow, halo));
}

// פטיפון של מוכר הפשפשים: שולחן קטן ועליו פטיפון עתיק
export function buildTurntable() {
  const g = new THREE.Group();
  g.add(mesh(merge([
    bx(0.9, 0.06, 0.6, '#8A5A33', 0, 0.82, 0),
    bx(0.06, 0.8, 0.06, '#6A4426', -0.4, 0.4, -0.26), bx(0.06, 0.8, 0.06, '#6A4426', 0.4, 0.4, -0.26),
    bx(0.06, 0.8, 0.06, '#6A4426', -0.4, 0.4, 0.26), bx(0.06, 0.8, 0.06, '#6A4426', 0.4, 0.4, 0.26),
    bx(0.62, 0.1, 0.5, '#5A3A22', 0, 0.9, 0),
    rod([0.22, 0.97, 0.18], [0.08, 0.99, -0.05], 0.015, '#C9CED6', 4),
  ])));
  const disc = mesh(merge([cy(0.2, 0.2, 0.02, '#1B1B1B', 16, 0, 0, 0), cy(0.06, 0.06, 0.025, '#E63946', 10, 0, 0, 0), bx(0.02, 0.026, 0.1, '#FFC93C', 0, 0, 0.12)]));
  disc.position.set(-0.08, 0.96, 0);
  g.add(disc);
  // חצוצרה של גרמופון
  g.add(mesh(merge([rod([0.22, 0.95, -0.15], [0.3, 1.2, -0.2], 0.03, '#C99A2E', 5), cy(0.22, 0.03, 0.34, '#E0B33C', 10, 0.36, 1.35, -0.24)])));
  g.userData.disc = disc;
  return g;
}

// אוזניות להיפסטר (רק במסיבה)
export function buildHeadphones() {
  return mesh(merge([
    bx(0.08, 0.17, 0.15, '#FF6B35', -0.23, 0.0, 0.0), bx(0.08, 0.17, 0.15, '#FF6B35', 0.23, 0.0, 0.0),
    rod([-0.23, 0.08, -0.02], [-0.16, 0.25, -0.02], 0.025, '#1B2333', 4),
    rod([-0.16, 0.25, -0.02], [0.16, 0.25, -0.02], 0.025, '#1B2333', 4),
    rod([0.16, 0.25, -0.02], [0.23, 0.08, -0.02], 0.025, '#1B2333', 4),
  ]));
}

// במה נמוכה מקרשים (משטחי עץ) לשורה האחורית
export function buildStage(z, h) {
  const parts = [bx(6.4, h, 1.5, '#A8743F', 0, ROOF_Y + 0.12 + h / 2, z)];
  for (let i = 0; i < 9; i++) parts.push(bx(0.04, 0.02, 1.52, '#7A5230', -3.2 + i * 0.8, ROOF_Y + 0.12 + h + 0.005, z));
  parts.push(bx(6.42, 0.06, 0.06, '#7A5230', 0, ROOF_Y + 0.12 + h * 0.5, z + 0.76));
  return mesh(merge(parts));
}
