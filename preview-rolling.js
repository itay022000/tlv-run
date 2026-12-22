// הצעות למכשולים המתגלגלים באימון של כל דמות (טיוטה לאישור, לא בשימוש במשחק).
// כל מכשול הוא פונקציה נפרדת שמחזירה גאומטריה סביב מרכז הגלגול, כך שקל להחליף כל אחד מהם בנפרד.
// המכשול מתגלגל לעבר הדמות לאורך ציר Z, ולכן ציר הגלגול שלו הוא ציר X.
import * as THREE from 'three';
import { paint, ring, cyl, rod, box, merge, mesh } from './src/art/kit.js';

// כדור שכל משולש בו נצבע לפי פונקציה של מרכזו (כמו כדור החוף)
function coloredSphere(r, w, h, fn, sx = 1, sy = 1, sz = 1) {
  const g = new THREE.SphereGeometry(r, w, h).toNonIndexed();
  g.scale(sx, sy, sz);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 3) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 3; k++) { x += pos.getX(i + k); y += pos.getY(i + k); z += pos.getZ(i + k); }
    c.set(fn(x / 3, y / 3, z / 3));
    for (let k = 0; k < 3; k++) colors.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

// 1. הנמל (קיים, להשוואה): כדור חוף
const STRIPES = ['#E63946', '#FFF4E2', '#12A4B4', '#FFF4E2', '#FFC93C', '#FFF4E2'];
export function beachBall() {
  const R = 0.48;
  const geo = coloredSphere(R, 12, 8, (x, y, z) => {
    if (Math.abs(y) > R * 0.82) return '#FFFFFF';
    const ang = Math.atan2(z, x) + Math.PI;
    return STRIPES[Math.floor((ang / (Math.PI * 2)) * STRIPES.length) % STRIPES.length];
  });
  geo.rotateY(0.6);
  return { geo, R };
}

// 2. הטיילת: גלגל ים מתנפח, אדום-לבן, מתגלגל על הצד
export function swimRing() {
  const R = 0.5, tube = 0.16;
  const parts = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const g = new THREE.TorusGeometry(R - tube, tube, 7, 4, (Math.PI * 2) / n);
    g.rotateZ((i * Math.PI * 2) / n);
    parts.push(paint(g, i % 2 ? '#FFF4E2' : '#E63946'));
  }
  // חבל אחיזה לבן סביב הגלגל
  parts.push(paint(new THREE.TorusGeometry(R - tube + 0.005, 0.018, 4, 24), '#F2EBDD'));
  const geo = merge(parts);
  geo.rotateY(Math.PI / 2); // מישור YZ: מתגלגל לאורך Z
  geo.rotateZ(0.45); // מתנדנד קצת על הצד, כמו גלגל ים אמיתי, כדי שגם מלפנים יראו את החור
  return { geo, R };
}

// 3. רוטשילד: כדור גומי של כלב, צהוב-ירוק עם פס כחול
export function dogBall() {
  const R = 0.32;
  const geo = coloredSphere(R, 12, 8, (x, y, z) => {
    const band = Math.abs(Math.sin(Math.atan2(y, z) * 2) * R - x) < 0.06;
    return band ? '#2D6CDF' : '#C9E33B';
  });
  return { geo, R };
}

// 4. יפו: כד חרס עתיק מהפשפשים, מתגלגל על הצד
export function clayJar() {
  const pts = [
    [0.0, -0.36], [0.16, -0.36], [0.27, -0.24], [0.31, -0.06], [0.29, 0.1],
    [0.2, 0.22], [0.11, 0.28], [0.11, 0.36], [0.15, 0.4], [0.0, 0.4],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const body = paint(new THREE.LatheGeometry(pts, 9), '#C0643A');
  // פס מצויר סביב הבטן
  const stripe = paint(new THREE.CylinderGeometry(0.315, 0.315, 0.06, 9, 1, true), '#3A2A22');
  stripe.translate(0, -0.04, 0);
  const handles = [-1, 1].map((s) => {
    const h = new THREE.TorusGeometry(0.08, 0.025, 4, 8, Math.PI);
    h.rotateZ(s > 0 ? -Math.PI / 2 : Math.PI / 2);
    h.translate(s * 0.2, 0.25, 0);
    return paint(h, '#A8552F');
  });
  const geo = merge([body, stripe, ...handles]);
  geo.rotateZ(Math.PI / 2); // שוכב על הצד: ציר הכד לאורך X
  return { geo, R: 0.31 };
}

// 5. שוק הכרמל: אבטיח שהתגלגל מהערימה (הציר הארוך לאורך X)
export function rollingMelon() {
  const r = 0.3;
  const geo = coloredSphere(r, 14, 8, (x, y, z) => {
    const band = Math.floor(((Math.atan2(y, z) + Math.PI) / (Math.PI * 2)) * 14) % 2;
    return band ? '#2F5E2A' : '#7DAE55';
  }, 1.35, 0.92, 0.92);
  return { geo, R: r * 0.92 };
}

// 6. דיזנגוף סנטר: כדור גומי אדום של ילד, עם נקודות לבנות
const DOTS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  [0.58, 0.58, 0.58], [-0.58, 0.58, -0.58], [0.58, -0.58, -0.58], [-0.58, -0.58, 0.58]];
export function kidBall() {
  const R = 0.34;
  const geo = coloredSphere(R, 16, 10, (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    const dot = DOTS.some(([a, b, c]) => (x * a + y * b + z * c) / l > 0.93);
    return dot ? '#FFF4E2' : '#E63946';
  });
  return { geo, R };
}

