// הבונוסים: מגן, סקייטבורד ומגנט. גם הפריט שמרחף במסלול וגם מה שרואים על הדמות בזמן שהבונוס פעיל.
// הכל צורות Low-poly מקוריות שנבנות בקוד.
import * as THREE from 'three';
import { box, ball, ring, merge, paint } from './kit.js';

export const BONUS_TYPES = ['shield', 'skate', 'magnet'];

// מגן: תג משושה כחול עם מסגרת זהב
function shieldGeo() {
  const parts = [];
  const g = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 6);
  g.rotateX(Math.PI / 2);
  parts.push(paint(g, '#FFC93C'));
  const f = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 6);
  f.rotateX(Math.PI / 2);
  parts.push(paint(f, '#12A4B4'));
  parts.push(box(0.08, 0.3, 0.16, '#FFFFFF', 0, -0.15, 0));
  parts.push(box(0.26, 0.08, 0.16, '#FFFFFF', 0, -0.04, 0));
  return merge(parts);
}

// לב: לב אדום עבה עם ברק לבן (בונוס "לב")
function heartGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.34);
  s.bezierCurveTo(-0.08, -0.26, -0.4, -0.06, -0.4, 0.12);
  s.bezierCurveTo(-0.4, 0.3, -0.2, 0.38, 0, 0.22);
  s.bezierCurveTo(0.2, 0.38, 0.4, 0.3, 0.4, 0.12);
  s.bezierCurveTo(0.4, -0.06, 0.08, -0.26, 0, -0.34);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -0.07);
  g.deleteAttribute('uv');
  return merge([paint(g, '#E63946'), box(0.07, 0.12, 0.05, '#FFFFFF', -0.2, 0.1, 0.12)]);
}

// סקייטבורד: קרש עם קצוות מורמים וארבעה גלגלים
export function skateGeo(scale = 1) {
  const parts = [];
  parts.push(box(0.26, 0.05, 0.62, '#FF6B35', 0, 0.12, 0));
  for (const s of [-1, 1]) {
    const tip = box(0.26, 0.05, 0.16, '#FF6B35', 0, 0, 0);
    tip.rotateX(s * 0.45);
    tip.translate(0, 0.15, s * 0.36);
    parts.push(tip);
  }
  parts.push(box(0.27, 0.012, 0.5, '#1B2333', 0, 0.17, 0)); // נייר זכוכית
  for (const z of [-0.2, 0.2]) {
    parts.push(box(0.2, 0.04, 0.05, '#8D99A6', 0, 0.08, z));
    for (const x of [-0.12, 0.12]) parts.push(ring(0.045, 0.025, '#FFF4E2', x, 0.05, z, 4, 8, 'x'));
  }
  const g = merge(parts);
  g.scale(scale, scale, scale);
  return g;
}

// מגנט: פרסה אדומה עם קצוות כסופים
export function magnetGeo(scale = 1) {
  const parts = [];
  const arc = new THREE.TorusGeometry(0.2, 0.08, 5, 10, Math.PI);
  arc.rotateZ(Math.PI);
  parts.push(paint(arc, '#E63946'));
  for (const s of [-1, 1]) {
    parts.push(box(0.16, 0.2, 0.16, '#E63946', s * 0.2, 0, 0));
    parts.push(box(0.17, 0.1, 0.17, '#DDE3E8', s * 0.2, 0.2, 0));
  }
  const g = merge(parts);
  g.translate(0, -0.05, 0);
  g.scale(scale, scale, scale);
  return g;
}

// הפריט במסלול: הסמל + טבעת זהב סביבו, כדי שיבלוט מול הגלידות
export function buildBonusPickup(type) {
  let icon;
  if (type === 'shield') icon = shieldGeo();
  else if (type === 'skate') {
    icon = skateGeo(1.1);
    icon.rotateX(-Math.PI / 2.6);
    icon.translate(0, -0.12, 0);
  } else if (type === 'heart') icon = heartGeo();
  else icon = magnetGeo(1.25);
  const halo = ring(0.55, 0.05, '#FFC93C', 0, 0, 0, 4, 20, 'z');
  const base = ball(0.09, '#FFFFFF', 0, -0.62, 0);
  return merge([icon, halo, base]);
}

// בועת מגן סביב הדמות
export function buildShieldBubble() {
  const g = new THREE.IcosahedronGeometry(1.15, 1);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    color: '#7FE3EE', transparent: true, opacity: 0.22, depthWrite: false,
  }));
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({
    color: '#FFFFFF', transparent: true, opacity: 0.55,
  }));
  m.add(edge);
  m.position.y = 0.9;
  return m;
}

// קונפטי: מאגר אחד של ריבועים קטנים, לנקודת השמירה ולקו הסיום
export class Confetti {
  // minY: פיסה שיורדת מתחת לגובה הזה נעלמת, כדי שהקונפטי לא יסתיר מכשולים
  constructor(scene, count = 140, minY = 2.5) {
    this.minY = minY;
    const geo = new THREE.PlaneGeometry(0.24, 0.15);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count);
    this.mesh.frustumCulled = false;
    this.count = count;
    this.parts = [];
    const cols = ['#FF6B35', '#12A4B4', '#FFC93C', '#E63946', '#FFFFFF', '#2E9E5B'].map((c) => new THREE.Color(c));
    for (let i = 0; i < count; i++) {
      this.mesh.setColorAt(i, cols[i % cols.length]);
      this.parts.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: Math.random() * 10 });
    }
    this.mesh.visible = false;
    this.t = 99;
    this.dummy = new THREE.Object3D();
    scene.add(this.mesh);
  }

  // z = נקודת הפיצוץ, vz = מהירות קדימה (כדי שהקונפטי "ירוץ" יחד עם הדמות ויישאר מול המצלמה)
  burst(x, y, z, vz = 0) {
    this.t = 0;
    this.mesh.visible = true;
    for (const q of this.parts) {
      q.p.set(x + (Math.random() - 0.5) * 7, y + Math.random() * 2.5, z + (Math.random() - 0.5) * 4);
      q.v.set((Math.random() - 0.5) * 5, 1 + Math.random() * 3.5, vz * (0.85 + Math.random() * 0.3));
      q.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    }
  }

  update(dt) {
    if (!this.mesh.visible) return;
    this.t += dt;
    if (this.t > 2.6) { this.mesh.visible = false; return; }
    const d = this.dummy;
    this.parts.forEach((q, i) => {
      q.v.y = Math.max(-1.6, q.v.y - 4 * dt); // מרחף למטה לאט, כמו נייר
      q.v.x *= 1 - 1.5 * dt;
      q.v.z *= 1 - 0.35 * dt;
      q.p.addScaledVector(q.v, dt);
      q.r.x += q.s * dt;
      q.r.y += q.s * 0.7 * dt;
      d.position.copy(q.p);
      d.rotation.copy(q.r);
      // נעלם בהדרגה כשמתקרב לגובה המכשולים
      d.scale.setScalar(Math.max(0, Math.min(1, (q.p.y - this.minY) / 0.6)));
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
