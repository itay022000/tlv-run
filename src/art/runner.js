// הדמויות: שבע דמויות שבנויות על אותו שלד (גו, ראש, ידיים ורגליים), כל אחת עם 2-3 פרטים מזהים.
// הפרטים המזהים בולטים גם מאחור (כך רואים את הדמות בזמן הריצה): תיק גב, קוקו, עגלת קניות, כובע, צבע שיער.
// בנויות מחלקים פשוטים עם קו מתאר כהה, ומונפשות בקוד (ריצה, קפיצה, גלישה, מעידה).
import * as THREE from 'three';
import { box, ball, cyl, rod, merge, mesh, paint, outlineMaterial } from './kit.js';

const paintWheel = (g) => paint(g, '#1B1B1B');

// המראה של כל דמות. top = חולצה, bottom = מכנסיים, long = מכנסיים ארוכים, sleeves = שרוולים ארוכים
export const LOOKS = {
  runner: { skin: '#D9A27A', hair: '#2B2118', top: '#FF6B35', bottom: '#1B2333', shoe: '#FFFFFF', sole: '#12A4B4' },
  lifeguard: { skin: '#C68A5E', hair: '#3A2416', top: '#E63946', bottom: '#FFC93C', shoe: '#F4EFE6', sole: '#E63946', ponytail: true, whistle: true, band: '#FFFFFF' },
  hitech: { skin: '#E8B48F', hair: '#1B1B1B', top: '#7A8290', bottom: '#2F4A6B', long: true, sleeves: true, shoe: '#F4EFE6', sole: '#2A2D38', hood: true, backpack: '#2A2D38', cup: true },
  flea: { skin: '#B98058', hair: '#8A8A8A', top: '#F2E6D0', bottom: '#5A4632', long: true, shoe: '#3A2E28', sole: '#1B1B1B', vest: '#3E5A3A', cap: '#6B5238', glasses: true, mustache: '#8A8A8A' },
  grandma: { skin: '#D9A27A', hair: '#C9C9C9', top: '#D96A8E', bottom: '#D96A8E', shoe: '#3A2E28', sole: '#1B1B1B', dress: true, flowers: ['#FFF4E2', '#FFC93C', '#7FC8A9'], scarf: '#2E8B8A', trolley: true, sleeves: true },
  center: { skin: '#F0C6A0', hair: '#B45CE0', top: '#16181F', bottom: '#16181F', long: true, sleeves: true, shoe: '#16181F', sole: '#F4EFE6', scale: 0.92, frown: true, bun: true },
  hipster: { skin: '#D9A27A', hair: '#5A3A22', top: '#B23A3A', bottom: '#3A5A8A', long: true, sleeves: true, shoe: '#6B4A2B', sole: '#E8DCC0', beanie: '#E0A030', beard: '#5A3A22', glasses: true, flannel: '#5A1E1E', cuffs: '#5A7AAA' },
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

// עגלת קניות משובצת של הסבתא: נגררת מאחוריה על שני גלגלים
function buildTrolley() {
  const g = new THREE.Group();
  const p = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
    const c = (i + j) % 2 ? '#C8323C' : '#2F4F8A';
    p.push(box(0.09, 0.11, 0.03, c, -0.135 + i * 0.09, 0.12 + j * 0.11, 0.115));
    p.push(box(0.09, 0.11, 0.03, (i + j) % 2 ? '#2F4F8A' : '#C8323C', -0.135 + i * 0.09, 0.12 + j * 0.11, -0.115));
  }
  p.push(box(0.36, 0.55, 0.2, '#7A2830', 0, 0.12, 0), box(0.38, 0.05, 0.25, '#1B1B1B', 0, 0.67, 0));
  g.add(part(merge(p), 0.03));
  const frame = merge([rod([-0.15, 0.1, -0.14], [-0.15, 1.05, -0.2], 0.015, '#9AA0AA', 4), rod([0.15, 0.1, -0.14], [0.15, 1.05, -0.2], 0.015, '#9AA0AA', 4), rod([-0.16, 1.05, -0.2], [0.16, 1.05, -0.2], 0.02, '#1B1B1B', 4)]);
  g.add(part(frame, 0));
  const wheels = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.CylinderGeometry(0.08, 0.08, 0.04, 10);
    wg.rotateZ(Math.PI / 2);
    const w = new THREE.Group();
    w.add(mesh(merge([paintWheel(wg), box(0.05, 0.16, 0.02, '#9AA0AA', 0, -0.08, 0)])));
    w.position.set(s * 0.2, 0.08, 0.02);
    g.add(w);
    wheels.push(w);
  }
  g.userData.wheels = wheels;
  return g;
}