// 7. פלורנטין: חבית בירה ממתכת, מתגלגלת על הצד
export function beerKeg() {
  const r = 0.28, len = 0.56;
  const parts = [];
  parts.push(cyl(r, r, len, '#AEB4BC', 12, 0, -len / 2, 0));
  // טבעות מחוזקות בקצוות ובאמצע
  for (const y of [-len / 2 + 0.02, -0.07, 0.07, len / 2 - 0.02]) {
    const t = new THREE.TorusGeometry(r, 0.022, 4, 14);
    t.rotateX(Math.PI / 2);
    t.translate(0, y, 0);
    parts.push(paint(t, '#7D848E'));
  }
  // מכסה עליון עם ברז
  parts.push(cyl(0.05, 0.05, 0.05, '#2A2D38', 6, 0, len / 2, 0));
  // תווית צהובה (בלי מותג)
  const label = new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.1, 12, 1, true, 0, Math.PI * 0.7);
  label.translate(0, 0.17, 0);
  parts.push(paint(label, '#FFC93C'));
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2); // ציר החבית לאורך X
  return { geo, R: r };
}

// ---------- סבב 2: חלופות לארבעת המכשולים הפתוחים ----------
const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, 0); const p = g.attributes.position; const out = [];
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; if (!out.some((o) => Math.hypot(o[0] - v[0], o[1] - v[1], o[2] - v[2]) < 0.01)) out.push(v); }
  return out; })();

// רוטשילד א: כדור גדול של כלב (כמו כדור טניס ענק, עם תפר לבן)
export function bigDogBall() {
  const R = 0.36;
  const geo = coloredSphere(R, 28, 18, (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    const seam = Math.abs(x / l - 0.55 * Math.cos(2 * Math.atan2(y, z))) < 0.07;
    return seam ? '#FFFFFF' : '#C9E33B';
  });
  return { geo, R };
}
// רוטשילד ב: גלגל אופניים שהשתחרר, מתנדנד מעט על הצד
export function bikeWheel() {
  const R = 0.36;
  const parts = [paint(new THREE.TorusGeometry(R - 0.03, 0.035, 5, 20), '#1E2028'), paint(new THREE.TorusGeometry(R - 0.07, 0.012, 4, 20), '#B8BEC6')];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; parts.push(rod([0, 0, 0], [Math.cos(a) * (R - 0.07), Math.sin(a) * (R - 0.07), 0], 0.006, '#C9CED6', 3)); }
  const hub = new THREE.CylinderGeometry(0.035, 0.035, 0.1, 8); hub.rotateX(Math.PI / 2); parts.push(paint(hub, '#7D848E'));
  const geo = merge(parts);
  geo.rotateY(Math.PI / 2);
  geo.rotateZ(0.45);
  return { geo, R };
}
// יפו א: גליל שטיח פרסי שמתגלגל
export function carpetRoll() {
  const r = 0.24, len = 1.0;
  const parts = [];
  const bands = ['#8E1F2B', '#C98A2E', '#8E1F2B', '#1F3A5F', '#8E1F2B', '#1F3A5F', '#8E1F2B', '#C98A2E', '#8E1F2B'];
  const w = len / bands.length;
  bands.forEach((c, i) => { const g = new THREE.CylinderGeometry(r, r, w, 10); g.translate(0, -len / 2 + w * (i + 0.5), 0); parts.push(paint(g, c)); });
  // הקצוות: ספירלה של השטיח המגולגל (טבעות בגוונים מתחלפים) וציציות
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) { const t = new THREE.RingGeometry(r * (k / 4), r * ((k + 1) / 4), 10); t.rotateX(s * -Math.PI / 2); t.translate(0, s * (len / 2 + 0.002 + k * 0.001), 0); parts.push(paint(t, k % 2 ? '#C98A2E' : '#6E1820')); }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; parts.push(rod([Math.cos(a) * r * 0.8, s * len / 2, Math.sin(a) * r * 0.8], [Math.cos(a) * r * 0.85, s * (len / 2 + 0.07), Math.sin(a) * r * 0.85], 0.012, '#F2E6CC', 3)); }
  }
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: r };
}
// יפו ב: פוף עור מרוקאי, מתגלגל על הצד
export function leatherPouf() {
  const r = 0.32, h = 0.34;
  const parts = [cyl(r, r, h, '#9A5B2E', 12, 0, -h / 2, 0)];
  for (const y of [-h / 2 + 0.03, h / 2 - 0.03]) { const t = new THREE.TorusGeometry(r, 0.03, 4, 14); t.rotateX(Math.PI / 2); t.translate(0, y, 0); parts.push(paint(t, '#6E3E1E')); }
  for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; parts.push(rod([0, s * (h / 2 + 0.003), 0], [Math.cos(a) * r * 0.8, s * (h / 2 + 0.003), Math.sin(a) * r * 0.8], 0.012, '#E8C77A', 3)); } }
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: r };
}
// דיזנגוף א: כדור כדורסל מחנות הספורט
export function basketball() {
  const R = 0.32;
  const geo = coloredSphere(R, 28, 18, (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    const nx = x / l, ny = y / l, nz = z / l;
    const line = Math.abs(nx) < 0.06 || Math.abs(ny) < 0.06 || Math.abs(Math.hypot(ny, nz) - 0.8) < 0.06;
    return line ? '#1B1B1B' : '#E2711D';
  });
  geo.rotateZ(0.4);
  return { geo, R };
}
// פלורנטין א: כדורגל רחוב שחור-לבן
export function streetFootball() {
  const R = 0.32;
  const geo = coloredSphere(R, 28, 18, (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    const dot = ICO.some(([a, b, c]) => (x * a + y * b + z * c) / (l * Math.hypot(a, b, c)) > 0.94);
    return dot ? '#1B1B1B' : '#F4F1EA';
  });
  return { geo, R };
}

