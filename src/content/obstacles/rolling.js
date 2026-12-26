// המכשולים המתגלגלים של האימון בכל שלב (החלטה 104): הפגיעה הרכה שמדגימה איך לב מתרוקן.
// בנמל זה כדור החוף (beachball.js). כל מכשול כאן הוא פונקציה נפרדת שמחזירה גאומטריה סביב מרכז הגלגול,
// כך שקל להחליף כל אחד מהם בנפרד. המכשול מתגלגל לעבר הדמות לאורך ציר Z, וציר הגלגול שלו הוא ציר X.
// מודלים מקוריים בקוד (Low-poly).
import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { paint, cyl, rod, merge, mesh } from '../../art/kit.js';

// כדור שכל משולש בו נצבע לפי פונקציה של מרכזו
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

// הטיילת: גלגל ים מתנפח, אדום-לבן
function swimRingGeo() {
  const R = 0.5, tube = 0.16;
  const parts = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const g = new THREE.TorusGeometry(R - tube, tube, 7, 4, (Math.PI * 2) / n);
    g.rotateZ((i * Math.PI * 2) / n);
    parts.push(paint(g, i % 2 ? '#FFF4E2' : '#E63946'));
  }
  parts.push(paint(new THREE.TorusGeometry(R - tube + 0.005, 0.018, 4, 24), '#F2EBDD')); // חבל אחיזה
  const geo = merge(parts);
  geo.rotateY(Math.PI / 2); // מישור YZ: מתגלגל לאורך Z
  return geo;
}

// רוטשילד: גלגל אופניים שהשתחרר
function bikeWheelGeo() {
  const R = 0.36;
  const parts = [paint(new THREE.TorusGeometry(R - 0.03, 0.035, 5, 20), '#1E2028'), paint(new THREE.TorusGeometry(R - 0.07, 0.012, 4, 20), '#B8BEC6')];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    parts.push(rod([0, 0, 0], [Math.cos(a) * (R - 0.07), Math.sin(a) * (R - 0.07), 0], 0.006, '#C9CED6', 3));
  }
  const hub = new THREE.CylinderGeometry(0.035, 0.035, 0.1, 8);
  hub.rotateX(Math.PI / 2);
  parts.push(paint(hub, '#7D848E'));
  const geo = merge(parts);
  geo.rotateY(Math.PI / 2);
  return geo;
}

// יפו: דרבוקה בגוף חרס חום-זהב, עם פסים רחבים בטורקיז ובאדום ושני פסי זהב דקים
const DARBUKA_SCALE = 1.4; // הדרבוקה גדולה מדרבוקה אמיתית, כדי שיראו אותה היטב
function darbukaGeo() {
  const pts = [[0, -0.34], [0.12, -0.34], [0.13, -0.2], [0.1, -0.06], [0.18, 0.06], [0.26, 0.16], [0.27, 0.26], [0.26, 0.3], [0, 0.3]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const parts = [paint(new THREE.LatheGeometry(pts, 12), '#B8862E')];
  const skin = new THREE.CircleGeometry(0.255, 12);
  skin.rotateX(-Math.PI / 2);
  skin.translate(0, 0.302, 0);
  parts.push(paint(skin, '#F4E8CC'));
  // פס רחב: גליל קצר בדיוק על קו הגוף
  const lerp = (y) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (y >= a.y && y <= b.y) return new THREE.Vector2(a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y)) + 0.006, y);
    }
    return null;
  };
  const band = (y0, y1, c) => {
    const prof = pts.filter((v) => v.y >= y0 && v.y <= y1).map((v) => new THREE.Vector2(v.x + 0.006, v.y));
    parts.push(paint(new THREE.LatheGeometry([lerp(y0), ...prof, lerp(y1)].filter(Boolean), 12), c));
  };
  band(0.2, 0.28, '#12A4B4');
  band(0.12, 0.18, '#E63946');
  band(0.0, 0.05, '#12A4B4');
  band(-0.16, -0.1, '#E63946');
  band(-0.33, -0.27, '#12A4B4');
  for (const [y, rr] of [[0.19, 0.27], [0.065, 0.165]]) {
    const t = new THREE.TorusGeometry(rr, 0.012, 4, 14);
    t.rotateX(Math.PI / 2);
    t.translate(0, y, 0);
    parts.push(paint(t, '#FFC93C'));
  }
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2); // שוכבת על הצד
  geo.scale(DARBUKA_SCALE, DARBUKA_SCALE, DARBUKA_SCALE);
  return geo;
}

