// אנשים Low-poly שנבנים בקוד (עבודה מקורית של הפרויקט): רצי בוקר, זוגות, תיירים, משפחות ושחקני מטקות.
// כל אדם הוא קבוצה עם גוף אחד, ורגליים וידיים נפרדות (בשביל ההליכה והמכה במטקה).
// האדם פונה לכיוון Z+ (לקראת הרץ), והרגליים על הקרקע (y = 0).
import * as THREE from 'three';
import { box, cyl, ball, merge, mesh } from './kit.js';

export const SKINS = ['#F2C9A5', '#E0AC83', '#C68A5E', '#9C6644', '#F7D7BC'];
export const SHIRTS = ['#FF6B35', '#12A4B4', '#FFC93C', '#E63946', '#FFFFFF', '#7BC67E', '#9B7BD8', '#FF8FB1', '#3D6BC8'];
export const PANTS = ['#2E3A59', '#3A4556', '#C9B28A', '#5E6B78', '#1F7A8C', '#FFFFFF'];
export const HAIRS = ['#2B1D14', '#5A3A22', '#A0703C', '#1B1B1B', '#D9B26A', '#8A8A8A'];

const DARK = '#1B2333';

// o: { skin, shirt, pants, hair, shorts, hat ('cap'|'sun'|null), capColor, height, item ('camera'|'paddle'|null),
//      sleeveless, headband, speedo, belly, sunglasses, mustache, chain, bun }
export function buildPerson(o = {}) {
  const s = (o.height || 1.8) / 1.8;
  const skin = o.skin || SKINS[0];
  const shirt = o.speedo ? skin : (o.shirt || SHIRTS[0]);
  const pants = o.pants || PANTS[0];
  const root = new THREE.Group();
  const person = new THREE.Group();
  person.scale.setScalar(s);
  root.add(person);

  // גוף: מותניים, פלג גוף עליון, צוואר וראש
  const body = [];
  if (o.speedo) {
    body.push(box(0.4, 0.16, 0.24, o.speedoColor || '#E63946', 0, 0.84, 0)); // בגד ים קטן
  } else {
    body.push(box(0.4, 0.16, 0.24, pants, 0, 0.84, 0));
  }
  body.push(box(0.42, 0.56, 0.25, shirt, 0, 0.98, 0));
  if (o.belly) {
    const b = ball(0.2, skin, 0, 0, 0, 1);
    b.scale(1, 1, 0.8);
    b.translate(0, 1.1, 0.1);
    body.push(b);
  }
  if (o.sleeveless && !o.speedo) {
    body.push(box(0.12, 0.14, 0.24, skin, -0.16, 1.42, 0), box(0.12, 0.14, 0.24, skin, 0.16, 1.42, 0)); // כתפיים חשופות
  }
  if (o.chain) {
    for (let i = 0; i < 7; i++) {
      const a = -0.9 + (i / 6) * 1.8;
      body.push(ball(0.025, '#FFC93C', Math.sin(a) * 0.12, 1.42 - Math.cos(a) * 0.1, 0.13));
    }
  }
  // ראש: בילדים הראש גדול יותר ביחס לגוף (headScale)
  const bodyEnd = body.length;
  body.push(cyl(0.07, 0.08, 0.1, skin, 6, 0, 1.53, 0));
  body.push(ball(0.16, skin, 0, 1.7, 0, 1));
  // עיניים
  for (const x of [-0.055, 0.055]) body.push(ball(0.022, DARK, x, 1.72, 0.145));
  if (o.sunglasses) body.push(box(0.26, 0.06, 0.04, DARK, 0, 1.69, 0.14));
  if (o.mustache) body.push(box(0.14, 0.035, 0.04, o.hair || DARK, 0, 1.62, 0.15));
  // שיער וכובעים
  const hair = o.hair || HAIRS[0];
  const cap = ball(0.17, hair, 0, 0, 0, 1);
  cap.scale(1, 0.7, 1); // משטחים לפני ההזזה למקום, אחרת השיער "נופל" לחזה
  cap.translate(0, 1.76, -0.02);
  body.push(cap);
  if (o.bun) body.push(ball(0.08, hair, 0, 1.86, -0.12));
  if (o.headband) body.push(box(0.34, 0.05, 0.34, o.headband, 0, 1.77, 0));
  if (o.hat === 'cap') {
    body.push(cyl(0.17, 0.17, 0.1, o.capColor || '#FFFFFF', 8, 0, 1.79, 0));
    body.push(box(0.24, 0.025, 0.18, o.capColor || '#FFFFFF', 0, 1.8, 0.18));
  } else if (o.hat === 'sun') {
    body.push(cyl(0.32, 0.32, 0.025, o.capColor || '#F1DFA8', 10, 0, 1.8, 0));
    body.push(cyl(0.15, 0.17, 0.13, o.capColor || '#F1DFA8', 8, 0, 1.8, 0));
  }
  if (o.item === 'camera') {
    body.push(box(0.2, 0.13, 0.1, DARK, 0, 1.62, 0.24), cyl(0.045, 0.045, 0.07, '#5E6B78', 8, 0, 1.62, 0.3));
  }
  const hs = o.headScale || 1;
  if (hs !== 1) {
    for (let i = bodyEnd; i < body.length; i++) {
      body[i].translate(0, -1.53, 0);
      body[i].scale(hs, hs, hs);
      body[i].translate(0, 1.53, 0);
    }
  }
  person.add(mesh(merge(body)));

  // רגליים: ציר במפרק הירך
  const legs = [-0.1, 0.1].map((x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.88, 0);
    const parts = [];
    const upper = o.shorts || o.speedo ? 0.26 : 0.74;
    const legColor = o.speedo ? skin : pants;
    parts.push(box(0.16, upper, 0.18, legColor, 0, -upper, 0));
    if (upper < 0.74) parts.push(box(0.13, 0.74 - upper, 0.15, skin, 0, -0.74, 0));
    parts.push(box(0.16, 0.1, 0.26, o.shoes || '#FFFFFF', 0, -0.86, 0.04));
    pivot.add(mesh(merge(parts)));
    person.add(pivot);
    return pivot;
  });
  // ידיים: ציר בכתף
  const arms = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.27, 1.46, 0);
    const parts = [];
    const sleeve = o.sleeveless || o.speedo ? 0 : 0.2;
    if (sleeve) parts.push(box(0.13, sleeve, 0.14, shirt, 0, -sleeve, 0));
    parts.push(box(0.11, 0.58 - sleeve, 0.12, skin, 0, -0.58, 0));
    parts.push(ball(0.065, skin, 0, -0.62, 0));
    if (o.item === 'paddle' && side === 1) {
      // מטקה: משטח עץ עגול וידית, ביד ימין
      const paddle = cyl(0.17, 0.17, 0.035, '#C99766', 10, 0, 0, 0);
      paddle.rotateX(Math.PI / 2);
      paddle.translate(0, -0.9, 0.04);
      parts.push(paddle, box(0.05, 0.16, 0.04, '#8A5A33', 0, -0.76, 0.02));
    }
    pivot.add(mesh(merge(parts)));
    person.add(pivot);
    return pivot;
  });
  root.userData.person = { person, legs, arms, scale: s };
  return root;
}

// הליכה / ריצה: phase = זמן * קצב. amount = גודל הצעד (0 = עומד)
export function walk(p, phase, amount, run = false) {
  const { person, legs, arms } = p.userData.person;
  const a = Math.sin(phase) * amount;
  legs[0].rotation.x = a;
  legs[1].rotation.x = -a;
  arms[0].rotation.x = -a * (run ? 1.1 : 0.7);
  arms[1].rotation.x = a * (run ? 1.1 : 0.7);
  if (run) {
    arms[0].rotation.x -= 0.5;
    arms[1].rotation.x -= 0.5;
  }
  person.position.y = Math.abs(Math.cos(phase)) * amount * (run ? 0.12 : 0.04);
}