export const ROUND2 = [
  { name: 'רוטשילד א: כדור גדול של כלב', build: bigDogBall, ground: '#CDBFA6' },
  { name: 'רוטשילד ב: גלגל אופניים', build: bikeWheel, ground: '#CDBFA6' },
  { name: 'יפו א: גליל שטיח פרסי', build: carpetRoll, ground: '#D8C3A0' },
  { name: 'יפו ב: פוף עור מרוקאי', build: leatherPouf, ground: '#D8C3A0' },
  { name: 'דיזנגוף א: כדור כדורסל', build: basketball, ground: '#D9D4CA' },
  { name: 'דיזנגוף ב: כדור אדום של ילד', build: kidBall, ground: '#D9D4CA' },
  { name: 'פלורנטין א: כדורגל רחוב', build: streetFootball, ground: '#5E5A58', night: true },
  { name: 'פלורנטין ב: חבית בירה', build: beerKeg, ground: '#5E5A58', night: true },
];

// ---------- סבב 3: רעיונות נוספים ליפו, לדיזנגוף סנטר ולפלורנטין ----------
// יפו ג: חבית עץ קטנה מהנמל הישן, מתגלגלת על הצד
export function woodBarrel() {
  const pts = [[0, -0.27], [0.22, -0.27], [0.27, -0.12], [0.285, 0], [0.27, 0.12], [0.22, 0.27], [0, 0.27]].map(([x, y]) => new THREE.Vector2(x, y));
  const parts = [];
  const n = 12;
  for (let i = 0; i < n; i++) { // לוחות עץ בגוונים מתחלפים
    const g = new THREE.LatheGeometry(pts, 1, (i / n) * Math.PI * 2, (Math.PI * 2) / n);
    parts.push(paint(g, i % 2 ? '#8A5A2B' : '#A06A35'));
  }
  for (const y of [-0.2, 0.2]) { const t = new THREE.TorusGeometry(0.262, 0.018, 4, 16); t.rotateX(Math.PI / 2); t.translate(0, y, 0); parts.push(paint(t, '#3A3A40')); }
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: 0.285 };
}
// יפו ד: מגש נחושת עגול מהפשפשים, מתגלגל על השפה ומתנדנד
export function copperTray() {
  const R = 0.38;
  const parts = [];
  const disc = new THREE.CylinderGeometry(R, R, 0.035, 18); disc.rotateX(Math.PI / 2); parts.push(paint(disc, '#C27A3A'));
  const rim = new THREE.TorusGeometry(R - 0.01, 0.025, 4, 18); parts.push(paint(rim, '#A4622B'));
  for (const rr of [0.12, 0.24]) { const t = new THREE.TorusGeometry(rr, 0.01, 3, 16); t.translate(0, 0, 0.02); parts.push(paint(t, '#8E4F22')); }
  const geo = merge(parts);
  geo.rotateY(Math.PI / 2);
  geo.rotateZ(0.45);
  return { geo, R };
}
// דיזנגוף ג: כדור דיסקו שנפל מחנות רטרו
export function discoBall() {
  const R = 0.32;
  const geo = coloredSphere(R, 16, 12, (x, y, z) => {
    const h = Math.abs(Math.sin(x * 91.3 + y * 47.1 + z * 73.7));
    return h > 0.66 ? '#F4F6FA' : h > 0.33 ? '#B9C2CF' : '#8D97A6';
  });
  return { geo, R };
}
// דיזנגוף ד: גליל נייר עטיפה צבעוני מחנות מתנות
export function wrapRoll() {
  const r = 0.17, len = 0.95;
  const parts = [];
  const n = 10;
  for (let i = 0; i < n; i++) { const g = new THREE.CylinderGeometry(r, r, len / n, 10); g.translate(0, -len / 2 + (len / n) * (i + 0.5), 0); parts.push(paint(g, i % 2 ? '#FFC93C' : '#E84A8A')); }
  for (const sd of [-1, 1]) { const c = new THREE.CircleGeometry(r * 0.45, 8); c.rotateX(sd * -Math.PI / 2); c.translate(0, sd * (len / 2 + 0.002), 0); parts.push(paint(c, '#B08A5A')); }
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: r };
}
// פלורנטין ג: צמיג של קטנוע שהתגלגל, מתנדנד מעט על הצד
export function scooterTire() {
  const R = 0.32, tube = 0.1;
  const parts = [paint(new THREE.TorusGeometry(R - tube, tube, 8, 18), '#22242B')];
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; const b = box(0.025, 0.022, 0.13, '#15161B'); b.translate(0, -0.011, 0); b.rotateZ(a - Math.PI / 2); b.translate(Math.cos(a) * (R + 0.003), Math.sin(a) * (R + 0.003), 0); parts.push(b); }
  const hub = new THREE.CylinderGeometry(R - tube - 0.04, R - tube - 0.04, 0.12, 12); hub.rotateX(Math.PI / 2); parts.push(paint(hub, '#9AA1AB'));
  const geo = merge(parts);
  geo.rotateY(Math.PI / 2);
  geo.rotateZ(0.35);
  return { geo, R };
}
// פלורנטין ד: פח אשפה מפלסטיק ירוק שנפל ומתגלגל
export function trashBin() {
  const r = 0.27, len = 0.62;
  const parts = [cyl(r, r * 0.88, len, '#2E7D4F', 10, 0, -len / 2, 0)];
  for (const y of [-len / 2 + 0.04, len / 2 - 0.05]) { const t = new THREE.TorusGeometry(r * (y > 0 ? 1.0 : 0.9), 0.02, 4, 12); t.rotateX(Math.PI / 2); t.translate(0, y, 0); parts.push(paint(t, '#25653F')); }
  const opening = new THREE.CircleGeometry(r * 0.93, 10); opening.rotateX(-Math.PI / 2); opening.translate(0, len / 2 + 0.002, 0); parts.push(paint(opening, '#1A2A20'));
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: r };
}

