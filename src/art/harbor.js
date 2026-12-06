// תפאורת הנמל (Graybox לשלב 1): דק עץ, ים מימין, האנגרים משמאל, סירות, ושורת המלונות באופק.
// הכל בצורות פשוטות שנבנות בקוד.
import * as THREE from 'three';
import { box, cyl, ball, gable, cone, merge, moved, paint } from './kit.js';

export const HARBOR_COLORS = {
  sky: ['#7EC8E3', '#CDEBF2', '#FFF1D6'], // למעלה ← אופק
  fog: '#D8EEF2',
  sea: '#12A4B4',
  seaDeep: '#0E8C9C',
  deckA: '#C99766',
  deckB: '#BD8B5B',
  deckGap: '#7A5434',
  concrete: '#D9D2C5',
};

// מקטע עולם באורך chunkLength: רצפת דק + פרטים בצדדים. מיוצר פעם אחת לכל "גרסה" ומוחזר שוב ושוב.
export function buildHarborChunk(length, variant, rnd) {
  const parts = [];
  const deckLeft = -9.5;
  const deckRight = 5.6;
  const deckWidth = deckRight - deckLeft;
  const deckCenter = (deckLeft + deckRight) / 2;
  const plank = 0.85;

  // תשתית כהה (נראית ברווחים שבין הקרשים)
  parts.push(box(deckWidth, 0.1, length, HARBOR_COLORS.deckGap, deckCenter, -0.12, -length / 2));
  // קרשים לרוחב
  for (let z = 0; z < length; z += plank) {
    const c = Math.floor(z / plank) % 2 === 0 ? HARBOR_COLORS.deckA : HARBOR_COLORS.deckB;
    parts.push(box(deckWidth, 0.08, plank - 0.06, c, deckCenter, -0.08, -z - plank / 2));
  }
  // קווים עדינים בין הנתיבים
  for (const x of [-1.15, 1.15]) {
    parts.push(box(0.06, 0.012, length, '#A97A4C', x, 0, -length / 2));
  }
  // שפת הרציף בצד הים
  parts.push(box(0.35, 0.25, length, '#8A5A33', deckRight - 0.1, -0.05, -length / 2));
  parts.push(box(0.5, 2.2, length, '#6B4A2E', deckRight + 0.1, -2.3, -length / 2));

  // עמודי קשירה וחבל לאורך שפת הים
  for (let z = 3; z < length; z += 8) {
    parts.push(cyl(0.18, 0.22, 0.55, '#2D3440', 7, deckRight - 0.45, 0, -z));
    parts.push(cyl(0.24, 0.24, 0.08, '#2D3440', 7, deckRight - 0.45, 0.55, -z));
  }
  // פנסי רחוב בצד שמאל של הדק
  for (let z = 6; z < length; z += 20) {
    parts.push(cyl(0.07, 0.09, 4.2, '#3A4556', 6, -5.2, 0, -z));
    parts.push(box(0.9, 0.12, 0.2, '#3A4556', -4.85, 4.1, -z));
    parts.push(box(0.36, 0.14, 0.28, '#FFF1C1', -4.5, 3.95, -z));
  }
  // ספסלים ועציצים
  if (variant % 2 === 0) {
    parts.push(box(1.6, 0.45, 0.5, '#8A5A33', -7.2, 0, -length * 0.3));
    parts.push(box(1.6, 0.5, 0.12, '#8A5A33', -7.2, 0.45, -length * 0.3 + 0.2));
  }
  parts.push(cyl(0.45, 0.35, 0.6, '#E9E1D2', 8, -8.6, 0, -length * 0.7));
  parts.push(ball(0.6, '#4E9B5A', -8.6, 1.0, -length * 0.7));

  // משטח בטון משמאל לדק + האנגרים
  parts.push(box(30, 0.1, length, HARBOR_COLORS.concrete, deckLeft - 15, -0.12, -length / 2));
  const hangarColors = ['#F2E6D0', '#E9D8BE', '#F6EEE0', '#E3E9EC'];
  const accent = ['#FF6B35', '#12A4B4', '#FFC93C', '#E63946'];
  const hw = 11; // רוחב האנגר (לאורך המסלול)
  const hx = -16.5;
  for (let z = 2; z + hw < length + 4; z += hw + 4) {
    const hc = hangarColors[(variant + Math.floor(z)) % hangarColors.length];
    const ac = accent[(variant * 3 + Math.floor(z / 7)) % accent.length];
    const depth = 10;
    const wall = 5.5 + ((variant + z) % 3) * 0.6;
    parts.push(box(depth, wall, hw, hc, hx, 0, -z - hw / 2));
    // גג משולש לאורך המסלול
    const roof = gable(depth + 0.6, 2.4, hw + 0.4, '#C5CDD3', hx, wall, -z - hw / 2);
    parts.push(roof);
    // פס צבע ושער גדול לכיוון הדק
    parts.push(box(0.12, 1.0, hw, ac, hx + depth / 2 + 0.02, wall - 1.4, -z - hw / 2));
    parts.push(box(0.14, 3.4, hw * 0.45, '#5E6B78', hx + depth / 2 + 0.03, 0, -z - hw / 2));
    // סוככים קטנים
    parts.push(box(1.4, 0.12, hw * 0.6, ac, hx + depth / 2 + 0.7, 3.6, -z - hw / 2));
  }

  // סירות בים
  const boats = 1 + (variant % 2);
  for (let i = 0; i < boats; i++) {
    const bz = -(length * (0.25 + 0.5 * i) + rnd() * 6);
    const bx = 10 + rnd() * 14;
    parts.push(...buildBoat(bx, bz, rnd));
  }

  return merge(parts);
}

