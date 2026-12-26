// מכשולי רוטשילד (שלב 3):
//  - רצועת כלב מתוחה נמוך (low): כלב בצד אחד ובעלים בצד השני, והרצועה ביניהם. קופצים מעליה.
//  - סככה של קיוסק (high): בד מפוספס על עמודים, בגובה הראש. גולשים מתחתיה.
//  - אופניים וקורקינטים שבאים ממול (block, נע): אופניים (צלצול כפול), רוכב ממהר (צלצול ארוך ועצבני)
//    וקורקינט חשמלי (צפצוף). עוברים נתיב.
// אתגר הדקה ה-90 "הכלבים משתחררים": כלבים חוצים את השדרה (עוברים נתיב), כלבים שגוררים רצועה (קופצים),
// והבעלים רצים אחריהם וצועקים "בונו!" (עוברים נתיב). בסוף: צ'יוואווה עם סוודר רודף אחרי הרץ (קישוט).
// הכל בנוי בקוד (צורות Low-poly מקוריות).
import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { box, cyl, ball, rod, merge, mesh, paint } from '../../art/kit.js';
import { buildPerson, walk, SKINS, SHIRTS, PANTS, HAIRS } from '../../art/people.js';
import { buildDog, gallop, wag } from '../../art/dogs.js';
import { bicycle } from './harbor.js';

const P = () => CONFIG.levels.rothschild;
const pick = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length];
const person = (seed, extra = {}) => buildPerson({
  skin: pick(SKINS, seed), shirt: pick(SHIRTS, seed * 7 + 1), pants: pick(PANTS, seed * 3), hair: pick(HAIRS, seed * 5),
  ...extra,
});
const LEASH = '#E63946';
const RUN_BREEDS = ['retriever', 'labrador', 'dalmatian', 'husky', 'shepherd', 'poodle'];

// ---------- רצועת כלב מתוחה ----------
// רצועה שמתוחה נמוך בין שתי נקודות, עם שקיעה קלה באמצע
function leashGeo(x0, y0, x1, y1, sag) {
  const mid = [(x0 + x1) / 2, Math.min(y0, y1) - sag, 0];
  return merge([rod([x0, y0, 0], mid, 0.035, LEASH, 4), rod(mid, [x1, y1, 0], 0.035, LEASH, 4)]);
}

export const leash = {
  id: 'leash',
  kind: 'low',
  noPop: true,
  hitbox: { yMin: 0, yMax: 0.6, depth: 0.6 },
  buildObject(width) {
    const root = new THREE.Group();
    const half = width / 2;
    const n = Math.round(width / CONFIG.lanes.width);
    const dog = buildDog({ breed: pick(RUN_BREEDS, n + 2) });
    root.add(dog);
    const owner = person(n + 3, { hat: n === 1 ? 'cap' : null, capColor: '#12A4B4' });
    const { arms } = owner.userData.person;
    arms[0].rotation.x = -0.5;
    arms[1].rotation.x = -0.5;
    root.add(owner);
    const leashMesh = mesh(new THREE.BufferGeometry());
    root.add(leashMesh);
    root.userData = { dog, owner, half, leashMesh, side: null };
    leash.layout(root, 'mid');
    return root;
  },
  // המיקום של הכלב והבעלים תלוי בנתיב: בנתיב צדדי (או על כל הרוחב) הבעלים עומדים מחוץ לשביל,
  // והכלב על קו הנתיב הפנימי. בנתיב האמצעי שניהם על קווי הנתיב. כך אף אחד מהם לא נראה כאילו הוא חוסם נתיב
  layout(root, side) {
    const u = root.userData;
    if (u.side === side) return;
    u.side = side;
    const out = CONFIG.leash.ownerOutside;
    const dir = side === 'left' ? -1 : 1; // לאיזה צד יוצאים הבעלים
    const ownerX = side === 'mid' ? u.half : dir * (u.half + out);
    const dogX = -dir * u.half;
    u.dog.position.set(dogX, 0, -0.3);
    u.owner.position.set(ownerX, 0, 0);
    u.owner.rotation.y = -dir * Math.PI / 2; // מסתכלים לכיוון הכלב
    const collarY = 0.6 * u.dog.userData.dog.scale;
    u.leashMesh.geometry.dispose();
    u.leashMesh.geometry = leashGeo(dogX + dir * 0.08, collarY, ownerX - dir * 0.3, 0.78, 0.18);
  },
  animate(root, { time, seed, data }) {
    const lanes = data.lanes;
    const last = CONFIG.lanes.count - 1;
    const side = lanes.includes(last) ? 'right' : lanes.includes(0) ? 'left' : 'mid';
    leash.layout(root, side);
    wag(root.userData.dog, time + seed);
    const { arms } = root.userData.owner.userData.person;
    arms[1].rotation.z = Math.sin(time * 3 + seed) * 0.08; // מושך קצת בחזרה
  },
};