export const ROUND3 = [
  { name: 'יפו ג: חבית עץ', build: woodBarrel, ground: '#D8C3A0' },
  { name: 'יפו ד: מגש נחושת', build: copperTray, ground: '#D8C3A0' },
  { name: 'דיזנגוף ג: כדור דיסקו', build: discoBall, ground: '#D9D4CA' },
  { name: 'דיזנגוף ד: גליל נייר עטיפה', build: wrapRoll, ground: '#D9D4CA' },
  { name: 'פלורנטין ג: צמיג קטנוע', build: scooterTire, ground: '#5E5A58', night: true },
  { name: 'פלורנטין ד: פח אשפה', build: trashBin, ground: '#5E5A58', night: true },
];

// ---------- סבב 4: עוד רעיונות ליפו ----------
// יפו ה: דרבוקה (תוף) מהפשפשים, שוכבת על הצד ומתגלגלת
export function darbuka() {
  const pts = [[0, -0.34], [0.12, -0.34], [0.13, -0.2], [0.1, -0.06], [0.18, 0.06], [0.26, 0.16], [0.27, 0.26], [0.26, 0.3], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = paint(new THREE.LatheGeometry(pts, 12), '#B8862E');
  const parts = [body];
  // עור התוף למעלה, ופסי עיטור
  const skin = new THREE.CircleGeometry(0.255, 12); skin.rotateX(-Math.PI / 2); skin.translate(0, 0.302, 0); parts.push(paint(skin, '#EFE2C4'));
  for (const [y, rr, c] of [[0.2, 0.268, '#7A1F2B'], [0.1, 0.22, '#1F3A5F'], [-0.28, 0.125, '#7A1F2B']]) { const t = new THREE.TorusGeometry(rr, 0.016, 4, 14); t.rotateX(Math.PI / 2); t.translate(0, y, 0); parts.push(paint(t, c)); }
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: 0.27 };
}
// יפו ו: סלסלת נצרים עגולה מהשוק, שוכבת על הצד ומתגלגלת
export function wickerBasket() {
  const r = 0.3, h = 0.4;
  const parts = [];
  const n = 8;
  for (let i = 0; i < n; i++) { const g = new THREE.CylinderGeometry(r, r * 0.85, h / n, 12, 1, true); g.translate(0, -h / 2 + (h / n) * (i + 0.5), 0); parts.push(paint(g, i % 2 ? '#C8A060' : '#A97F42')); }
  const bottom = new THREE.CircleGeometry(r * 0.85, 12); bottom.rotateX(Math.PI / 2); bottom.translate(0, -h / 2, 0); parts.push(paint(bottom, '#9A7238'));
  const rim = new THREE.TorusGeometry(r, 0.03, 4, 14); rim.rotateX(Math.PI / 2); rim.translate(0, h / 2, 0); parts.push(paint(rim, '#8A6430'));
  const inside = new THREE.CylinderGeometry(r * 0.96, r * 0.82, h * 0.98, 12, 1, true); inside.scale(-1, 1, 1); parts.push(paint(inside, '#6E5028'));
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: r };
}