// שוק הכרמל: אבטיח שהתגלגל מהערימה
function melonGeo() {
  return coloredSphere(0.3, 14, 8, (x, y, z) => {
    const band = Math.floor(((Math.atan2(y, z) + Math.PI) / (Math.PI * 2)) * 14) % 2;
    return band ? '#2F5E2A' : '#7DAE55';
  }, 1.35, 0.92, 0.92);
}

// דיזנגוף סנטר: כדור קפיצי סגול, עם ברק בהיר ומעט נצנצים
function bouncyGeo() {
  return coloredSphere(0.3, 30, 20, (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    if ((x * -0.5 + y * 0.7 + z * 0.5) / l > 0.92) return '#F3E6FF';
    const h = Math.abs(Math.sin(x * 61.3 + y * 37.1 + z * 53.7));
    return h > 0.985 ? '#FFC93C' : h > 0.97 ? '#7CF0E0' : (y / l > 0.3 ? '#A45BE3' : '#8A3FCC');
  });
}

// פלורנטין: תוף בס אדום של להקה (בלי שם להקה)
// פלורנטין: תוף בס של להקה. מוטה על הצד ומתנדנד, כך שרואים את העור הלבן עם הסמל, גם בחושך
let DRUM_HOOP = '#D9DDE3';
const DRUM_R = 0.48, DRUM_H = 0.36;
function bassDrumGeo() {
  const r = DRUM_R, h = DRUM_H;
  const parts = [cyl(r, r, h, '#E0413A', 16, 0, -h / 2, 0)];
  for (const sd of [-1, 1]) {
    const head = new THREE.CircleGeometry(r * 0.95, 16);
    head.rotateX(sd * -Math.PI / 2);
    head.translate(0, sd * (h / 2 + 0.004), 0);
    parts.push(paint(head, '#FBF7EE'));
    const hoop = new THREE.TorusGeometry(r, 0.035, 5, 20);
    hoop.rotateX(Math.PI / 2);
    hoop.translate(0, sd * h / 2, 0);
    parts.push(paint(hoop, DRUM_HOOP));
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    parts.push(rod([Math.cos(a) * (r + 0.012), -h / 2, Math.sin(a) * (r + 0.012)], [Math.cos(a) * (r + 0.012), h / 2, Math.sin(a) * (r + 0.012)], 0.012, '#E8E4DA', 3));
  }
  // סמל על העור: עיגול זהב עם טבעת כהה, בלי שם של להקה
  for (const sd of [-1, 1]) {
    const ring = new THREE.RingGeometry(r * 0.36, r * 0.46, 16);
    ring.rotateX(sd * -Math.PI / 2);
    ring.translate(0, sd * (h / 2 + 0.008), 0);
    parts.push(paint(ring, '#1B2333'));
    const logo = new THREE.CircleGeometry(r * 0.34, 16);
    logo.rotateX(sd * -Math.PI / 2);
    logo.translate(0, sd * (h / 2 + 0.008), 0);
    parts.push(paint(logo, '#FFC93C'));
  }
  const geo = merge(parts);
  geo.rotateZ(Math.PI / 2);
  return geo;
}

const shadowMat = new THREE.MeshBasicMaterial({ color: 0x1b2333, transparent: true, opacity: 0.22, depthWrite: false });

