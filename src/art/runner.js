// הדמות: הרץ מהנמל (גרסה זמנית לשלב 1). גופייה, מכנסי ריצה קצרים ונעלי ריצה.
// בנויה מחלקים פשוטים עם קו מתאר כהה, ומונפשת בקוד (ריצה, קפיצה, גלישה, מעידה).
import * as THREE from 'three';
import { box, ball, mesh, outlineMaterial } from './kit.js';

const C = {
  skin: '#D9A27A',
  hair: '#2B2118',
  top: '#FF6B35',
  shorts: '#1B2333',
  shoe: '#FFFFFF',
  sole: '#12A4B4',
};

function part(geo, outline = 0.045) {
  const g = new THREE.Group();
  const m = mesh(geo);
  g.add(m);
  if (outline) {
    const o = new THREE.Mesh(geo, outlineMaterial());
    // קו המתאר: אותה צורה, מעט גדולה יותר, מצוירת מבפנים
    geo.computeBoundingBox();
    const s = geo.boundingBox.getSize(new THREE.Vector3());
    o.scale.set(1 + (outline * 2) / Math.max(s.x, 0.05), 1 + (outline * 2) / Math.max(s.y, 0.05), 1 + (outline * 2) / Math.max(s.z, 0.05));
    const c = geo.boundingBox.getCenter(new THREE.Vector3());
    o.position.copy(c).multiplyScalar(1 - o.scale.x).setY(c.y * (1 - o.scale.y)).setZ(c.z * (1 - o.scale.z));
    g.add(o);
  }
  return g;
}

export function buildRunner() {
  const root = new THREE.Group(); // המיקום בעולם
  const body = new THREE.Group(); // מסתובב בגלישה / מעידה
  root.add(body);

  const hips = new THREE.Group();
  hips.position.y = 0.88;
  body.add(hips);

  // גו
  const torso = part(box(0.5, 0.6, 0.3, C.top, 0, 0, 0));
  torso.position.y = 0.02;
  hips.add(torso);
  const shorts = part(box(0.52, 0.22, 0.32, C.shorts, 0, -0.12, 0));
  hips.add(shorts);

  // ראש
  const head = new THREE.Group();
  head.position.y = 0.82;
  hips.add(head);
  head.add(part(box(0.1, 0.1, 0.1, C.skin, 0, -0.18, 0), 0)); // צוואר
  head.add(part(ball(0.2, C.skin, 0, 0.02, 0, 1)));
  head.add(part(box(0.38, 0.12, 0.38, C.hair, 0, 0.1, 0.02), 0.03));

  // ידיים (ציר בכתף)
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.33, 0.55, 0);
    arm.add(part(box(0.13, 0.5, 0.13, C.skin, 0, -0.5, 0), 0.035));
    hips.add(arm);
    arms.push(arm);
  }

  // רגליים (ציר בירך)
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.13, -0.1, 0);
    leg.add(part(box(0.17, 0.62, 0.17, C.skin, 0, -0.72, 0), 0.035));
    leg.add(part(box(0.2, 0.12, 0.32, C.shoe, 0, -0.8, -0.06), 0.035));
    leg.add(part(box(0.21, 0.04, 0.33, C.sole, 0, -0.82, -0.06), 0));
    hips.add(leg);
    legs.push(leg);
  }

  // הדמות מסתכלת קדימה (לכיוון Z שלילי): המודל בנוי כך מראש
  let phase = 0;

  function animate(state, dt) {
    // state: { speedFactor, airborne, sliding, tripping, vy, lean, riding }
    phase += dt * 11 * Math.max(0.45, state.speedFactor);
    const s = Math.sin(phase);
    const c = Math.cos(phase);

    body.rotation.set(0, 0, 0);
    body.position.set(0, 0, 0);
    hips.rotation.set(0, 0, 0);
    hips.position.y = 0.88;

    if (state.sliding) {
      // גלישה: נשכבים לאחור, רגליים קדימה
      body.rotation.x = 1.05;
      body.position.y = -0.28;
      body.position.z = 0.2;
      legs[0].rotation.x = legs[1].rotation.x = -0.25;
      arms[0].rotation.x = arms[1].rotation.x = -2.4;
      arms[0].rotation.z = -0.3;
      arms[1].rotation.z = 0.3;
    } else if (state.airborne) {
      // קפיצה: רגליים מקופלות, ידיים למעלה
      legs[0].rotation.x = 0.9;
      legs[1].rotation.x = -0.5;
      arms[0].rotation.x = -2.3;
      arms[1].rotation.x = 0.6;
      arms[0].rotation.z = arms[1].rotation.z = 0;
      body.rotation.x = state.vy > 0 ? -0.12 : 0.1;
    } else if (state.riding) {
      // על סקייטבורד: עמידת גלישה, ידיים פתוחות לאיזון
      legs[0].rotation.x = 0.3;
      legs[1].rotation.x = -0.3;
      arms[0].rotation.x = -0.2;
      arms[1].rotation.x = 0.2;
      arms[0].rotation.z = -1.0 + Math.sin(phase * 0.3) * 0.1;
      arms[1].rotation.z = 1.0 - Math.sin(phase * 0.3) * 0.1;
      hips.position.y = 0.84;
      body.rotation.x = -0.05;
    } else {
      // ריצה
      legs[0].rotation.x = s * 0.85;
      legs[1].rotation.x = -s * 0.85;
      arms[0].rotation.x = -s * 0.9;
      arms[1].rotation.x = s * 0.9;
      arms[0].rotation.z = -0.08;
      arms[1].rotation.z = 0.08;
      hips.position.y = 0.88 + Math.abs(c) * 0.07;
      body.rotation.x = -0.12;
    }
    if (state.tripping) {
      body.rotation.z = Math.sin(phase * 0.5) * 0.12;
      body.rotation.x += 0.15;
    }
    body.rotation.z += state.lean || 0;
    if (state.riding) body.position.y += 0.27; // עומדים על הקרש
  }

  return { root, body, animate };
}
