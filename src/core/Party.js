// מסיבת הסיום (שלב בנייה 13): סצנה של כ-10 שניות אחרי שמסיימים את פלורנטין.
// 0-2 ש': המצלמה עולה מהרחוב אל הגג. 2-7 ש': זריחה, וכל דמות שנפתחה רוקדת בסגנון שלה.
// 7-10 ש': המצלמה מתרחקת אל קו הרקיע והשמש, והלוגו מופיע.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { buildRunner } from '../art/runner.js';
import { buildDawnSky, buildSun, buildSkyline, buildRooftop, buildTurntable, buildHeadphones, buildStage, ROOF_Y } from '../art/party.js';

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const mix = (a, b, t) => a + (b - a) * t;

// מקומות הדמויות על הגג: הדמות שרצה באמצע השורה הקדמית (עד 3 בשורה הקדמית, והשאר בשורה אחורית, בין הקדמיים)
// כך כולן נכנסות למסך אנכי. שתי השכנות בשורה הקדמית (והסדר מאחור) אקראיים בכל מסיבה
export function partyLineup(ids, chosen, random = Math.random) {
  const gap = CONFIG.party.spacing;
  const rest = ids.filter((id) => id !== chosen);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  const front = [chosen];
  if (rest.length) front.unshift(rest.shift());
  if (rest.length) front.push(rest.shift());
  const out = front.map((id, i) => ({ id, x: (i - (front.length - 1) / 2) * gap, z: CONFIG.party.frontZ }));
  rest.forEach((id, i) => out.push({ id, x: (i - (rest.length - 1) / 2) * gap, z: CONFIG.party.backZ, y: CONFIG.party.stageHeight }));
  return out;
}

export class Party {
  constructor(ids, chosen) {
    const P = CONFIG.party;
    this.duration = P.seconds;
    this.time = 0;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#C98A8F', 120, 420);
    this.camera = new THREE.PerspectiveCamera(65, 0.5, 0.1, 900);

    // תאורת זריחה: שמש כתומה מאחור, ואור רך מלפנים כדי שהפנים ייראו
    this.scene.add(new THREE.HemisphereLight('#FFE2C4', '#5A4A6A', 1.5));
    const sun = new THREE.DirectionalLight('#FFB070', 1.3);
    sun.position.set(0, 10, -30);
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight('#D8E0FF', 0.9);
    fill.position.set(2, 8, 20);
    this.scene.add(fill);

    this.scene.add(buildDawnSky());
    this.sun = buildSun();
    this.scene.add(this.sun);
    this.scene.add(buildSkyline());
    this.scene.add(buildRooftop());

    // הרוקדים
    this.dancers = [];
    const lineup = partyLineup(ids, chosen);
    if (lineup.length > 3) this.scene.add(buildStage(CONFIG.party.backZ, CONFIG.party.stageHeight)); // במה נמוכה לשורה האחורית
    lineup.forEach(({ id, x, z, y = 0 }, i) => {
      const r = buildRunner(id);
      r.root.position.set(x, ROOF_Y + 0.12 + y, z);
      r.root.rotation.y = Math.PI; // פונים אל המצלמה
      this.scene.add(r.root);
      r.animate({ speedFactor: 0 }, 0); // תנוחת בסיס
      const d = { id, r, phase: i * 0.7, base: r.root.position.clone() };
      if (id === 'flea') {
        d.deck = buildTurntable();
        d.deck.position.set(r.root.position.x, r.root.position.y, r.root.position.z + 0.7);
        d.deck.rotation.y = Math.PI;
        this.scene.add(d.deck);
      }
      if (id === 'hipster') r.parts.head.add(buildHeadphones());
      this.dancers.push(d);
    });
  }