// ---------- סככה של קיוסק ----------
const AWNING_COLS = [['#12A4B4', '#FFFFFF'], ['#FF6B35', '#FFF4E2'], ['#2E9E5B', '#FFFFFF']];
export const awning = {
  id: 'awning',
  kind: 'high',
  hitbox: { yMin: 1.05, yMax: 2.6, depth: 1.8 },
  keyByLanes: true, // הקיוסק עומד בצד שבו הסככה מגיעה לשפת השביל
  build(width, lanes = [0, 1, 2]) {
    const parts = [];
    const half = width / 2;
    const n = Math.max(1, Math.round(width / CONFIG.lanes.width));
    const [c1, c2] = AWNING_COLS[n % AWNING_COLS.length];
    const depth = 2.0;
    // בד מפוספס בשיפוע (גבוה מאחור, נמוך בחזית): הפסים לאורך, מהחזית לאחור, כמו סככה אמיתית
    const stripes = Math.max(4, Math.round(width / 0.5));
    const sw = (width + 0.2) / stripes;
    for (let i = 0; i < stripes; i++) {
      const x = -half - 0.1 + sw * (i + 0.5);
      const col = i % 2 ? c1 : c2;
      const g = new THREE.BoxGeometry(sw, 0.1, depth);
      g.rotateX(-0.32);
      g.translate(x, 1.72, 0);
      parts.push(paint(g, col));
      // שוליים בחזית: לשונית תלויה עם קצה מעוגל
      parts.push(box(sw, 0.3, 0.06, col, x, 1.24, depth / 2 - 0.02));
      parts.push(ball(sw / 2, col, x, 1.24, depth / 2 - 0.02));
    }
    // עמודים בשני הצדדים, מחוץ לנתיבים, ומוט בחזית
    for (const x of [-half - 0.05, half + 0.05]) {
      parts.push(cyl(0.05, 0.05, 1.5, '#2B2F36', 6, x, 0, depth / 2 - 0.1));
      parts.push(cyl(0.05, 0.05, 2.1, '#2B2F36', 6, x, 0, -depth / 2 + 0.1));
    }
    parts.push(rod([-half - 0.05, 1.5, depth / 2 - 0.1], [half + 0.05, 1.5, depth / 2 - 0.1], 0.04, '#2B2F36'));
    // הקיוסק עצמו, תמיד מחוץ לשביל: בצד שבו הסככה מגיעה לשפת השביל (שמאל אם היא מגיעה לנתיב השמאלי, אחרת ימין).
    // סככה רק על הנתיב האמצעי: בלי קיוסק, כדי ששום דבר לא יעמוד בנתיב שכן (גם רוכב שבא ממול לא עובר דרכו)
    const side = lanes.includes(0) ? -1 : lanes.includes(CONFIG.lanes.count - 1) ? 1 : 0;
    if (side) {
      const kx = side * (half + 1.25);
      parts.push(box(1.9, 1.05, 1.7, '#F4EFE6', kx, 0, 0));
      parts.push(box(2.0, 0.08, 1.8, '#B8784A', kx, 1.05, 0));
      parts.push(box(1.9, 1.0, 1.7, '#9FD3DD', kx, 1.13, -0.1));
      parts.push(box(1.95, 0.2, 1.8, c1, kx, 2.15, -0.1));
      parts.push(box(0.35, 0.4, 0.3, '#5E6B78', kx - side * 0.4, 1.13, 0.5));
    }
    return merge(parts);
  },
};