function buildBoat(x, z, rnd) {
  const parts = [];
  const hullColors = ['#FFFFFF', '#F4F1EA', '#E63946', '#1B2333'];
  const hc = hullColors[Math.floor(rnd() * hullColors.length)];
  const len = 5 + rnd() * 3;
  // גוף הסירה: גליל עם 4 פאות, משוטח
  const hull = new THREE.CylinderGeometry(1.1, 0.7, len, 4, 1);
  hull.rotateX(Math.PI / 2);
  hull.rotateZ(Math.PI / 4);
  hull.scale(1, 0.55, 1);
  hull.translate(x, 0.1, z);
  parts.push(paint(hull, hc));
  parts.push(box(1.3, 0.12, len * 0.92, '#D9C3A0', x, 0.55, z));
  parts.push(box(1.0, 0.8, len * 0.35, '#F7F7F7', x, 0.6, z + len * 0.12));
  parts.push(box(1.04, 0.22, len * 0.36, '#12A4B4', x, 1.15, z + len * 0.12));
  if (rnd() < 0.7) {
    parts.push(cyl(0.05, 0.06, 5.5, '#E8E8E8', 5, x, 0.6, z - len * 0.15));
    const sail = cone(0.9, 3.6, '#FFFFFF', 3, x + 0.2, 1.4, z - len * 0.15);
    sail.scale(1, 1, 0.08);
    parts.push(sail);
  }
  return parts;
}

// הים: משטח גדול שזז יחד עם הדמות
export function buildSea() {
  const g = new THREE.PlaneGeometry(220, 260, 22, 26);
  g.rotateX(-Math.PI / 2);
  // גלים קטנים קבועים, בשביל המראה ה-Low-poly
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, Math.sin(x * 0.9 + z * 0.4) * 0.12 + Math.cos(z * 0.7) * 0.1);
  }
  const geo = paint(g, HARBOR_COLORS.sea);
  // גוון כהה יותר הרחק מהחוף
  const col = geo.attributes.color;
  const p = geo.attributes.position;
  const c = new THREE.Color();
  const deep = new THREE.Color(HARBOR_COLORS.seaDeep);
  const shallow = new THREE.Color(HARBOR_COLORS.sea);
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, (p.getX(i) + 110) / 140));
    c.copy(shallow).lerp(deep, t);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  geo.translate(110 + 5.2, -0.9, 0);
  return geo;
}

