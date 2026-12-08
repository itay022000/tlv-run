// מכשולי הנמל (גרסה זמנית לשלב 1, צורות פשוטות).
// כל מכשול: סוג (low = קופצים, high = גולשים, block = עוברים נתיב), גבולות פגיעה ומודל.
// הוספת מכשול חדש = אובייקט חדש כזה, בלי לגעת במנוע.
import { box, cyl, ball, cone, rod, ring, merge, moved } from '../../art/kit.js';
import { boatLift, hammock } from './harborAlt.js';

const WOOD = '#B9824F';
const WOOD_DARK = '#8A5A33';
const NAIL = '#3A3A3A';

// קרשים בולטים בדק: קופצים מעליהם
export const plank = {
  id: 'plank',
  kind: 'low',
  hitbox: { yMin: 0, yMax: 0.55, depth: 0.7 },
  build(width) {
    const parts = [];
    const w = width - 0.25;
    // שלושה קרשים שהתרוממו בזווית
    for (let i = 0; i < 3; i++) {
      const p = box(w, 0.12, 0.34, i === 1 ? WOOD : WOOD_DARK);
      moved(p, 0, 0.02, 0, -0.35 - i * 0.12, 0, (i - 1) * 0.04);
      p.translate(0, i * 0.12 + 0.05, (i - 1) * 0.22);
      parts.push(p);
    }
    // מסמרים בולטים בקצוות
    for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) {
      parts.push(cyl(0.03, 0.03, 0.25, NAIL, 4, sx, 0.3, 0.1));
    }
    // תמיכה מתחת
    parts.push(box(w * 0.9, 0.18, 0.3, WOOD_DARK, 0, 0, 0.15));
    return merge(parts);
  },
};

// חוט דיג מתוח: גולשים מתחתיו.
// שני דייגים הניחו חכות במחזיקים משני צידי הדרך, והחוטים שלהם הסתבכו זה בזה באמצע,
// עם דג קטן שתלוי על הקשר. החכות כפופות מהמתח, והחוט צבוע בצהוב-ניאון (כמו חוט דיג אמיתי) כדי שייראה מרחוק.
const LINE = '#D9F23A';

function bentRod(x0, dir) {
  // החכה: ידית שעם, סליל, ומוט שמתכופף לכיוון מרכז הדרך
  const parts = [];
  const pts = [];
  const P0 = [x0, 1.05];
  const P1 = [x0 + dir * 0.05, 2.75];
  const P2 = [x0 + dir * 0.75, 1.55];
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    const x = (1 - t) * (1 - t) * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0];
    const y = (1 - t) * (1 - t) * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1];
    pts.push([x, y, 0]);
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const r = 0.035 - i * 0.0035;
    parts.push(rod(pts[i], pts[i + 1], r, i < 2 ? '#8B5E3C' : '#22303F', 5));
  }
  // סליל
  parts.push(cyl(0.07, 0.07, 0.07, '#C9D1D9', 7, x0 + dir * 0.09, 1.2, 0));
  parts.push(box(0.04, 0.04, 0.14, '#5B6573', x0 + dir * 0.05, 1.22, 0));
  // מחזיק חכות: צינור לבן על חצובה
  parts.push(cyl(0.055, 0.055, 0.5, '#F2F2F2', 6, x0, 0.6, 0));
  for (const a of [0, 2.1, 4.2]) {
    parts.push(rod([x0, 0.65, 0], [x0 + Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32], 0.025, '#9AA5B1', 4));
  }
  return { parts, tip: pts[pts.length - 1] };
}

export const fishingLine = {
  id: 'fishingLine',
  kind: 'high',
  hitbox: { yMin: 1.0, yMax: 3.2, depth: 0.35 },
  build(width) {
    const half = width / 2 - 0.12;
    const L = bentRod(-half, 1);
    const R = bentRod(half, -1);
    const parts = [...L.parts, ...R.parts];
    const knot = [0, 1.28, 0];
    // החוטים המתוחים, עם מצופים אדומים-לבנים
    for (const tip of [L.tip, R.tip]) {
      parts.push(rod(tip, knot, 0.03, LINE, 4));
      for (const t of [0.35, 0.7]) {
        const x = tip[0] + (knot[0] - tip[0]) * t;
        const y = tip[1] + (knot[1] - tip[1]) * t;
        parts.push(ball(0.075, '#E63946', x, y + 0.02, 0));
        parts.push(ball(0.05, '#FFFFFF', x, y + 0.09, 0));
      }
    }
    // הקשר ודג קטן שתלוי עליו
    parts.push(ball(0.07, LINE, 0, 1.28, 0));
    parts.push(rod([0, 1.28, 0], [0, 1.12, 0], 0.012, LINE, 3));
    const fish = ball(0.13, '#8FC1D4');
    fish.scale(0.55, 1.25, 0.35);
    fish.translate(0, 0.97, 0);
    parts.push(fish);
    const tail = cone(0.09, 0.13, '#6FA8BE', 3);
    tail.scale(1, 1, 0.3);
    tail.translate(0, 0.7, 0);
    parts.push(tail);
    // דלי של דייג ליד החכה השמאלית
    parts.push(cyl(0.17, 0.14, 0.34, '#12A4B4', 7, -half + 0.4, 0, 0.35));
    parts.push(cyl(0.175, 0.175, 0.03, '#0E8C9C', 7, -half + 0.4, 0.31, 0.35));
    return merge(parts);
  },
};

