// חלופות למכשול "גולשים מתחת" בנמל, להשוואה (זמני, עד שאיתי בוחר).
// #slide-boat: סירה תלויה במנוף סירות. #slide-hammock: ערסל בין שני עמודי פנס.
import * as THREE from 'three';
import { box, cyl, ball, rod, merge, paint } from '../../art/kit.js';

// גוף סירה לאורך ציר X: חרטום מחודד, תחתית בצורת V
function hull(len, beam, h, color, stripe) {
  const g = new THREE.BoxGeometry(len, h, beam, 8, 2, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    const u = (x / len) + 0.5; // 0 = ירכתיים, 1 = חרטום
    // חרטום מתחדד
    const taper = u > 0.6 ? 1 - Math.pow((u - 0.6) / 0.4, 1.6) : 1;
    z *= Math.max(0.04, taper);
    // תחתית V
    if (y < 0) {
      z *= 0.25;
      y += u > 0.7 ? (u - 0.7) * h * 1.4 : 0;
    }
    // החרטום עולה מעט
    if (y > 0) y += u > 0.7 ? (u - 0.7) * h * 0.5 : 0;
    p.setXYZ(i, x, y, z);
  }
  g.translate(0, h / 2, 0);
  const parts = [paint(g, color)];
  parts.push(box(len * 0.98, 0.07, beam * 1.01 * 0.98, stripe, -len * 0.03, h * 0.72, 0));
  return parts;
}

export const boatLift = {
  id: 'boatLift',
  kind: 'high',
  hitbox: { yMin: 1.0, yMax: 3.4, depth: 1.2 },
  build(width) {
    const parts = [];
    const half = width / 2 - 0.15;
    const BLUE = '#1E5FA8';
    // מסגרת המנוף: רגליים בשני הצדדים וקורה עליונה
    for (const x of [-half, half]) {
      parts.push(rod([x, 0, -0.55], [x, 3.4, 0], 0.07, BLUE, 6));
      parts.push(rod([x, 0, 0.55], [x, 3.4, 0], 0.07, BLUE, 6));
      parts.push(box(0.2, 0.12, 1.3, '#2A2F38', x, 0, 0));
      for (const z of [-0.55, 0.55]) parts.push(cyl(0.08, 0.08, 0.1, '#2A2F38', 8, x, 0.02, z));
    }
    parts.push(box(width - 0.2, 0.22, 0.22, BLUE, 0, 3.35, 0));
    parts.push(box(width - 0.2, 0.06, 0.24, '#FFC93C', 0, 3.33, 0));
    // הסירה התלויה: התחתית שלה בגובה הראש
    const len = Math.min(width - 0.7, 5.2);
    const big = width > 3;
    const boat = hull(len, big ? 1.5 : 1.0, big ? 0.75 : 0.6, '#FFFFFF', big ? '#12A4B4' : '#E63946');
    for (const g of boat) { g.translate(0, 1.15, 0); parts.push(g); }
    if (big) {
      parts.push(box(1.3, 0.55, 0.9, '#F4F1EA', -len * 0.12, 1.85, 0));
      parts.push(box(1.32, 0.18, 0.92, '#12A4B4', -len * 0.12, 2.25, 0));
    } else {
      parts.push(box(0.5, 0.06, 0.8, '#D9C3A0', -len * 0.1, 1.72, 0));
    }
    // רצועות הרמה מהקורה אל מתחת לסירה
    for (const sx of [-len * 0.28, len * 0.22]) {
      parts.push(rod([sx, 3.3, -0.12], [sx, 1.12, -0.12], 0.035, '#FFC93C', 4));
      parts.push(rod([sx, 3.3, 0.12], [sx, 1.12, 0.12], 0.035, '#FFC93C', 4));
      parts.push(box(0.1, 0.05, big ? 0.6 : 0.4, '#FFC93C', sx, 1.12, 0));
    }
    // טיפות מים שמטפטפות מהסירה (פרט קטן)
    parts.push(ball(0.05, '#7FD3E0', len * 0.05, 0.75, 0.05));
    parts.push(ball(0.04, '#7FD3E0', -len * 0.15, 0.45, -0.05));
    return merge(parts);
  },
};