export const ROUND4 = [
  { name: 'יפו: גליל שטיח פרסי', build: carpetRoll, ground: '#D8C3A0' },
  { name: 'יפו: חבית עץ', build: woodBarrel, ground: '#D8C3A0' },
  { name: 'יפו: דרבוקה', build: darbuka, ground: '#D8C3A0' },
  { name: 'יפו: סלסלת נצרים', build: wickerBasket, ground: '#D8C3A0' },
];

// ---------- סבב 5: דרבוקה וסלסלה בצבעים בולטים יותר ----------
// דרבוקה מעוטרת: גוף כחול-טורקיז עם פסי זהב ואדום, כמו דרבוקות מצוירות בשוק
export function darbukaBright() {
  const pts = [[0, -0.34], [0.12, -0.34], [0.13, -0.2], [0.1, -0.06], [0.18, 0.06], [0.26, 0.16], [0.27, 0.26], [0.26, 0.3], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y));
  const parts = [];
  const n = 12;
  for (let i = 0; i < n; i++) parts.push(paint(new THREE.LatheGeometry(pts, 1, (i / n) * Math.PI * 2, (Math.PI * 2) / n), i % 2 ? '#12A4B4' : '#1B6F8A'));
  const skin = new THREE.CircleGeometry(0.255, 12); skin.rotateX(-Math.PI / 2); skin.translate(0, 0.302, 0); parts.push(paint(skin, '#F4E8CC'));
  for (const [y, rr, c] of [[0.24, 0.272, '#FFC93C'], [0.16, 0.262, '#E63946'], [0.08, 0.2, '#FFC93C'], [-0.12, 0.125, '#FFC93C'], [-0.3, 0.128, '#E63946']]) { const t = new THREE.TorusGeometry(rr, 0.018, 4, 14); t.rotateX(Math.PI / 2); t.translate(0, y, 0); parts.push(paint(t, c)); }
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: 0.27 };
}
// סלסלה צבעונית: נצרים טבעיים עם פסים צבועים בכתום, טורקיז וסגול
export function wickerBright() {
  const r = 0.3, h = 0.4;
  const parts = [];
  const cols = ['#C8A060', '#E8742A', '#C8A060', '#12A4B4', '#C8A060', '#8E3FA8', '#C8A060', '#E8742A'];
  const n = cols.length;
  cols.forEach((c, i) => { const g = new THREE.CylinderGeometry(r, r * 0.85, h / n, 12, 1, true); g.translate(0, -h / 2 + (h / n) * (i + 0.5), 0); parts.push(paint(g, c)); });
  const bottom = new THREE.CircleGeometry(r * 0.85, 12); bottom.rotateX(Math.PI / 2); bottom.translate(0, -h / 2, 0); parts.push(paint(bottom, '#9A7238'));
  const rim = new THREE.TorusGeometry(r, 0.03, 4, 14); rim.rotateX(Math.PI / 2); rim.translate(0, h / 2, 0); parts.push(paint(rim, '#8A6430'));
  const inside = new THREE.CylinderGeometry(r * 0.96, r * 0.82, h * 0.98, 12, 1, true); inside.scale(-1, 1, 1); parts.push(paint(inside, '#6E5028'));
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: r };
}

