// כלים ליצירת גאומטריית Low-poly בקוד: כל המודלים במשחק הם עבודה מקורית של הפרויקט.
// כל חלק נצבע בצבע קודקודים (vertex colors), וחלקים מאוחדים לגאומטריה אחת = מעט קריאות ציור.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const tmpColor = new THREE.Color();

// צובע גאומטריה בצבע אחיד, עם הצללה קלה לפי כיוון הפאה (מראה "מדבקה" שטוח)
export function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const count = g.attributes.position.count;
  const colors = new Float32Array(count * 3);
  tmpColor.set(color);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

// קופסה צבועה, ממוקמת לפי תחתית (y = רצפה)
export function box(w, h, d, color, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return paint(g, color);
}

export function cyl(rTop, rBottom, h, color, seg = 6, x = 0, y = 0, z = 0) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg);
  g.translate(x, y + h / 2, z);
  return paint(g, color);
}

export function cone(r, h, color, seg = 6, x = 0, y = 0, z = 0) {
  const g = new THREE.ConeGeometry(r, h, seg);
  g.translate(x, y + h / 2, z);
  return paint(g, color);
}

export function ball(r, color, x = 0, y = 0, z = 0, detail = 0) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  g.translate(x, y, z);
  return paint(g, color);
}

// גג משולש (מנסרה) לאורך ציר Z
export function gable(w, h, d, color, x = 0, y = 0, z = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  g.translate(x, y, z - d / 2);
  return paint(g, color);
}

// מוט עגול בין שתי נקודות (לשלדות, חכות, חוטים)
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
export function rod(a, b, r, color, seg = 5) {
  _a.set(...a);
  _b.set(...b);
  const len = _a.distanceTo(_b);
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
  _q.setFromUnitVectors(_up, _b.clone().sub(_a).normalize());
  g.applyQuaternion(_q);
  g.translate((_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2);
  return paint(g, color);
}

// טבעת (גלגל), במישור YZ כברירת מחדל: מתאים לאופניים שנוסעים לאורך ציר Z
export function ring(radius, tube, color, x = 0, y = 0, z = 0, radial = 5, tubular = 14, axis = 'x') {
  const g = new THREE.TorusGeometry(radius, tube, radial, tubular);
  if (axis === 'x') g.rotateY(Math.PI / 2);
  if (axis === 'y') g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  return paint(g, color);
}

// הזזה / סיבוב של גאומטריה צבועה
export function moved(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  if (rx) geo.rotateX(rx);
  if (ry) geo.rotateY(ry);
  if (rz) geo.rotateZ(rz);
  geo.translate(x, y, z);
  return geo;
}

export function merge(geos) {
  const m = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return m;
}

// חומר משותף לכל המודלים: צבעי קודקודים + הצללה שטוחה
let sharedMat = null;
export function material() {
  if (!sharedMat) {
    sharedMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  }
  return sharedMat;
}

// ---------- אור בלילה (פלורנטין) ----------
// ניאון ונורות: זוהרים בעצמם, לא מושפעים מהאור בסצנה
let glowMat = null;
export function glowMaterial() {
  if (!glowMat) glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  return glowMat;
}
// הילה רכה סביב ניאון ופנסים: שקופה ומוסיפה אור
let haloMat = null;
export function haloMaterial() {
  if (!haloMat) {
    haloMat = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false,
    });
  }
  return haloMat;
}
// מאחד שלוש רשימות (רגיל, זוהר, הילה) לגאומטריה אחת עם שלוש קבוצות חומר. mesh() מזהה אותה לבד
export function mergeLit(solid, glow = [], halo = []) {
  const lists = [solid, glow, halo].map((l) => (l.length ? l : [box(0.001, 0.001, 0.001, '#000000', 0, -50, 0)]));
  const g = mergeGeometries(lists.map((l) => merge(l)), true);
  g.userData.lit = true;
  return g;
}

export function mesh(geo) {
  if (geo.userData && geo.userData.lit) {
    const lm = new THREE.Mesh(geo, [material(), glowMaterial(), haloMaterial()]);
    lm.matrixAutoUpdate = true;
    return lm;
  }
  const m = new THREE.Mesh(geo, material());
  m.matrixAutoUpdate = true;
  return m;
}

// קו מתאר כהה (Inverted hull): משמש רק לדמות, כדי לשמור על ביצועים
let outlineMat = null;
export function outlineMaterial() {
  if (!outlineMat) {
    outlineMat = new THREE.MeshBasicMaterial({ color: 0x1b2333, side: THREE.BackSide });
  }
  return outlineMat;
}
