// תפאורת הנמל: דק עץ, ים מימין, האנגרים ובתי קפה משמאל, סירות, ושורת המלונות באופק.
// הכל בצורות Low-poly פשוטות שנבנות בקוד, בלי שמות ובלי לוגואים.
import * as THREE from 'three';
import { box, cyl, ball, gable, cone, ring, merge, moved, paint } from './kit.js';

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

  // הדק הגלי של הנמל: רצועת עץ שמתרוממת ויורדת בגלים בצד הים, בין המסלול לעמודי הקשירה.
  // קישוט בלבד (מחוץ לנתיבים). אורך הגל מתחלק בדיוק באורך המקטע, כך שהגלים רציפים בין מקטעים
  const waveLen = length / 5;
  const wx0 = 3.75; // הקצה הפנימי, מעט מחוץ לנתיב הימני
  const ww = 1.15; // רוחב הרצועה
  for (let z = 0; z < length; z += 0.5) {
    const zc = z + 0.25;
    const h = 0.12 + 0.75 * (0.5 - 0.5 * Math.cos((2 * Math.PI * zc) / waveLen));
    const c = Math.floor(z / 0.5) % 2 === 0 ? '#D2A06D' : '#C8955F';
    parts.push(box(ww, 0.07, 0.44, c, wx0 + ww / 2, h, -zc));
    parts.push(box(ww - 0.06, h, 0.5, '#8A5A33', wx0 + ww / 2, 0, -zc)); // הצד המוצל של הגל
  }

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
  // גלגלי הצלה על עמודים בשפת הים
  for (let z = 14 + variant * 3; z < length; z += 24) {
    parts.push(box(0.12, 1.2, 0.12, '#E9E1D2', deckRight - 0.4, 0, -z));
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2;
      const seg = new THREE.TorusGeometry(0.32, 0.09, 4, 2, Math.PI / 4);
      seg.rotateZ(a0);
      seg.rotateY(Math.PI / 2);
      seg.translate(deckRight - 0.3, 1.05, -z);
      parts.push(paint(seg, i % 2 ? '#FFFFFF' : '#E63946'));
    }
  }
  // דקלים
  for (const z of [length * 0.15 + variant * 2, length * 0.62]) {
    parts.push(...buildPalm(-9.0 + (variant % 2) * 0.4, -z));
  }
  // שולחנות של בית קפה מתחת לסוככים (לא בכל מקטע)
  if (variant !== 1) {
    const cz = -length * (variant === 2 ? 0.45 : 0.82);
    for (const dz of [-1.8, 1.8]) parts.push(...buildCafeTable(-7.4, cz + dz, variant));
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
    // גג: משולש או קשתי (כמו ההאנגרים הישנים של הנמל), לסירוגין
    if ((variant + Math.floor(z / 15)) % 2 === 0) {
      parts.push(gable(depth + 0.6, 2.4, hw + 0.4, '#C5CDD3', hx, wall, -z - hw / 2));
    } else {
      const arc = new THREE.CylinderGeometry(depth / 2 + 0.3, depth / 2 + 0.3, hw + 0.4, 10, 1, false, -Math.PI / 2, Math.PI);
      arc.rotateX(Math.PI / 2);
      arc.scale(1, 0.55, 1);
      arc.translate(hx, wall, -z - hw / 2);
      parts.push(paint(arc, '#B7C3CB'));
    }
    // חלונות ראווה מזכוכית לאורך החזית
    parts.push(box(0.1, 1.5, hw * 0.3, '#9FD3DD', hx + depth / 2 + 0.03, 0.6, -z - hw * 0.15));
    parts.push(box(0.1, 1.5, hw * 0.18, '#9FD3DD', hx + depth / 2 + 0.03, 0.6, -z - hw * 0.88));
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

export function buildPalm(x, z) {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    parts.push(cyl(0.16 - i * 0.015, 0.19 - i * 0.015, 1.1, i % 2 ? '#9C7A55' : '#8A6A48', 6, x + i * 0.06, i * 1.05, z));
  }
  const top = 5.3;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = box(0.5, 0.06, 2.0, i % 2 ? '#3F9A55' : '#4FB065', 0, 0, 0);
    leaf.translate(0, 0, 1.0);
    leaf.rotateX(0.45);
    leaf.rotateY(a);
    leaf.translate(x + 0.3, top, z);
    parts.push(leaf);
  }
  parts.push(ball(0.3, '#6B4A2E', x + 0.3, top, z));
  return parts;
}