export const ROUND5 = [
  { name: 'יפו: דרבוקה (חומה)', build: darbuka, ground: '#D8C3A0' },
  { name: 'יפו: דרבוקה מעוטרת', build: darbukaBright, ground: '#D8C3A0' },
  { name: 'יפו: סלסלת נצרים (טבעית)', build: wickerBasket, ground: '#D8C3A0' },
  { name: 'יפו: סלסלה צבעונית', build: wickerBright, ground: '#D8C3A0' },
];

// ---------- סבב 6: דרבוקה בגרסת ביניים ----------
// גוף חום-זהב כמו חרס, עם פסים רחבים בצבעים חזקים (טורקיז, אדום וזהב)
export function darbukaMid() {
  const pts = [[0, -0.34], [0.12, -0.34], [0.13, -0.2], [0.1, -0.06], [0.18, 0.06], [0.26, 0.16], [0.27, 0.26], [0.26, 0.3], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y));
  const parts = [paint(new THREE.LatheGeometry(pts, 12), '#B8862E')];
  const skin = new THREE.CircleGeometry(0.255, 12); skin.rotateX(-Math.PI / 2); skin.translate(0, 0.302, 0); parts.push(paint(skin, '#F4E8CC'));
  // פסים רחבים: גלילים קצרים בדיוק על קו הגוף
  const band = (y0, y1, c) => {
    const prof = pts.filter((v) => v.y >= y0 && v.y <= y1).map((v) => new THREE.Vector2(v.x + 0.006, v.y));
    const lerp = (y) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (y >= a.y && y <= b.y) return new THREE.Vector2(a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y)) + 0.006, y); } };
    const all = [lerp(y0), ...prof, lerp(y1)].filter(Boolean);
    parts.push(paint(new THREE.LatheGeometry(all, 12), c));
  };
  band(0.2, 0.28, '#12A4B4');
  band(0.12, 0.18, '#E63946');
  band(0.0, 0.05, '#12A4B4');
  band(-0.16, -0.1, '#E63946');
  band(-0.33, -0.27, '#12A4B4');
  for (const [y, rr] of [[0.19, 0.27], [0.065, 0.165]]) { const t = new THREE.TorusGeometry(rr, 0.012, 4, 14); t.rotateX(Math.PI / 2); t.translate(0, y, 0); parts.push(paint(t, '#FFC93C')); }
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: 0.27 };
}

export const ROUND6 = [
  { name: 'יפו: דרבוקה חומה', build: darbuka, ground: '#D8C3A0' },
  { name: 'יפו: דרבוקה בגרסת ביניים', build: darbukaMid, ground: '#D8C3A0' },
  { name: 'יפו: דרבוקה מעוטרת', build: darbukaBright, ground: '#D8C3A0' },
];

// ---------- סבב 7: כדור של ילד לדיזנגוף סנטר, בעיצוב שונה מכדור החוף ----------
// כדור גומי של חנות צעצועים: צבע אחד חזק (טורקיז) עם פס צהוב רחב סביבו ונקודות
export function toyBall() {
  const R = 0.32;
  const geo = coloredSphere(R, 24, 16, (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    if (Math.abs(y / l) < 0.2) return '#FFC93C';
    const dot = DOTS.some(([a, b, c]) => (x * a + y * b + z * c) / l > 0.95);
    return dot ? '#FFF4E2' : '#12A4B4';
  });
  geo.rotateZ(0.35);
  return { geo, R };
}
// כדור קפיצי שקוף-צבעוני בסגול, עם "ברק" בהיר ונצנצים בפנים
export function bouncyBall() {
  const R = 0.3;
  const g = coloredSphere(R, 20, 14, (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    if ((x * -0.5 + y * 0.7 + z * 0.5) / l > 0.9) return '#F3E6FF';
    const h = Math.abs(Math.sin(x * 61.3 + y * 37.1 + z * 53.7));
    return h > 0.93 ? '#FFC93C' : h > 0.86 ? '#7CF0E0' : '#9B4DDB';
  });
  return { geo: g, R };
}

export const ROUND7 = [
  { name: 'דיזנגוף: כדור צעצוע טורקיז', build: toyBall, ground: '#D9D4CA' },
  { name: 'דיזנגוף: כדור קפיצי סגול', build: bouncyBall, ground: '#D9D4CA' },
  { name: 'דיזנגוף: כדור כדורסל', build: basketball, ground: '#D9D4CA' },
  { name: 'דיזנגוף: כדור דיסקו', build: discoBall, ground: '#D9D4CA' },
];