// כיפת שמיים עם מעבר צבעים, ושמש בוקר נמוכה במזרח (משמאל)
export function buildSky() {
  const g = new THREE.SphereGeometry(450, 16, 10);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color(HARBOR_COLORS.sky[0]);
  const mid = new THREE.Color(HARBOR_COLORS.sky[1]);
  const hor = new THREE.Color(HARBOR_COLORS.sky[2]);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 450;
    if (y > 0.25) c.copy(mid).lerp(top, Math.min(1, (y - 0.25) / 0.6));
    else c.copy(hor).lerp(mid, Math.max(0, y / 0.25));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
  const sky = new THREE.Mesh(g, mat);
  sky.renderOrder = -10;

  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(16, 12),
    new THREE.MeshBasicMaterial({ color: '#FFE9A8', fog: false, depthWrite: false })
  );
  sun.position.set(-170, 70, -330);
  sun.lookAt(0, 0, 0);
  sky.add(sun);
  return sky;
}

// שורת המלונות של הטיילת באופק (מתקדמת עם הדמות, כמו רקע)
export function buildSkyline() {
  const parts = [];
  const pale = ['#E7E3EC', '#DCE3EA', '#EDE5DA', '#D7DEE6', '#E9E0E6'];
  let x = -70;
  let i = 0;
  while (x < 55) {
    const w = 6 + ((i * 37) % 7);
    const h = 18 + ((i * 53) % 26);
    const col = pale[i % pale.length];
    parts.push(box(w, h, 6, col, x + w / 2, -1, 0));
    // שורות חלונות כפס כהה
    for (let y = 3; y < h - 2; y += 4) {
      parts.push(box(w + 0.05, 0.9, 6.05, '#B9C3CE', x + w / 2, y, 0));
    }
    x += w + 1 + ((i * 17) % 4);
    i++;
  }
  const geo = merge(parts);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.78 });
  return new THREE.Mesh(geo, mat);
}

// גלידה: הפריט לאיסוף בנמל
export function buildIceCream() {
  const parts = [];
  const c = cone(0.17, 0.42, '#E2A65C', 6, 0, 0, 0);
  c.rotateX(Math.PI);
  c.translate(0, 0.42, 0);
  parts.push(c);
  parts.push(ball(0.2, '#FF9EB5', 0, 0.5, 0));
  parts.push(ball(0.15, '#FFF4E2', 0.03, 0.68, 0.02));
  parts.push(ball(0.05, '#E63946', 0.02, 0.83, 0.03));
  const g = merge(parts);
  g.translate(0, -0.42, 0);
  return g;
}

// נקודת שמירה: קשת עם דגלונים
export function buildCheckpoint() {
  const parts = [];
  for (const x of [-4.4, 4.4]) {
    parts.push(cyl(0.12, 0.14, 4.4, '#FFFFFF', 6, x, 0, 0));
  }
  parts.push(box(8.8, 0.12, 0.12, '#FFFFFF', 0, 4.3, 0));
  const colors = ['#FF6B35', '#12A4B4', '#FFC93C', '#E63946'];
  for (let i = 0; i < 12; i++) {
    const x = -4.1 + i * 0.75;
    const f = cone(0.25, 0.6, colors[i % 4], 3, 0, 0, 0);
    f.rotateX(Math.PI);
    f.scale(1, 1, 0.15);
    f.translate(x, 4.25, 0);
    parts.push(f);
  }
  // דגל גדול על העמוד השמאלי
  parts.push(box(1.3, 0.9, 0.06, '#12A4B4', -3.7, 4.6, 0));
  parts.push(cyl(0.06, 0.06, 1.2, '#FFFFFF', 5, -4.4, 4.4, 0));
  return merge(parts);
}

// קו סיום: קשת וריבועים על הרצפה
export function buildFinish() {
  const parts = [];
  const cols = 10;
  const w = 8.8 / cols;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      parts.push(box(w, 0.02, 0.55, (r + c) % 2 ? '#1B2333' : '#FFFFFF', -4.4 + w / 2 + c * w, 0.0, -r * 0.55));
    }
  }
  for (const x of [-4.5, 4.5]) parts.push(cyl(0.18, 0.2, 5.2, '#FF6B35', 6, x, 0, 0));
  parts.push(box(9.4, 1.0, 0.25, '#FF6B35', 0, 4.6, 0));
  for (let c = 0; c < 12; c++) {
    parts.push(box(0.7, 0.35, 0.27, c % 2 ? '#1B2333' : '#FFFFFF', -4.15 + c * 0.75, 4.85, 0));
  }
  return merge(parts);
}

// צל עגול מתחת לדמות (במקום צללים אמיתיים, בשביל ביצועים)
export function buildBlobShadow() {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 14),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
