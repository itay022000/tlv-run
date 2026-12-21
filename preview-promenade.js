// הצעות למכשול הגבוה החדש בטיילת (טיוטה לאישור, לא בשימוש במשחק).
// כל מכשול: build(width) כמו במשחק. החלק הנמוך ביותר מעל 1.05 מ' (גולשים מתחתיו), וחוסם בגובה של דמות עומדת
import * as THREE from 'three';
import { box, cyl, ball, rod, merge, paint } from './src/art/kit.js';

const LANE = 2.3;
const lanesOf = (width) => Math.max(1, Math.round(width / LANE));

// ---------- 1. מקלחת חוף: עמודי נירוסטה, צינור עליון וראשי מקלחת שתלויים מעל השביל ----------
export function beachShower(width) {
  const p = [];
  const half = width / 2;
  const n = lanesOf(width);
  const STEEL = '#C9D1D8', DARK = '#7D8893', BLUE = '#2E8BC9';
  // עמודים בשני הצדדים, מחוץ לנתיבים, עם בסיס בטון
  for (const x of [-half - 0.15, half + 0.15]) {
    p.push(cyl(0.07, 0.07, 2.55, STEEL, 8, x, 0, 0));
    p.push(box(0.4, 0.12, 0.4, '#D8D2C4', x, 0, 0));
    p.push(ball(0.09, STEEL, x, 2.55, 0));
  }
  // צינור עליון לאורך כל הרוחב, וצינור תחתון שמחבר את ראשי המקלחת
  p.push(rod([-half - 0.15, 2.45, 0], [half + 0.15, 2.45, 0], 0.06, STEEL));
  p.push(rod([-half - 0.15, 1.42, 0], [half + 0.15, 1.42, 0], 0.07, STEEL));
  // לכל נתיב: שני ראשי מקלחת, צינור יורד, ידית כחולה וטיפות
  for (let i = 0; i < n; i++) {
    const cx = -half + LANE * (i + 0.5);
    for (const dx of [-0.55, 0.55]) {
      const x = cx + dx;
      p.push(rod([x, 2.45, 0], [x, 1.42, 0], 0.05, STEEL));
      // ראש מקלחת רחב שפונה למטה
      p.push(cyl(0.26, 0.09, 0.16, STEEL, 10, x, 1.16, 0));
      p.push(cyl(0.25, 0.25, 0.03, DARK, 10, x, 1.15, 0));
      p.push(box(0.12, 0.05, 0.05, BLUE, x, 1.9, 0.07)); // ידית
      // טיפות מים קצרות מתחת לראש (לא עד הרצפה, כדי שיהיה ברור שגולשים מתחת)
      for (let k = 0; k < 9; k++) {
        const a = k * 0.7 + i;
        p.push(box(0.035, 0.16, 0.035, '#5FC3EC', x + Math.cos(a) * 0.17, 0.95 - (k % 3) * 0.12, Math.sin(a) * 0.17));
      }
    }
  }
  return merge(p);
}

// ---------- 2. מתקן כושר: סולם קופים ירוק-צהוב מעל השביל ----------
export function fitnessBars(width) {
  const p = [];
  const half = width / 2;
  const n = lanesOf(width);
  const GREEN = '#3B9C5A', YELLOW = '#F2C230', DARKG = '#2A6E40';
  const H = 1.35; // הסולם: נמוך מספיק כדי לחסום דמות עומדת
  // עמודים בצדדים, מחוץ לנתיבים, בזוגות (לפני ואחרי)
  for (const x of [-half - 0.12, half + 0.12]) for (const z of [-0.55, 0.55]) {
    p.push(cyl(0.07, 0.07, 2.2, GREEN, 8, x, 0, z));
    p.push(ball(0.08, YELLOW, x, 2.2, z));
  }
  // שתי קורות אורך לאורך כל הרוחב, ושלבים לרוחב
  for (const z of [-0.55, 0.55]) p.push(rod([-half - 0.12, H, z], [half + 0.12, H, z], 0.06, GREEN));
  const rungs = Math.round(width / 0.32);
  for (let k = 0; k <= rungs; k++) {
    const x = -half + (width * k) / rungs;
    p.push(rod([x, H, -0.55], [x, H, 0.55], 0.035, k % 2 ? YELLOW : DARKG));
  }
  // מוט מתח גבוה מעל, וטבעות התעמלות תלויות (בגובה הסולם, לא מתחתיו)
  p.push(rod([-half - 0.12, 2.15, 0], [half + 0.12, 2.15, 0], 0.045, GREEN));
  for (let i = 0; i < n; i++) {
    const cx = -half + LANE * (i + 0.5);
    for (const dx of [-0.3, 0.3]) {
      p.push(rod([cx + dx, 2.15, 0], [cx + dx, 1.62, 0], 0.012, '#2B2F36'));
      const g = new THREE.TorusGeometry(0.1, 0.022, 5, 12);
      g.translate(cx + dx, 1.52, 0);
      p.push(paint(g, YELLOW));
    }
  }
  return merge(p);
}

// ---------- 3. סככת צל: מפרשי בד לבנים מתוחים, עם פינה נמוכה שקשורה בחבל ----------
export function shadeSail(width) {
  const p = [];
  const half = width / 2;
  const n = lanesOf(width);
  const WOOD = '#9B6B43', CLOTH = ['#FFFFFF', '#F2E6CF', '#E9F4F5'];
  // עמודי עץ בצדדים
  for (const x of [-half - 0.15, half + 0.15]) {
    p.push(cyl(0.09, 0.1, 2.9, WOOD, 7, x, 0, -0.6));
    p.push(cyl(0.09, 0.1, 1.9, WOOD, 7, x, 0, 0.7));
  }
  // לכל נתיב מפרש משולש: שתי פינות גבוהות מאחור, ופינה אחת נמוכה בחזית
  for (let i = 0; i < n; i++) {
    const x0 = -half + LANE * i - (i === 0 ? 0.15 : 0), x1 = -half + LANE * (i + 1) + (i === n - 1 ? 0.15 : 0);
    const mid = (x0 + x1) / 2;
    const geo = new THREE.BufferGeometry();
    const v = [x0, 2.8, -0.6, x1, 2.8, -0.6, mid, 1.3, 0.75];
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...v, v[0], v[1], v[2] + 0.001, v[6], v[7], v[8] + 0.001, v[3], v[4], v[5] + 0.001], 3));
    geo.computeVertexNormals();
    p.push(paint(geo, CLOTH[i % CLOTH.length]));
    // שוליים כהים בתחתית המפרש, וטבעת בפינה הנמוכה
    p.push(rod([x0, 2.8, -0.6], [mid, 1.3, 0.75], 0.025, '#C9B48F'));
    p.push(rod([x1, 2.8, -0.6], [mid, 1.3, 0.75], 0.025, '#C9B48F'));
    p.push(ball(0.06, '#8A8F96', mid, 1.28, 0.75));
    // חבל מהפינה הנמוכה אל העמוד הקרוב, ופס מתוח בגובה הפינה (מה שחוסם דמות עומדת)
    p.push(rod([mid, 1.28, 0.75], [x0 < -half ? -half - 0.15 : x0, 1.85, 0.7], 0.015, '#B9A27A'));
    p.push(rod([mid, 1.28, 0.75], [x1 > half ? half + 0.15 : x1, 1.85, 0.7], 0.015, '#B9A27A'));
  }
  return merge(p);
}