// ---------- סבב 8: שלושת הכדורים לדיזנגוף סנטר, משופרים ----------
// צעצוע טורקיז: נקודות עגולות ונקיות (כדור עדין יותר), פס צהוב
const DOTS2 = [[0.0, 0.62, 0.78], [0.74, 0.62, -0.26], [-0.74, 0.62, -0.26], [0.0, -0.62, -0.78], [0.74, -0.62, 0.26], [-0.74, -0.62, 0.26]];
export function toyBall2() {
  const R = 0.32;
  const geo = coloredSphere(R, 36, 24, (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    if (Math.abs(y / l) < 0.17) return '#FFC93C';
    const dot = DOTS2.some(([a, b, c]) => (x * a + y * b + z * c) / (l * Math.hypot(a, b, c)) > 0.965);
    return dot ? '#FFF4E2' : '#12A4B4';
  });
  geo.rotateZ(0.35);
  return { geo, R };
}
// קפיצי סגול: פחות נצנצים, וברק אחד ברור
export function bouncyBall2() {
  const R = 0.3;
  const geo = coloredSphere(R, 30, 20, (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    if ((x * -0.5 + y * 0.7 + z * 0.5) / l > 0.92) return '#F3E6FF';
    const h = Math.abs(Math.sin(x * 61.3 + y * 37.1 + z * 53.7));
    return h > 0.985 ? '#FFC93C' : h > 0.97 ? '#7CF0E0' : (y / l > 0.3 ? '#A45BE3' : '#8A3FCC');
  });
  return { geo, R };
}
// דיסקו: מראות עם השתקפויות צבעוניות (ורוד, טורקיז, זהב), כדי שיבלוט מהרצפה הבהירה
export function discoBall2() {
  const R = 0.32;
  const geo = coloredSphere(R, 18, 12, (x, y, z) => {
    const h = Math.abs(Math.sin(x * 91.3 + y * 47.1 + z * 73.7));
    const k = Math.abs(Math.sin(x * 13.1 - y * 29.7 + z * 17.3));
    if (h > 0.975) return ['#FF5FA2', '#12A4B4', '#FFC93C'][Math.floor(k * 2.99)];
    return h > 0.55 ? '#F4F6FA' : h > 0.25 ? '#AEB8C6' : '#6F7A8A';
  });
  return { geo, R };
}

export const ROUND8 = [
  { name: 'דיזנגוף: כדור צעצוע טורקיז', build: toyBall2, ground: '#D9D4CA' },
  { name: 'דיזנגוף: כדור קפיצי סגול', build: bouncyBall2, ground: '#D9D4CA' },
  { name: 'דיזנגוף: כדור דיסקו', build: discoBall2, ground: '#D9D4CA' },
];

// ---------- סבב 9: עוד רעיונות לפלורנטין ----------
// דלי צבע של גרפיטי שהתהפך ומתגלגל, עם צבע שנזל על הדפנות
export function paintBucket() {
  const r = 0.26, h = 0.42;
  const parts = [cyl(r, r * 0.88, h, '#ECEFF3', 12, 0, -h / 2, 0)];
  const rim = new THREE.TorusGeometry(r, 0.02, 4, 14); rim.rotateX(Math.PI / 2); rim.translate(0, h / 2, 0); parts.push(paint(rim, '#C9CED6'));
  const paintIn = new THREE.CircleGeometry(r * 0.95, 12); paintIn.rotateX(-Math.PI / 2); paintIn.translate(0, h / 2 - 0.01, 0); parts.push(paint(paintIn, '#FF3D8B'));
  // נזילות צבע ורוד על הדופן, ותווית צהובה
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.3; const len = 0.08 + ((i * 37) % 5) * 0.035; parts.push(rod([Math.cos(a) * (r + 0.006), h / 2, Math.sin(a) * (r + 0.006)], [Math.cos(a) * (r * 0.97 + 0.006), h / 2 - len, Math.sin(a) * (r * 0.97 + 0.006)], 0.025, '#FF3D8B', 4)); }
  const label = new THREE.CylinderGeometry(r * 0.95 + 0.004, r * 0.93 + 0.004, 0.14, 12, 1, true); label.translate(0, -0.05, 0); parts.push(paint(label, '#FFC93C'));
  const handle = new THREE.TorusGeometry(r * 0.95, 0.01, 3, 12, Math.PI); handle.translate(0, h / 2, 0); parts.push(paint(handle, '#7D848E'));
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: r };
}
// תוף בס של להקה מהבר, שוכב על הצד ומתגלגל
export function bassDrum() {
  const r = 0.34, h = 0.3;
  const parts = [cyl(r, r, h, '#C0392B', 14, 0, -h / 2, 0)];
  for (const sd of [-1, 1]) {
    const head = new THREE.CircleGeometry(r * 0.96, 14); head.rotateX(sd * -Math.PI / 2); head.translate(0, sd * (h / 2 + 0.003), 0); parts.push(paint(head, '#F4F1EA'));
    const hoop = new THREE.TorusGeometry(r, 0.025, 4, 16); hoop.rotateX(Math.PI / 2); hoop.translate(0, sd * h / 2, 0); parts.push(paint(hoop, '#2A2D38'));
  }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; parts.push(rod([Math.cos(a) * (r + 0.01), -h / 2, Math.sin(a) * (r + 0.01)], [Math.cos(a) * (r + 0.01), h / 2, Math.sin(a) * (r + 0.01)], 0.008, '#D9D2C0', 3)); }
  // עיגול צבעוני על עור התוף (בלי שם להקה)
  const logo = new THREE.CircleGeometry(r * 0.4, 10); logo.rotateX(-Math.PI / 2); logo.translate(0, h / 2 + 0.006, 0); parts.push(paint(logo, '#FFC93C'));
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: r };
}
// חבית בירה עם פסים בולטים יותר (אדום וצהוב), כדי שלא תיבלע בחושך
export function beerKegBright() {
  const r = 0.28, len = 0.56;
  const parts = [cyl(r, r, len, '#C9CED6', 12, 0, -len / 2, 0)];
  for (const y of [-len / 2 + 0.02, len / 2 - 0.02]) { const t = new THREE.TorusGeometry(r, 0.026, 4, 14); t.rotateX(Math.PI / 2); t.translate(0, y, 0); parts.push(paint(t, '#E63946')); }
  const label = new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.16, 12, 1, true); label.translate(0, 0, 0); parts.push(paint(label, '#FFC93C'));
  parts.push(cyl(0.05, 0.05, 0.05, '#2A2D38', 6, 0, len / 2, 0));
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return { geo, R: r };
}