  setAspect(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  // מצב המצלמה בכל רגע
  cameraAt(t) {
    const P = CONFIG.party;
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    if (t < P.riseSeconds) {
      const k = ease(t / P.riseSeconds);
      pos.set(0, mix(2.2, ROOF_Y + 4.3, k), mix(24, 7.9, k));
      look.set(0, mix(6, ROOF_Y + 0.9, k), mix(6, -0.6, k));
    } else if (t < P.danceUntil) {
      const k = (t - P.riseSeconds) / (P.danceUntil - P.riseSeconds);
      pos.set(mix(-0.7, 0.7, ease(k)), ROOF_Y + 4.3 - k * 0.3, 7.9 - k * 0.6);
      look.set(0, ROOF_Y + 0.9, -0.6);
    } else {
      const k = ease((t - P.danceUntil) / (this.duration - P.danceUntil));
      pos.set(0.7 * (1 - k), mix(ROOF_Y + 4.0, ROOF_Y + 10, k), mix(7.3, 30, k));
      look.set(0, mix(ROOF_Y + 0.9, ROOF_Y + 14, k), mix(-0.6, -120, k));
    }
    return { pos, look };
  }

  update(dt) {
    this.time += dt;
    const t = this.time;
    const P = CONFIG.party;
    const { pos, look } = this.cameraAt(t);
    this.camera.position.copy(pos);
    this.camera.lookAt(look);
    // השמש עולה לאט מעל המגדלים
    const k = Math.min(1, t / this.duration);
    this.sun.position.set(4, mix(8, 34, k), -240);
    const beat = t * (P.bpm / 60); // פעמות מתחילת הסצנה
    for (const d of this.dancers) dance(d, beat, t);
  }
}

// ---------- הריקודים ----------
function reset(r) {
  const { hips, head, arms, legs } = r.parts;
  r.body.rotation.set(0, 0, 0);
  r.body.position.set(0, 0, 0);
  hips.rotation.set(0, 0, 0);
  hips.position.y = 0.88;
  head.rotation.set(0, 0, 0);
  for (const a of arms) a.rotation.set(0, 0, 0);
  for (const l of legs) l.rotation.set(0, 0, 0);
}

function dance(d, beat, t) {
  const r = d.r;
  const { hips, head, arms, legs, trolley } = r.parts;
  reset(r);
  const b = beat * Math.PI * 2; // סיבוב שלם בכל פעמה
  const on = Math.sin(b);
  const half = Math.sin(b / 2);
  r.root.position.copy(d.base);
  r.root.rotation.y = Math.PI;

  switch (d.id) {
    case 'runner': {
      // קופץ במקום, כמו בחימום, ידיים למעלה לסירוגין
      const up = Math.abs(Math.sin(b / 2));
      r.body.position.y = up * 0.42;
      legs[0].rotation.x = legs[1].rotation.x = -up * 0.5;
      legs[0].rotation.x = up * 0.6;
      arms[0].rotation.x = -2.6 + half * 0.3;
      arms[1].rotation.x = -2.6 - half * 0.3;
      arms[0].rotation.z = -0.35;
      arms[1].rotation.z = 0.35;
      break;
    }
    case 'lifeguard': {
      // שורקת במשרוקית בקצב (יד ימין אל הפה בכל פעמה שנייה), וזזה מצד לצד
      const whistle = Math.max(0, Math.sin(b / 2)) > 0.3;
      arms[1].rotation.x = whistle ? -2.0 : -0.6;
      arms[1].rotation.z = whistle ? 0.45 : 0.2; // היד אל הפה, בלי להסתיר את הפנים
      arms[0].rotation.x = -0.8 - on * 0.5;
      arms[0].rotation.z = -0.3;
      hips.rotation.z = half * 0.12;
      r.root.position.x = d.base.x + half * 0.12;
      legs[0].rotation.z = Math.max(0, half) * 0.12;
      legs[1].rotation.z = Math.min(0, half) * 0.12;
      head.rotation.z = -half * 0.1;
      head.rotation.x = 0.35; // מרימה את הראש, כדי שהמצחייה לא תסתיר את הפנים
      break;
    }
    case 'hitech': {
      // רוקד עם כוס הקפה: הכוס למעלה, צעד לצד, יד שנייה מתנדנדת
      arms[1].rotation.x = -2.7 + on * 0.15;
      arms[1].rotation.z = 0.2;
      arms[0].rotation.x = -1.0 - on * 0.6;
      arms[0].rotation.z = -0.5;
      r.root.position.x = d.base.x + Math.sin(b / 2) * 0.22;
      hips.position.y = 0.88 - Math.abs(on) * 0.06;
      legs[0].rotation.x = on * 0.3;
      legs[1].rotation.x = -on * 0.3;
      head.rotation.x = Math.abs(on) * 0.12;
      break;
    }
    case 'flea': {
      // DJ: יד אחת על התקליט (סקראץ'), השנייה למעלה בכל פעמה, ראש מהנהן
      arms[0].rotation.x = -1.15;
      arms[0].rotation.z = -0.15 + Math.sin(b * 2) * 0.25;
      arms[1].rotation.x = on > 0 ? -2.7 : -1.6;
      arms[1].rotation.z = 0.3;
      head.rotation.x = Math.abs(on) * 0.25;
      hips.position.y = 0.88 - Math.abs(on) * 0.05;
      if (d.deck) d.deck.userData.disc.rotation.y = t * 3.5 + Math.sin(b * 2) * 0.6;
      break;
    }
    case 'grandma': {
      // מסתובבת עם העגלה המשובצת, בקפיצונת קטנה
      r.root.rotation.y = Math.PI + beat * Math.PI * 0.5;
      r.body.position.y = Math.abs(on) * 0.08;
      arms[1].rotation.set(0.55, 0, 0.25);
      arms[0].rotation.x = -1.4;
      arms[0].rotation.z = -0.6 + on * 0.2;
      if (trolley) { trolley.visible = true; for (const w of trolley.userData.wheels) w.rotation.x -= 0.2; }
      break;
    }
    case 'center': {
      // בקושי זזה: רק מנענעת את הראש
      head.rotation.x = Math.abs(on) * 0.22;
      hips.rotation.z = half * 0.03;
      arms[0].rotation.z = -0.08;
      arms[1].rotation.z = 0.08;
      break;
    }
    case 'hipster': {
      // רוקד לבד עם אוזניות, בקצב אחר משאר הדמויות (איטי ולא מסונכרן)
      const p = t * 2.2 + 0.4;
      const s = Math.sin(p);
      hips.rotation.z = s * 0.16;
      r.root.position.x = d.base.x + s * 0.1;
      head.rotation.z = -s * 0.2;
      head.rotation.x = 0.15;
      arms[0].rotation.x = -1.5 + Math.sin(p * 1.5) * 0.4;
      arms[1].rotation.x = -1.5 - Math.sin(p * 1.5) * 0.4;
      arms[0].rotation.z = -0.5;
      arms[1].rotation.z = 0.5;
      legs[0].rotation.x = Math.max(0, s) * 0.35;
      legs[1].rotation.x = Math.max(0, -s) * 0.35;
      break;
    }
    default: {
      r.body.position.y = Math.abs(on) * 0.15;
      arms[0].rotation.x = arms[1].rotation.x = -2.4;
    }
  }
}
