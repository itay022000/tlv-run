// הצעות למכשולים המתגלגלים באימון של כל דמות (טיוטה לאישור, לא בשימוש במשחק).
// כל מכשול הוא פונקציה נפרדת שמחזירה גאומטריה סביב מרכז הגלגול, כך שקל להחליף כל אחד מהם בנפרד.
// המכשול מתגלגל לעבר הדמות לאורך ציר Z, ולכן ציר הגלגול שלו הוא ציר X.
import * as THREE from 'three';
import { paint, ring, cyl, merge, mesh } from './src/art/kit.js';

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
export function render(renderer, idx, view, roll = 0) {
  const def = ROLLERS[idx];
  const s = new THREE.Scene();
  renderer.setClearColor(def.id === 'florentin' ? '#2A2F45' : '#CFE6EE');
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