// ---------- רוכבים שבאים ממול ----------
// כל רוכב בא לקראת הרץ בנתיב קבוע, במהירות משלו. המיקום ב-plan (d) הוא הנקודה שבה הרץ פוגש אותו
function riderDef(id, { speedKey, warnSound, build, ride }) {
  return {
    id,
    kind: 'block',
    noPop: true,
    warnSound,
    warnSeconds: () => P().riders.warnSeconds,
    moveSpeed: () => P().riders[speedKey], // מטרים לשנייה לקראת הרץ
    hitbox: { yMin: 0, yMax: 2.0, depth: 1.4 },
    buildObject() {
      const root = new THREE.Group();
      const parts = build();
      root.add(parts.vehicle);
      root.add(parts.rider);
      root.userData = parts;
      return root;
    },
    animate(root, { t, time, seed }) {
      const v = P().riders[speedKey];
      // כמה מטרים לפני נקודת המפגש הוא נמצא עכשיו
      const ahead = v * Math.max(-0.3, t);
      root.position.z = -ahead;
      ride(root.userData, time + seed * 0.7);
    },
  };
}

// רוכב אופניים: יושב על המושב, ידיים על הכידון, רגליים מדוושות
function cyclist(seed, color, extra) {
  const g = merge(bicycle(0, false, color));
  g.rotateY(-Math.PI / 2); // הגלגל הקדמי לכיוון הרץ
  const vehicle = mesh(g);
  const rider = person(seed, { shorts: true, ...extra });
  rider.position.set(0, 0.14, -0.22);
  const { arms, person: body } = rider.userData.person;
  arms[0].rotation.x = -1.05;
  arms[1].rotation.x = -1.05;
  body.rotation.x = 0.22; // נשען קדימה
  return { vehicle, rider };
}
function pedal(u, time, rate) {
  const { legs } = u.rider.userData.person;
  const a = Math.sin(time * rate) * 0.45;
  legs[0].rotation.x = -0.95 + a;
  legs[1].rotation.x = -0.95 - a;
}

export const bikeRider = riderDef('bikeRider', {
  speedKey: 'bikeSpeed',
  warnSound: 'bellDouble',
  build: () => cyclist(11, '#3D6BC8', { hat: 'cap', capColor: '#FFC93C' }),
  ride: (u, time) => pedal(u, time, 7),
});
export const angryRider = riderDef('angryRider', {
  speedKey: 'angrySpeed',
  warnSound: 'bellLong',
  // רוכב ממהר: אופני כביש אדומים, קסדה, ורכון מאוד קדימה
  build: () => {
    const p = cyclist(14, '#E63946', { hat: 'cap', capColor: '#1B2333', sunglasses: true, sleeveless: true, shirt: '#FFC93C' });
    p.rider.userData.person.person.rotation.x = 0.42;
    return p;
  },
  ride: (u, time) => pedal(u, time, 11),
});
export const scooterRider = riderDef('scooterRider', {
  speedKey: 'scooterSpeed',
  warnSound: 'eBeep',
  // קורקינט חשמלי: משטח נמוך, עמוד וכידון, ורוכב שעומד עליו
  build: () => {
    const parts = [];
    parts.push(box(0.2, 0.07, 1.0, '#2B2F36', 0, 0.1, 0));
    for (const z of [-0.45, 0.45]) {
      const w = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10);
      w.rotateZ(Math.PI / 2);
      w.translate(0, 0.11, z);
      parts.push(paint(w, '#1B1B1B'));
    }
    parts.push(rod([0, 0.15, 0.45], [0, 1.15, 0.35], 0.03, '#C9D1D9'));
    parts.push(rod([-0.27, 1.15, 0.35], [0.27, 1.15, 0.35], 0.025, '#1B1B1B'));
    parts.push(box(0.12, 0.05, 0.04, '#7CFFB2', 0, 1.0, 0.4)); // צג קטן
    const vehicle = mesh(merge(parts));
    const rider = person(17, { shirt: '#9B7BD8', hat: null, bun: true });
    rider.position.set(0, 0.17, -0.12);
    const { arms, legs } = rider.userData.person;
    arms[0].rotation.x = -0.85;
    arms[1].rotation.x = -0.85;
    legs[0].rotation.x = 0.12;
    legs[1].rotation.x = -0.12;
    return { vehicle, rider };
  },
  ride: (u, time) => {
    u.rider.userData.person.person.position.y = Math.sin(time * 9) * 0.012; // רטט קל
  },
});

