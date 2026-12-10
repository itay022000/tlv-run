// כלבים Low-poly שנבנים בקוד (עבודה מקורית של הפרויקט): לרצועה המתוחה, לאתגר "הכלבים משתחררים"
// ולצ'יוואווה עם הסוודר. כל כלב הוא קבוצה עם גוף אחד, ורגליים, זנב וראש נפרדים (בשביל הריצה).
// הכלב פונה לכיוון Z+, והרגליים על הקרקע (y = 0).
import * as THREE from 'three';
import { box, ball, cone, merge, mesh } from './kit.js';

const DARK = '#1B2333';

// גזעים: גודל (מטר, גובה הגב), צבעים ואוזניים
export const BREEDS = {
  retriever: { size: 0.62, coat: '#D9A55B', belly: '#EBC58A', ears: 'flop', tail: 'long' },
  labrador: { size: 0.6, coat: '#2E2A28', belly: '#3E3936', ears: 'flop', tail: 'long' },
  husky: { size: 0.6, coat: '#8C929A', belly: '#F2F0EC', ears: 'up', tail: 'curl' },
  dalmatian: { size: 0.6, coat: '#F6F4F0', belly: '#FFFFFF', ears: 'flop', tail: 'long', spots: true },
  poodle: { size: 0.45, coat: '#F2E6D8', belly: '#F2E6D8', ears: 'flop', tail: 'pom', fluffy: true },
  shepherd: { size: 0.64, coat: '#9A6A3A', belly: '#C79A62', ears: 'up', tail: 'long', saddle: '#2E2A28' },
  chihuahua: { size: 0.32, coat: '#E3B47E', belly: '#F2D3AA', ears: 'big', tail: 'thin' },
};

// o: { breed, sweater (צבע), stripes }
export function buildDog(o = {}) {
  const b = BREEDS[o.breed] || BREEDS.retriever;
  const s = b.size / 0.6;
  const root = new THREE.Group();
  const dog = new THREE.Group();
  dog.scale.setScalar(s);
  root.add(dog);

  const body = [];
  // גוף: ארוך לאורך Z
  body.push(box(0.36, 0.3, 0.8, b.coat, 0, 0.42, 0));
  body.push(box(0.3, 0.08, 0.7, b.belly, 0, 0.4, 0));
  if (b.saddle) body.push(box(0.38, 0.12, 0.5, b.saddle, 0, 0.62, -0.08));
  if (b.spots) {
    [[0.1, 0.65, 0.2], [-0.12, 0.6, -0.15], [0.17, 0.5, -0.25], [-0.17, 0.55, 0.15]].forEach(([x, y, z]) =>
      body.push(box(0.06, 0.08, 0.1, DARK, x, y, z)));
  }
  if (b.fluffy) {
    body.push(ball(0.24, b.coat, 0, 0.6, 0.22, 0), ball(0.22, b.coat, 0, 0.58, -0.25, 0));
  }
  if (o.sweater) {
    body.push(box(0.4, 0.34, 0.56, o.sweater, 0, 0.4, 0.06));
    if (o.stripes) for (const z of [-0.08, 0.14]) body.push(box(0.42, 0.36, 0.06, o.stripes, 0, 0.39, z));
  }
  // ראש: צוואר, ראש, חוטם, אף ועיניים
  body.push(box(0.2, 0.2, 0.2, b.coat, 0, 0.6, 0.38));
  body.push(box(0.3, 0.28, 0.3, b.coat, 0, 0.7, 0.5));
  body.push(box(0.18, 0.14, 0.2, b.belly, 0, 0.66, 0.72));
  body.push(box(0.08, 0.06, 0.05, DARK, 0, 0.74, 0.82));
  for (const x of [-0.08, 0.08]) body.push(box(0.05, 0.05, 0.03, DARK, x, 0.8, 0.65));
  // אוזניים
  if (b.ears === 'up') {
    for (const x of [-0.1, 0.1]) body.push(cone(0.07, 0.16, b.coat, 4, x, 0.84, 0.48));
  } else if (b.ears === 'big') {
    for (const x of [-0.17, 0.17]) {
      const e = cone(0.11, 0.26, b.coat, 4, 0, 0, 0);
      e.rotateZ(x > 0 ? -0.55 : 0.55);
      e.translate(x, 0.8, 0.46);
      body.push(e);
    }
  } else {
    for (const x of [-0.17, 0.17]) body.push(box(0.05, 0.2, 0.14, b.coat === b.belly ? b.coat : shade(b.coat), x, 0.58, 0.48));
  }
  // לשון (רצים עם לשון בחוץ)
  body.push(box(0.07, 0.03, 0.08, '#E8707C', 0, 0.6, 0.79));
  dog.add(mesh(merge(body)));

  // רגליים: ציר בכתף / בירך
  const legs = [[-0.12, 0.28], [0.12, 0.28], [-0.12, -0.3], [0.12, -0.3]].map(([x, z]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.42, z);
    pivot.add(mesh(merge([box(0.09, 0.42, 0.1, b.coat, 0, -0.42, 0), box(0.1, 0.05, 0.13, b.belly, 0, -0.42, 0.02)])));
    dog.add(pivot);
    return pivot;
  });
  // זנב
  const tail = new THREE.Group();
  tail.position.set(0, 0.55, -0.4);
  const tparts = [];
  if (b.tail === 'curl') tparts.push(box(0.08, 0.08, 0.22, b.coat, 0, 0.1, -0.05), box(0.08, 0.16, 0.08, b.belly, 0, 0.18, 0.04));
  else if (b.tail === 'pom') tparts.push(box(0.05, 0.05, 0.16, b.coat, 0, 0, -0.08), ball(0.08, b.coat, 0, 0.02, -0.18));
  else if (b.tail === 'thin') tparts.push(box(0.04, 0.04, 0.24, b.coat, 0, 0.05, -0.1));
  else tparts.push(box(0.07, 0.07, 0.34, b.coat, 0, 0.04, -0.16));
  tail.add(mesh(merge(tparts)));
  tail.rotation.x = -0.5;
  dog.add(tail);
  root.userData.dog = { dog, legs, tail, scale: s };
  return root;
}

function shade(hex) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(0.75);
  return `#${c.getHexString()}`;
}

// ריצה של כלב (דהירה): phase = זמן * קצב. amount = גודל הצעד
export function gallop(d, phase, amount = 0.7) {
  const { dog, legs, tail } = d.userData.dog;
  const a = Math.sin(phase) * amount;
  legs[0].rotation.x = a;
  legs[1].rotation.x = a * 0.8;
  legs[2].rotation.x = -a;
  legs[3].rotation.x = -a * 0.8;
  dog.position.y = Math.abs(Math.sin(phase)) * 0.08 * amount;
  dog.rotation.x = Math.cos(phase) * 0.06 * amount;
  tail.rotation.y = Math.sin(phase * 2) * 0.5;
}

// עומד ומכשכש בזנב
export function wag(d, time) {
  const { legs, tail, dog } = d.userData.dog;
  legs.forEach((l) => { l.rotation.x = 0; });
  dog.position.y = 0;
  dog.rotation.x = 0;
  tail.rotation.y = Math.sin(time * 14) * 0.6;
}
