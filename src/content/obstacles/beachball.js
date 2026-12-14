// כדור חוף שמתגלגל לעבר הדמות: הפגיעה הרכה של ההדרכה, שמדגימה איך לב מתרוקן.
// מודל מקורי בקוד: כדור Low-poly עם פלחים צבעוניים.
import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { mesh } from '../../art/kit.js';

const R = 0.48;
const STRIPES = ['#E63946', '#FFF4E2', '#12A4B4', '#FFF4E2', '#FFC93C', '#FFF4E2'];

function ballGeometry() {
  const g = new THREE.SphereGeometry(R, 12, 8).toNonIndexed();
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  // כל משולש נצבע לפי הפלח (קו האורך) של מרכזו; הקטבים לבנים
  for (let i = 0; i < pos.count; i += 3) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 3; k++) { x += pos.getX(i + k); y += pos.getY(i + k); z += pos.getZ(i + k); }
    const ang = Math.atan2(z, x) + Math.PI;
    const seg = Math.floor((ang / (Math.PI * 2)) * STRIPES.length) % STRIPES.length;
    c.set(Math.abs(y / 3) > R * 0.82 ? '#FFFFFF' : STRIPES[seg]);
    for (let k = 0; k < 3; k++) colors.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

let geo = null;
const shadowGeo = new THREE.CircleGeometry(R * 0.9, 12).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x1b2333, transparent: true, opacity: 0.22, depthWrite: false });

export const beachBall = {
  id: 'beachBall',
  kind: 'block',
  noPop: true,
  hitbox: { yMin: 0, yMax: R * 2, depth: R * 2 },
  moveSpeed: () => CONFIG.tutorial.ballRollSpeed,
  buildObject() {
    if (!geo) geo = ballGeometry();
    const root = new THREE.Group();
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.y = 0.03;
    const ball = mesh(geo);
    ball.position.y = R;
    ball.rotation.y = 0.6; // שהפסים ייראו באלכסון
    root.add(shadow, ball);
    root.userData = { shadow, ball };
    return root;
  },
  // t = שניות עד שהרץ מגיע. הכדור מתגלגל לעברו, ונפגש איתו בדיוק בנקודת המכשול
  animate(root, { t }) {
    const { shadow, ball } = root.userData;
    const off = Math.max(0, t) * CONFIG.tutorial.ballRollSpeed;
    ball.position.z = -off;
    shadow.position.z = -off;
    ball.rotation.x = -off / R;
  },
};