// מי בא ממול: קורקינטים ואופניים בהתחלה, ובהמשך גם רוכבים ממהרים
export function pickRider({ p, rnd }) {
  if (p < 0.3) return rnd.chance(0.5) ? bikeRider : scooterRider;
  const r = rnd.next();
  return r < 0.36 ? bikeRider : r < 0.7 ? scooterRider : angryRider;
}

// ---------- אתגר: הכלבים משתחררים ----------
// כלב שחוצה את השדרה לרוחב: בדיוק כשהרץ מגיע, הוא באמצע הנתיב שלו (המכשול חוסם את הנתיב הזה בלבד)
const dogSpeed = (pace) => {
  const C = P().challenge;
  return C.dogSpeedSlow + (C.dogSpeedFast - C.dogSpeedSlow) * (pace || 0);
};
export const crossingDog = {
  id: 'crossingDog',
  kind: 'block',
  noPop: true,
  warnSound: 'bark',
  hitbox: { yMin: 0, yMax: 2.0, depth: 0.9 },
  buildObject() {
    const root = new THREE.Group();
    const dogs = RUN_BREEDS.map((breed) => buildDog({ breed }));
    dogs.forEach((d) => { d.visible = false; root.add(d); });
    root.userData = { dogs };
    return root;
  },
  animate(root, { t, time, seed, pace }) {
    const u = root.userData;
    const dir = seed % 2 ? 1 : -1; // מאיזה צד הוא בא
    u.dogs.forEach((d, i) => { d.visible = i === seed % u.dogs.length; });
    const d = u.dogs[seed % u.dogs.length];
    d.position.x = -dir * dogSpeed(pace) * t;
    d.rotation.y = dir * Math.PI / 2;
    gallop(d, time * 16 + seed, 0.8);
  },
};

// כלב שגורר רצועה ארוכה: כשהרץ מגיע, הרצועה נגררת לרוחב כל השביל. קופצים מעליה
export const leashDog = {
  id: 'leashDog',
  kind: 'low',
  noPop: true,
  warnSound: 'bark',
  hitbox: { yMin: 0, yMax: 0.5, depth: 0.6 },
  buildObject(width) {
    const root = new THREE.Group();
    const dog = buildDog({ breed: 'retriever' });
    root.add(dog);
    // הרצועה: שרשרת קטעים קצרים, כדי שתתפתל על הקרקע
    const len = width + 2.2;
    const segs = 14;
    const segGeo = merge([box(len / segs + 0.04, 0.07, 0.07, LEASH, 0, 0, 0)]);
    const links = [];
    for (let i = 0; i < segs; i++) {
      const m = mesh(segGeo);
      root.add(m);
      links.push(m);
    }
    const handle = mesh(merge([box(0.24, 0.1, 0.14, LEASH, 0, 0, 0)]));
    root.add(handle);
    root.userData = { dog, links, handle, len, half: width / 2 };
    return root;
  },
  animate(root, { t, time, seed, pace }) {
    const u = root.userData;
    const dir = seed % 2 ? 1 : -1;
    // ברגע המפגש הכלב כבר בצד השני, והרצועה מתוחה מאחוריו לרוחב כל הנתיבים
    const dogX = dir * (u.half + 0.9) - dir * dogSpeed(pace) * t;
    u.dog.position.x = dogX;
    u.dog.rotation.y = dir * Math.PI / 2;
    gallop(u.dog, time * 16 + seed, 0.8);
    const n = u.links.length;
    const step = u.len / n;
    u.links.forEach((m, i) => {
      const x = dogX - dir * (step * (i + 0.5) + 0.25);
      m.position.set(x, 0.28 - i * 0.008 + Math.sin(time * 12 - i * 0.9) * 0.05, Math.sin(time * 9 - i * 0.7) * 0.06);
    });
    u.handle.position.set(dogX - dir * (u.len + 0.3), 0.12, 0);
  },
};