// אופני השכרה ירוקים בתחנת עגינה (גנריים, בלי שם ובלי לוגו): חוסמים נתיב.
// האופניים עומדים לרוחב הדרך, כך שרואים אותם מהצד: שני גלגלים עגולים, שלדה, סל ומושב.
const GREEN = '#2E9E5B';
const TIRE = '#262B33';
const SPOKE = '#C9D1D9';

function bicycle(z, flip) {
  const parts = [];
  const f = flip ? -1 : 1; // לאיזה צד הכידון
  const P = (x, y) => [x * f, y, z];
  const wheelR = 0.34;
  for (const wx of [-0.56, 0.56]) {
    parts.push(ring(wheelR, 0.045, TIRE, wx * f, 0.36, z, 4, 16, 'z'));
    // חישורים
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      const dx = Math.cos(a) * (wheelR - 0.03);
      const dy = Math.sin(a) * (wheelR - 0.03);
      parts.push(rod([wx * f - dx, 0.36 - dy, z], [wx * f + dx, 0.36 + dy, z], 0.012, SPOKE, 3));
    }
    parts.push(cyl(0.05, 0.05, 0.1, '#8D99A6', 6, wx * f, 0.31, z)); // ציר
  }
  const R = P(-0.56, 0.36), F = P(0.56, 0.36), B = P(-0.06, 0.33);
  const S = P(-0.2, 0.92), Ht = P(0.38, 0.98), Hb = P(0.44, 0.74);
  const t = 0.042;
  parts.push(rod(B, S, t, GREEN)); // צינור מושב
  parts.push(rod(Hb, B, t * 1.2, GREEN)); // צינור תחתון (אופני עיר, מעבר נמוך)
  parts.push(rod(P(0.4, 0.86), P(-0.13, 0.6), t, GREEN));
  parts.push(rod(B, R, t * 0.8, GREEN)); // משולש אחורי
  parts.push(rod(P(-0.18, 0.84), R, t * 0.8, GREEN));
  parts.push(rod(Ht, Hb, t * 1.2, GREEN)); // צינור ראש
  parts.push(rod(Hb, F, t, '#1F7A45')); // מזלג
  parts.push(rod(Ht, P(0.34, 1.12), 0.03, '#2A2F38')); // סטם
  parts.push(rod([0.33 * f, 1.13, z - 0.3], [0.33 * f, 1.13, z + 0.3], 0.025, '#2A2F38')); // כידון
  parts.push(box(0.26, 0.07, 0.14, '#1B2333', -0.21 * f, 0.94, z)); // מושב
  parts.push(box(0.26, 0.2, 0.3, '#3DBE74', 0.66 * f, 0.82, z)); // סל קדמי
  parts.push(box(0.3, 0.03, 0.08, GREEN, -0.5 * f, 0.72, z)); // כנף אחורית
  parts.push(box(0.26, 0.03, 0.08, GREEN, 0.52 * f, 0.72, z)); // כנף קדמית
  parts.push(box(0.1, 0.1, 0.06, '#FFC93C', 0.7 * f, 1.0, z)); // פנס
  return parts;
}

export const bikes = {
  id: 'bikes',
  kind: 'block',
  hitbox: { yMin: 0, yMax: 2.4, depth: 1.35 },
  build(width) {
    const parts = [];
    // שני אופניים עגונים זה מאחורי זה
    parts.push(...bicycle(-0.4, false));
    parts.push(...bicycle(0.4, false));
    // עמודי עגינה ליד הגלגל הקדמי, ומסילה נמוכה
    for (const z of [-0.4, 0.4]) {
      parts.push(box(0.14, 0.75, 0.14, '#C9D1D9', 0.95, 0, z));
      parts.push(box(0.16, 0.12, 0.16, GREEN, 0.95, 0.75, z));
    }
    parts.push(box(0.1, 0.1, 1.2, '#8D99A6', 0.95, 0.12, 0));
    // עמוד תחנה עם שלט ירוק (בלי טקסט ובלי לוגו)
    parts.push(box(0.12, 1.9, 0.12, '#8D99A6', -0.95, 0, 0));
    parts.push(box(0.12, 0.7, 0.6, GREEN, -0.95, 1.75, 0));
    parts.push(box(0.13, 0.18, 0.5, '#FFFFFF', -0.95, 2.1, 0));
    parts.push(ball(0.09, '#FFFFFF', -0.95, 1.95, 0));
    return merge(parts);
  },
};