function buildCafeTable(x, z, variant) {
  const parts = [];
  const cols = [['#FF6B35', '#FFF4E2'], ['#12A4B4', '#FFFFFF'], ['#FFC93C', '#FFF4E2']][variant % 3];
  parts.push(cyl(0.45, 0.45, 0.05, '#FFFFFF', 10, x, 0.72, z));
  parts.push(cyl(0.04, 0.04, 0.72, '#3A4556', 5, x, 0, z));
  for (const dx of [-0.75, 0.75]) {
    parts.push(box(0.4, 0.05, 0.4, '#3A4556', x + dx, 0.45, z));
    parts.push(box(0.05, 0.45, 0.05, '#3A4556', x + dx, 0, z));
    parts.push(box(0.05, 0.45, 0.4, '#3A4556', x + dx + Math.sign(dx) * 0.18, 0.45, z));
  }
  // שמשייה קטנה מעל השולחן
  parts.push(cyl(0.03, 0.03, 2.3, '#FFFFFF', 4, x, 0.72, z));
  const c = new THREE.ConeGeometry(1.2, 0.5, 8);
  c.translate(x, 3.1, z);
  parts.push(paint(c, cols[0]));
  parts.push(ball(0.06, cols[1], x, 3.38, z));
  // כוס גלידה על השולחן
  parts.push(cyl(0.06, 0.04, 0.12, cols[1], 6, x + 0.15, 0.77, z));
  return parts;
}

export function buildBoat(x, z, rnd) {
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
export function buildSea() { return makeSea(HARBOR_COLORS.sea, HARBOR_COLORS.seaDeep, 5.2); }

// ים כללי: startX = איפה מתחיל קו המים (מימין למסלול). משמש את כל השלבים שליד הים
export function makeSea(seaColor, deepColor, startX) {
  const g = new THREE.PlaneGeometry(220, 260, 22, 26);
  g.rotateX(-Math.PI / 2);
  // גלים קטנים קבועים, בשביל המראה ה-Low-poly
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, Math.sin(x * 0.9 + z * 0.4) * 0.12 + Math.cos(z * 0.7) * 0.1);
  }
  const geo = paint(g, seaColor);
  // גוון כהה יותר הרחק מהחוף
  const col = geo.attributes.color;
  const p = geo.attributes.position;
  const c = new THREE.Color();
  const deep = new THREE.Color(deepColor);
  const shallow = new THREE.Color(seaColor);
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, (p.getX(i) + 110) / 140));
    c.copy(shallow).lerp(deep, t);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  geo.translate(110 + startX, -0.9, 0);
  return geo;
}

// כיפת שמיים עם מעבר צבעים, ושמש בוקר נמוכה במזרח (משמאל)
export function buildSky() { return makeSky(HARBOR_COLORS.sky, [-170, 70, -330], '#FFE9A8'); }

// שמיים כלליים: colors = [למעלה, אמצע, אופק], sunPos = מיקום השמש על הכיפה
export function makeSky(skyColors, sunPos, sunColor) {
  const g = new THREE.SphereGeometry(450, 16, 10);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color(skyColors[0]);
  const mid = new THREE.Color(skyColors[1]);
  const hor = new THREE.Color(skyColors[2]);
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
    new THREE.MeshBasicMaterial({ color: sunColor, fog: false, depthWrite: false })
  );
  sun.position.set(...sunPos);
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