// הבעלים רצים אחרי הכלב, מנופפים וצועקים "בונו! בונו, תחזור!": חוצים את הנתיב לאט יותר
export const dogOwner = {
  id: 'dogOwner',
  kind: 'block',
  noPop: true,
  warnSound: 'bono',
  hitbox: { yMin: 0, yMax: 2.0, depth: 0.9 },
  buildObject() {
    const root = new THREE.Group();
    const p = person(21, { hat: 'sun', item: null });
    root.add(p);
    root.userData = { p };
    return root;
  },
  animate(root, { t, time, seed }) {
    const u = root.userData;
    const dir = seed % 2 ? 1 : -1;
    const v = 3.2;
    u.p.position.x = -dir * v * t;
    u.p.rotation.y = dir * Math.PI / 2;
    walk(u.p, time * 11, 0.7, true);
    // יד אחת מנופפת למעלה
    u.p.userData.person.arms[1].rotation.x = -2.6 + Math.sin(time * 12) * 0.35;
  },
};

// מסלול האתגר: בעיקר כלבים שחוצים, ומעט אחרי ההתחלה גם כלבים עם רצועה והבעלים.
// לא שני מכשולים ברצף באותו נתיב, והקצב עולה לאורך האתגר
export function planDogs({ C, rnd, speed, start, end, allLanes, obstacles }) {
  let g = start;
  let lastLane = -1;
  let lastKind = null;
  while (g < end - C.spacingEnd * speed) {
    const p = Math.min(1, (g - start) / (end - start));
    let def = crossingDog;
    if (p >= C.leashFromFraction && lastKind !== 'leash' && rnd.chance(C.leashChance)) def = leashDog;
    else if (p >= C.ownerFromFraction && lastKind !== 'owner' && rnd.chance(C.ownerChance)) def = dogOwner;
    const pace = p;
    if (def === leashDog) {
      obstacles.push({ d: g, kind: 'low', def, lanes: [...allLanes], challenge: true, pace });
      lastKind = 'leash';
      lastLane = -1;
    } else {
      const lanes = allLanes.filter((l) => l !== lastLane);
      const lane = rnd.pick(lanes);
      obstacles.push({ d: g, kind: 'block', def, lanes: [lane], challenge: true, pace });
      lastKind = def === dogOwner ? 'owner' : 'dog';
      lastLane = lane;
    }
    const spacingSec = C.spacingStart + (C.spacingEnd - C.spacingStart) * p;
    g += spacingSec * speed;
  }
}

// הצ'יוואווה עם הסוודר: רודף אחרי הרץ בשניות האחרונות (קישוט מצחיק, לא פוגע)
export function buildChaser() {
  return buildDog({ breed: 'chihuahua', sweater: '#E63946', stripes: '#FFFFFF' });
}
export function animateChaser(d, time) {
  gallop(d, time * 22, 0.9);
}

export const rothschildObstacles = { low: leash, high: awning, block: bikeRider };