export const ROUND9 = [
  { name: 'פלורנטין: כדורגל רחוב', build: streetFootball, ground: '#5E5A58', night: true },
  { name: 'פלורנטין: חבית בירה בולטת', build: beerKegBright, ground: '#5E5A58', night: true },
  { name: 'פלורנטין: דלי צבע של גרפיטי', build: paintBucket, ground: '#5E5A58', night: true },
  { name: 'פלורנטין: תוף בס של להקה', build: bassDrum, ground: '#5E5A58', night: true },
];

export const ROLLERS = [
  { id: 'harbor', name: 'הנמל (קיים): כדור חוף', build: beachBall, ground: '#C8A06A' },
  { id: 'promenade', name: 'הטיילת: גלגל ים מתנפח', build: swimRing, ground: '#E3D3B5' },
  { id: 'rothschild', name: 'רוטשילד: כדור גומי של כלב', build: dogBall, ground: '#CDBFA6' },
  { id: 'jaffa', name: 'יפו: כד חרס עתיק', build: clayJar, ground: '#D8C3A0' },
  { id: 'carmel', name: 'שוק הכרמל: אבטיח שהתגלגל', build: rollingMelon, ground: '#B8B2A6' },
  { id: 'dizengoff', name: 'דיזנגוף סנטר: כדור של ילד', build: kidBall, ground: '#D9D4CA' },
  { id: 'florentin', name: 'פלורנטין: חבית בירה', build: beerKeg, ground: '#5E5A58' },
];

// תצוגה: מכשול אחד על רצפת השלב שלו, עם קווי נתיבים וצל
export function render(renderer, idx, view, roll = 0, list = ROLLERS) {
  const def = list[idx];
  const s = new THREE.Scene();
  renderer.setClearColor(def.id === 'florentin' || def.night ? '#2A2F45' : '#CFE6EE');
  s.add(new THREE.HemisphereLight('#ffffff', '#8a7a62', 1.3));
  const d = new THREE.DirectionalLight('#fff3dd', 1.5); d.position.set(4, 8, 6); s.add(d);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 60), new THREE.MeshLambertMaterial({ color: def.ground }));
  fl.rotation.x = -Math.PI / 2; s.add(fl);
  for (const x of [-3.45, -1.15, 1.15, 3.45]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 60), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.12 }));
    l.rotation.x = -Math.PI / 2; l.position.set(x, 0.01, 0); s.add(l);
  }
  const { geo, R } = def.build();
  const m = mesh(geo);
  m.position.y = R;
  m.rotation.x = roll;
  const sh = new THREE.Mesh(new THREE.CircleGeometry(R * 0.9, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1b2333, transparent: true, opacity: 0.22, depthWrite: false }));
  sh.position.y = 0.02;
  s.add(m, sh);
  const c = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  if (view === 'close') { c.position.set(1.4, 0.9, 1.8); c.lookAt(0, 0.3, 0); }
  else { c.position.set(0, 2.4, 7); c.lookAt(0, 0.5, 0); }
  renderer.render(s, c);
}