// גלידה: הפריט לאיסוף בנמל. כמו הסמל במונה: גביע וופל עם פסים, כדור ורוד אחד גדול עם שוליים נוטפים, ודובדבן
export function buildIceCream() {
  const parts = [];
  // גביע וופל
  const c = cone(0.2, 0.5, '#E2A65C', 10, 0, 0, 0);
  c.rotateX(Math.PI);
  c.translate(0, 0.5, 0);
  parts.push(c);
  // פסי וופל: טבעות דקות וכהות לאורך הגביע
  for (const [y, r] of [[0.16, 0.075], [0.29, 0.125], [0.41, 0.17]]) {
    const ring = new THREE.TorusGeometry(r, 0.012, 3, 12);
    ring.rotateX(Math.PI / 2);
    ring.translate(0, y, 0);
    parts.push(paint(ring, '#B97E3A'));
  }
  // כדור גלידה ורוד, עם שוליים נוטפים מעל הגביע
  const scoop = ball(0.25, '#FF9EB5', 0, 0.66, 0, 1);
  parts.push(scoop);
  const rim = new THREE.TorusGeometry(0.21, 0.06, 5, 12);
  rim.rotateX(Math.PI / 2);
  rim.translate(0, 0.53, 0);
  parts.push(paint(rim, '#FF9EB5'));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4;
    parts.push(ball(0.05, '#FF9EB5', Math.cos(a) * 0.2, 0.48 - (k % 2) * 0.04, Math.sin(a) * 0.2));
  }
  // דובדבן עם עוקץ
  parts.push(ball(0.075, '#E63946', 0.03, 0.95, 0.02, 1));
  parts.push(box(0.015, 0.1, 0.015, '#3F7A3A', 0.05, 1.0, 0.02));
  const g = merge(parts);
  g.translate(0, -0.5, 0);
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

// עגלת גלידה גדולה בצד הדק, עם גלידת ענק על הגג: מתהפכת בתחילת אתגר הדקה ה-90.
// ציר ההתהפכות בקצה התחתון השמאלי (x = 0), והעגלה בנויה מימין לו.
export const CART_WIDTH = 1.5;
export function buildCart() {
  const parts = [];
  const w = CART_WIDTH; // רוחב (X)
  const L = 2.8; // אורך (Z)
  const cx = w / 2;
  // גוף על גלגלים, פסים ורודים ותכלת
  parts.push(box(w, 1.25, L, '#FFFFFF', cx, 0.45, 0));
  for (let i = 0; i < 3; i++) parts.push(box(w + 0.03, 0.2, L + 0.03, i % 2 ? '#12A4B4' : '#FF5C8A', cx, 0.6 + i * 0.34, 0));
  parts.push(box(w + 0.12, 0.1, L + 0.12, '#FFC93C', cx, 1.7, 0)); // דלפק
  for (const z of [-0.8, 0, 0.8]) parts.push(ball(0.28, '#DDE3E8', cx, 1.8, z)); // מכסי המיכלים
  for (const z of [-0.95, 0.95]) parts.push(ring(0.42, 0.1, '#262B33', w + 0.05, 0.42, z, 4, 12, 'x'));
  parts.push(box(0.08, 0.08, 0.7, '#3A4556', cx, 1.3, L / 2 + 0.35)); // ידית
  // עמודים וגגון מפוספס
  for (const z of [-1.2, 1.2]) parts.push(cyl(0.05, 0.05, 1.2, '#FFFFFF', 5, cx, 1.8, z));
  for (let i = 0; i < 6; i++) {
    parts.push(box(w + 0.5, 0.12, (L + 0.4) / 6, i % 2 ? '#FFFFFF' : '#FF5C8A', cx, 3.0, -L / 2 - 0.2 + (i + 0.5) * ((L + 0.4) / 6)));
  }
  // גלידת ענק על הגג: גביע וכדורים
  const cone3 = cone(0.55, 1.4, '#E2A65C', 8, 0, 0, 0);
  cone3.rotateX(Math.PI);
  cone3.translate(cx, 3.12 + 1.4, 0);
  parts.push(cone3);
  parts.push(ball(0.6, '#FF9EB5', cx, 4.75, 0, 1));
  parts.push(ball(0.5, '#FFF4E2', cx + 0.05, 5.35, 0.05, 1));
  parts.push(ball(0.15, '#E63946', cx, 5.9, 0.05));
  return merge(parts);
}

// כדורי גלידה שנשפכים מהעגלה
export function buildScoop(i) {
  const cols = ['#FF9EB5', '#FFF4E2', '#8B5A3C', '#B5E3A1', '#FFC93C'];
  return ball(0.26, cols[i % cols.length], 0, 0, 0, 1);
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