export function buildRunner(characterId = 'runner') {
  const C = LOOKS[characterId] || LOOKS.runner;
  const root = new THREE.Group(); // המיקום בעולם
  const body = new THREE.Group(); // מסתובב בגלישה / מעידה
  root.add(body);
  const S = C.scale || 1;
  body.scale.setScalar(S);

  const hips = new THREE.Group();
  hips.position.y = 0.88;
  body.add(hips);

  // גו (ושמלה / אפוד / פסים)
  const torsoParts = [box(0.5, 0.6, 0.3, C.top, 0, 0, 0)];
  if (C.band) torsoParts.push(box(0.51, 0.08, 0.31, C.band, 0, 0.36, 0), box(0.2, 0.06, 0.01, C.band, 0, 0.45, -0.155));
  if (C.vest) torsoParts.push(box(0.52, 0.5, 0.32, C.vest, 0, 0.02, 0.0), box(0.16, 0.5, 0.01, C.top, 0, 0.02, -0.165));
  if (C.flannel) for (const y of [0.12, 0.3, 0.48]) torsoParts.push(box(0.51, 0.04, 0.31, C.flannel, 0, y, 0));
  if (C.flannel) for (const x of [-0.12, 0.12]) torsoParts.push(box(0.04, 0.6, 0.31, C.flannel, x, 0, 0));
  if (C.dress) C.flowers.forEach((f, i) => { for (let k = 0; k < 3; k++) torsoParts.push(box(0.06, 0.06, 0.31, f, -0.17 + ((i * 3 + k) * 0.13) % 0.36, 0.08 + ((i + k * 2) * 0.17) % 0.5, 0)); });
  const torso = part(merge(torsoParts));
  torso.position.y = 0.02;
  hips.add(torso);
  if (C.dress) {
    // שמלה: חצאית רחבה עד הברכיים
    const skirt = [cyl(0.29, 0.36, 0.5, C.top, 8, 0, -0.5, 0)];
    C.flowers.forEach((f, i) => { for (let k = 0; k < 4; k++) { const a = (i * 4 + k) * 0.55; skirt.push(box(0.06, 0.06, 0.06, f, Math.cos(a) * 0.33, -0.42 + ((i + k) % 3) * 0.13, Math.sin(a) * 0.33)); } });
    hips.add(part(merge(skirt)));
  } else {
    hips.add(part(box(0.52, 0.22, 0.32, C.bottom, 0, -0.12, 0)));
  }

  // ראש
  const head = new THREE.Group();
  head.position.y = 0.82;
  hips.add(head);
  head.add(part(box(0.1, 0.1, 0.1, C.skin, 0, -0.18, 0), 0)); // צוואר
  head.add(part(ball(0.2, C.skin, 0, 0.02, 0, 1)));
  // פנים: עיניים, ופה חמוץ לילדת הסנטר
  const face = [box(0.04, 0.05, 0.02, '#1B2333', -0.07, 0.04, -0.19), box(0.04, 0.05, 0.02, '#1B2333', 0.07, 0.04, -0.19)];
  if (C.frown) face.push(box(0.1, 0.02, 0.02, '#6A2E2E', 0, -0.07, -0.19), box(0.03, 0.02, 0.02, '#6A2E2E', -0.06, -0.09, -0.185), box(0.03, 0.02, 0.02, '#6A2E2E', 0.06, -0.09, -0.185));
  else face.push(box(0.08, 0.02, 0.02, '#8A3A2E', 0, -0.07, -0.19));
  if (C.glasses) face.push(box(0.11, 0.08, 0.02, '#1B1B1B', -0.07, 0.04, -0.205), box(0.11, 0.08, 0.02, '#1B1B1B', 0.07, 0.04, -0.205), box(0.06, 0.02, 0.02, '#1B1B1B', 0, 0.06, -0.205));
  if (C.mustache) face.push(box(0.16, 0.04, 0.03, C.mustache, 0, -0.04, -0.2));
  head.add(part(merge(face), 0));
  if (C.beard) head.add(part(merge([box(0.34, 0.16, 0.2, C.beard, 0, -0.18, -0.07), box(0.16, 0.05, 0.03, C.beard, 0, -0.04, -0.2)]), 0.03));
  // שיער / כיסוי ראש
  if (C.scarf) {
    head.add(part(merge([box(0.43, 0.2, 0.42, C.scarf, 0, 0.06, 0.02), box(0.4, 0.22, 0.1, C.scarf, 0, -0.12, 0.17), box(0.12, 0.12, 0.08, '#FFC93C', 0, -0.2, 0.22)]), 0.03));
    head.add(part(box(0.36, 0.04, 0.05, C.hair, 0, 0.12, -0.19), 0));
  } else if (C.beanie) {
    head.add(part(merge([box(0.42, 0.2, 0.42, C.beanie, 0, 0.1, 0.02), box(0.44, 0.07, 0.44, '#B8801E', 0, 0.08, 0.02), ball(0.07, C.beanie, 0, 0.33, 0.04)]), 0.03));
    head.add(part(box(0.4, 0.14, 0.06, C.hair, 0, -0.04, 0.19), 0));
  } else if (C.cap) {
    head.add(part(merge([box(0.42, 0.12, 0.42, C.cap, 0, 0.12, 0.02), box(0.36, 0.03, 0.18, C.cap, 0, 0.12, -0.24)]), 0.03));
    head.add(part(box(0.4, 0.1, 0.06, C.hair, 0, -0.02, 0.19), 0));
  } else {
    head.add(part(box(0.38, 0.12, 0.38, C.hair, 0, 0.1, 0.02), 0.03));
    head.add(part(merge([box(0.4, 0.26, 0.12, C.hair, 0, -0.08, 0.15), box(0.06, 0.2, 0.3, C.hair, -0.19, -0.04, 0.04), box(0.06, 0.2, 0.3, C.hair, 0.19, -0.04, 0.04)]), 0)); // שיער מאחור ובצדדים
  }
  let ponytail = null;
  if (C.ponytail) {
    ponytail = new THREE.Group();
    ponytail.position.set(0, 0.16, 0.21);
    ponytail.add(part(merge([box(0.12, 0.07, 0.08, '#FFC93C', 0, -0.03, 0), box(0.13, 0.34, 0.12, C.hair, 0, -0.36, 0.05)]), 0.03));
    head.add(ponytail);
  }
  if (C.bun) head.add(part(ball(0.1, C.hair, 0, 0.24, 0.08, 1), 0.03));
  if (C.hood) hips.add(part(merge([box(0.44, 0.18, 0.14, C.top, 0, 0.58, 0.18), box(0.34, 0.08, 0.1, '#5A616E', 0, 0.62, 0.2)]), 0.03));
  if (C.whistle) hips.add(part(merge([rod([-0.12, 0.62, -0.16], [0, 0.32, -0.17], 0.012, '#FFC93C', 3), rod([0.12, 0.62, -0.16], [0, 0.32, -0.17], 0.012, '#FFC93C', 3), box(0.08, 0.05, 0.06, '#C9CED6', 0, 0.26, -0.18)]), 0.02));
  if (C.backpack) hips.add(part(merge([box(0.4, 0.46, 0.16, C.backpack, 0, 0.08, 0.22), box(0.3, 0.16, 0.05, '#3A3F4A', 0, 0.12, 0.31), box(0.08, 0.08, 0.02, '#19A8B8', 0.12, 0.4, 0.31)])));

  // ידיים (ציר בכתף). שרוולים ארוכים: צבע החולצה עם כף יד
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.33, 0.55, 0);
    if (C.sleeves) arm.add(part(merge([box(0.14, 0.42, 0.14, C.top, 0, -0.42, 0), box(0.12, 0.1, 0.12, C.skin, 0, -0.52, 0)]), 0.035));
    else arm.add(part(merge([box(0.13, 0.5, 0.13, C.skin, 0, -0.5, 0), box(0.15, 0.14, 0.15, C.top, 0, -0.14, 0)]), 0.035));
    if (C.cup && side > 0) arm.add(part(merge([cyl(0.06, 0.05, 0.16, '#F4EFE6', 8, 0, -0.62, -0.06), cyl(0.062, 0.062, 0.06, '#8A5A33', 8, 0, -0.57, -0.06), cyl(0.063, 0.063, 0.02, '#1B1B1B', 8, 0, -0.46, -0.06)]), 0.02));
    hips.add(arm);
    arms.push(arm);
  }

  // רגליים (ציר בירך)
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.13, -0.1, 0);
    if (C.long) {
      leg.add(part(merge([box(0.18, 0.62, 0.18, C.bottom, 0, -0.72, 0), ...(C.cuffs ? [box(0.2, 0.06, 0.2, C.cuffs, 0, -0.72, 0)] : [])]), 0.035));
    } else {
      leg.add(part(box(0.17, 0.62, 0.17, C.skin, 0, -0.72, 0), 0.035));
    }
    leg.add(part(box(0.2, 0.12, 0.32, C.shoe, 0, -0.8, -0.06), 0.035));
    leg.add(part(box(0.21, 0.04, 0.33, C.sole, 0, -0.82, -0.06), 0));
    hips.add(leg);
    legs.push(leg);
  }

  // עגלת הקניות של הסבתא: מאחוריה, מצד ימין, נגררת על הרצפה
  let trolley = null;
  if (C.trolley) {
    trolley = buildTrolley();
    trolley.position.set(0.52, 0, 0.62);
    trolley.rotation.x = -0.35;
    body.add(trolley);
  }

  // הדמות מסתכלת קדימה (לכיוון Z שלילי): המודל בנוי כך מראש
  let phase = 0;

  function animate(state, dt) {
    // state: { speedFactor, airborne, sliding, tripping, vy, lean, riding, lowSlide }
    phase += dt * 11 * Math.max(0.45, state.speedFactor);
    const s = Math.sin(phase);
    const c = Math.cos(phase);

    body.rotation.set(0, 0, 0);
    body.position.set(0, 0, 0);
    hips.rotation.set(0, 0, 0);
    hips.position.y = 0.88;

    if (state.sliding) {
      // גלישה: נשכבים לאחור, רגליים קדימה (ילדת הסנטר: כמעט שוכבת על הרצפה)
      body.rotation.x = C.lowSlide || state.lowSlide ? 1.3 : 1.05;
      body.position.y = C.lowSlide || state.lowSlide ? -0.42 : -0.28;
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
    // הסבתא מחזיקה את העגלה ביד ימין; ההייטקיסט שומר על הקפה
    if (C.trolley && !state.sliding) { arms[1].rotation.set(0.55, 0, 0.25); }
    if (C.cup && !state.sliding && !state.airborne) arms[1].rotation.x = -0.9 + s * 0.15;
    if (ponytail) ponytail.rotation.x = 0.4 + c * 0.25;
    if (trolley) {
      trolley.visible = !state.sliding;
      for (const w of trolley.userData.wheels) w.rotation.x -= dt * 25 * Math.max(0.3, state.speedFactor);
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