// מכשול מתגלגל: R = רדיוס הגלגול. tilt = הטיה על הצד (גלגלים). thick = עובי (כדי שהקצה ייגע בקרקע כשהוא מוטה).
// bounce = גובה הקפיצות (כדור קפיצי). arc = כמה מטרים הוא סוטה הצידה בתחילת הדרך ומתעקל אל הנתיב (דרבוקה).
// wobble = כמה ההטיה מתנדנדת (גלגל ים). zigzag = { amp, wave, lean }: מתקרב בזיגזג, כמו גלגל אופניים
// שהשתחרר: סוטה עד amp מטרים לכל צד, מחזור כל wave מטרים, ונוטה לתוך הפנייה (lean). בסוף תמיד בנתיב
function rollingDef(id, { geo: makeGeo, R, tilt = 0, thick = 0, bounce = 0, arc = 0, wobble = 0, zigzag = null }) {
  let geo = null;
  const shadowGeo = new THREE.CircleGeometry(R * 0.9, 12).rotateX(-Math.PI / 2);
  const def = {
    id,
    tilt,
    wobble,
    zigzag,
    kind: 'block',
    noPop: true,
    hitbox: { yMin: 0, yMax: R * 2, depth: R * 2 },
    moveSpeed: () => CONFIG.tutorial.ballRollSpeed,
    buildObject() {
      if (!geo) geo = makeGeo();
      const root = new THREE.Group();
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.y = 0.03;
      const holder = new THREE.Group(); // הכיוון וההטיה על הצד
      holder.rotation.order = 'YXZ'; // קודם ההטיה, ואז הפנייה לכיוון התנועה
      const body = mesh(geo); // הגלגול
      holder.add(body);
      root.add(shadow, holder);
      root.userData = { shadow, holder, body };
      def.animate(root, { t: 10 });
      return root;
    },
    // t = שניות עד שהרץ מגיע. מתגלגל לעברו, ונפגש איתו בדיוק בנקודת המכשול
    animate(root, { t }) {
      const { shadow, holder, body } = root.userData;
      const off = Math.max(0, t) * CONFIG.tutorial.ballRollSpeed;
      let x = 0, slope = 0, lean = def.tilt;
      if (arc) {
        const span = CONFIG.tutorial.ballRollSpeed * 3; // הקשת נגמרת כשלוש שניות לפני המפגש
        const u = Math.min(1, off / span);
        x = arc * u * u;
        slope = 2 * arc * u / span;
      }
      const Z = def.zigzag;
      if (Z) {
        // הזיגזג נרגע בשנייה האחרונה, כך שהגלגל מגיע בדיוק לנתיב
        // הקצב לא קבוע לגמרי, כמו גלגל אמיתי שמאבד יציבות. הוא נוטה לתוך הפנייה, ומתנדנד קצת כי הוא רופף
        const fade = Math.min(1, off / CONFIG.tutorial.ballRollSpeed);
        const k = (Math.PI * 2) / Z.wave;
        const ph = off * k + 0.7 * Math.sin(off * k * 0.43);
        const dph = k + 0.7 * Math.cos(off * k * 0.43) * k * 0.43;
        const amp = Z.amp * fade * (0.8 + 0.2 * Math.sin(off * 0.21));
        x += amp * Math.sin(ph);
        slope += amp * Math.cos(ph) * dph;
        lean += Z.lean * fade * Math.sin(ph) + 0.05 * fade * Math.sin(off * 6.5);
      }
      if (def.wobble) lean += def.wobble * (Math.sin(off * 1.3) + 0.5 * Math.sin(off * 3.1)); // נדנוד לא קבוע
      holder.rotation.set(0, -Math.atan(slope), lean); // פונה לכיוון התנועה
      const y = R * Math.cos(lean) + thick * Math.abs(Math.sin(lean)) + (bounce ? Math.abs(Math.sin(off * 1.6)) * bounce : 0);
      holder.position.set(x, y, -off);
      shadow.position.set(x, 0.03, -off);
      body.rotation.x = -off / R;
    },
  };
  return def;
}

export const swimRing = rollingDef('swimRing', { geo: swimRingGeo, R: 0.5, tilt: 1.2, thick: 0.16, wobble: 0.07, arc: -0.9 });
export const bikeWheel = rollingDef('bikeWheel', { geo: bikeWheelGeo, R: 0.36, tilt: 0, thick: 0.035, zigzag: { amp: 0.9, wave: 9, lean: 0.4 } });
export const darbuka = rollingDef('darbuka', { geo: darbukaGeo, R: 0.27 * DARBUKA_SCALE, arc: 1.2 });
export const rollingMelon = rollingDef('rollingMelon', { geo: melonGeo, R: 0.3 * 0.92 });
export const bouncyBall = rollingDef('bouncyBall', { geo: bouncyGeo, R: 0.3, bounce: 0.35 });
export const bassDrum = rollingDef('bassDrum', { geo: bassDrumGeo, R: DRUM_R, tilt: 0.75, thick: DRUM_H / 2, wobble: 0.08 });