export const hammock = {
  id: 'hammock',
  kind: 'high',
  hitbox: { yMin: 1.0, yMax: 3.0, depth: 0.6 },
  build(width) {
    const parts = [];
    const half = width / 2 - 0.15;
    // שני עמודים (פנסי רחוב קטנים)
    for (const x of [-half, half]) {
      parts.push(cyl(0.08, 0.1, 2.6, '#3A4556', 6, x, 0, 0));
      parts.push(box(0.3, 0.2, 0.3, '#FFF1C1', x, 2.6, 0));
      parts.push(box(0.36, 0.06, 0.36, '#3A4556', x, 2.8, 0));
    }
    // בד הערסל: פסים צבעוניים, משתלשל בצורת קשת
    const cols = ['#FF6B35', '#FFC93C', '#12A4B4', '#FFF4E2'];
    const n = 14;
    const top = 1.9;
    const low = 1.22;
    const yAt = (x) => low + (top - low) * Math.pow(x / half, 2);
    for (let i = 0; i < n; i++) {
      const x0 = -half + 0.25 + (i * (2 * half - 0.5)) / n;
      const x1 = -half + 0.25 + ((i + 1) * (2 * half - 0.5)) / n;
      const w = x1 - x0;
      const b = box(w + 0.02, 0.06, 0.75, cols[i % cols.length], 0, 0, 0);
      b.rotateZ(Math.atan2(yAt(x1) - yAt(x0), w));
      b.translate((x0 + x1) / 2, (yAt(x0) + yAt(x1)) / 2 - 0.03, 0);
      parts.push(b);
    }
    // חבלים לעמודים
    for (const s of [-1, 1]) {
      const xe = s * (half - 0.25);
      parts.push(rod([s * half, 2.25, 0], [xe, yAt(xe), 0.3], 0.02, '#E9E1D2', 3));
      parts.push(rod([s * half, 2.25, 0], [xe, yAt(xe), -0.3], 0.02, '#E9E1D2', 3));
    }
    // אדם רגוע בתוך הערסל: כובע, משקפי שמש ועיתון
    const cx = -0.15;
    const by = yAt(cx) + 0.12;
    parts.push(box(1.0, 0.24, 0.4, '#FFFFFF', cx, by - 0.05, 0)); // גוף בגופייה
    parts.push(ball(0.16, '#C98E66', cx - 0.62, by + 0.22, 0, 1)); // ראש
    parts.push(cyl(0.25, 0.25, 0.03, '#F2EBD9', 8, cx - 0.64, by + 0.34, 0)); // כובע
    parts.push(cyl(0.12, 0.14, 0.1, '#F2EBD9', 8, cx - 0.64, by + 0.36, 0));
    parts.push(box(0.04, 0.05, 0.26, '#1B2333', cx - 0.5, by + 0.24, 0)); // משקפי שמש
    parts.push(box(0.03, 0.42, 0.5, '#F7F7F7', cx - 0.2, by + 0.18, 0)); // עיתון
    parts.push(rod([cx + 0.45, by, 0.1], [cx + 0.95, by + 0.1, 0.12], 0.07, '#C98E66', 5)); // רגליים
    parts.push(rod([cx + 0.45, by, -0.1], [cx + 0.95, by + 0.05, -0.14], 0.07, '#C98E66', 5));
    parts.push(box(0.12, 0.06, 0.16, '#E63946', cx + 1.0, by + 0.08, 0.12)); // כפכפים
    parts.push(box(0.12, 0.06, 0.16, '#E63946', cx + 1.0, by + 0.03, -0.14));
    return merge(parts);
  },
};