// גרסה ב' לחוט הדיג (להשוואה): דייג עומד בצד אחד של הדרך ומושך בחכה כפופה,
// והחוט שלו נתפס בעמוד קשירה בצד השני, מתוח לרוחב הדרך.
function fisherman(x) {
  const p = [];
  const SKIN = '#C98E66';
  // רגליים, נשען לאחור
  p.push(rod([x - 0.08, 0, 0.1], [x - 0.02, 0.8, 0.05], 0.075, '#4A5A6A', 5));
  p.push(rod([x + 0.1, 0, -0.1], [x - 0.02, 0.8, -0.05], 0.075, '#4A5A6A', 5));
  p.push(box(0.22, 0.1, 0.16, '#2A2F38', x - 0.05, 0, 0.12));
  p.push(box(0.22, 0.1, 0.16, '#2A2F38', x + 0.12, 0, -0.12));
  // גוף עם אפוד דייגים
  const torso = box(0.36, 0.55, 0.26, '#E9E4D6', 0, 0, 0);
  torso.rotateZ(0.25);
  torso.translate(x - 0.06, 0.78, 0);
  p.push(torso);
  const vest = box(0.38, 0.4, 0.28, '#7C8B5A', 0, 0, 0);
  vest.rotateZ(0.25);
  vest.translate(x - 0.07, 0.9, 0);
  p.push(vest);
  // ראש וכובע טמבל
  p.push(ball(0.15, SKIN, x - 0.2, 1.48, 0, 1));
  p.push(cyl(0.2, 0.2, 0.03, '#F2EBD9', 8, x - 0.2, 1.56, 0));
  p.push(cyl(0.12, 0.14, 0.12, '#F2EBD9', 8, x - 0.2, 1.58, 0));
  // ידיים קדימה אל החכה
  p.push(rod([x - 0.05, 1.2, 0.12], [x + 0.28, 1.08, 0.06], 0.05, SKIN, 4));
  p.push(rod([x - 0.05, 1.2, -0.12], [x + 0.22, 1.0, -0.04], 0.05, SKIN, 4));
  return p;
}

export const fishingLineB = {
  id: 'fishingLineB',
  kind: 'high',
  hitbox: { yMin: 1.0, yMax: 3.2, depth: 0.35 },
  build(width) {
    const half = width / 2;
    const fx = -half + 0.3;
    const parts = fisherman(fx);
    // החכה: ידית, סליל, ומוט כפוף חזק מהמתח
    const P0 = [fx + 0.25, 1.02];
    const P1 = [fx + 0.9, 2.7];
    const P2 = [fx + 1.35, 1.9];
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      pts.push([
        (1 - t) * (1 - t) * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0],
        (1 - t) * (1 - t) * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1],
        0,
      ]);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      parts.push(rod(pts[i], pts[i + 1], 0.04 - i * 0.0035, i < 2 ? '#8B5E3C' : '#22303F', 5));
    }
    parts.push(cyl(0.08, 0.08, 0.08, '#C9D1D9', 7, fx + 0.38, 1.12, 0));
    // עמוד הקשירה שבו החוט נתפס
    const bx = half - 0.25;
    parts.push(cyl(0.16, 0.2, 1.05, '#2D3440', 7, bx, 0, 0));
    parts.push(cyl(0.22, 0.22, 0.08, '#2D3440', 7, bx, 1.05, 0));
    const hook = [bx - 0.12, 1.1, 0];
    // החוט המתוח, צהוב-ניאון ועבה מספיק כדי שייראה
    const tip = pts[pts.length - 1];
    parts.push(rod(tip, hook, 0.035, LINE, 4));
    // מצופים על החוט
    for (const t of [0.3, 0.55, 0.8]) {
      const x = tip[0] + (hook[0] - tip[0]) * t;
      const y = tip[1] + (hook[1] - tip[1]) * t;
      parts.push(ball(0.08, '#E63946', x, y, 0));
      parts.push(ball(0.055, '#FFFFFF', x, y + 0.08, 0));
    }
    // ליפוף החוט סביב העמוד
    parts.push(ring(0.21, 0.025, LINE, bx, 0.98, 0, 4, 10, 'y'));
    // דלי ליד הדייג
    parts.push(cyl(0.17, 0.14, 0.34, '#12A4B4', 7, fx + 0.1, 0, 0.45));
    return merge(parts);
  },
};

// זמני, להשוואה בין שתי גרסאות חוט הדיג: הוספת #fish-b לכתובת מציגה את גרסה ב'
// וחלופות נוספות: #slide-boat (סירה במנוף), #slide-hammock (ערסל)
const hash = typeof location !== 'undefined' ? location.hash : '';
const high = hash.includes('fish-b') ? fishingLineB
  : hash.includes('slide-boat') ? boatLift
  : hash.includes('slide-hammock') ? hammock
  : fishingLine;
export const harborObstacles = { low: plank, high, block: bikes };
