// מכשולי הנמל (גרסה זמנית לשלב 1, צורות פשוטות).
// כל מכשול: סוג (low = קופצים, high = גולשים, block = עוברים נתיב), גבולות פגיעה ומודל.
// הוספת מכשול חדש = אובייקט חדש כזה, בלי לגעת במנוע.
import { box, cyl, ball, merge, moved } from '../../art/kit.js';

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

// חוט דיג מתוח: גולשים מתחתיו. כמה חוטים בגבהים שונים, עם מצופים ודגים קטנים
export const fishingLine = {
  id: 'fishingLine',
  kind: 'high',
  hitbox: { yMin: 1.0, yMax: 3.2, depth: 0.35 },
  build(width) {
    const parts = [];
    const half = width / 2 - 0.05;
    // עמודים בקצוות
    for (const sx of [-half, half]) {
      parts.push(cyl(0.07, 0.09, 3.0, '#5B6573', 6, sx, 0, 0));
      parts.push(ball(0.12, '#FF6B35', sx, 3.05, 0));
    }
    // חוטים
    const heights = [1.12, 1.7, 2.3, 2.85];
    for (const h of heights) {
      parts.push(box(width - 0.1, 0.035, 0.035, '#F4F4F4', 0, h, 0));
    }
    // מצופים ודגים תלויים על החוט התחתון (כדי שיהיה ברור איפה הוא)
    const n = Math.max(2, Math.round(width / 0.8));
    for (let i = 0; i < n; i++) {
      const x = -half + 0.4 + (i * (width - 0.9)) / Math.max(1, n - 1);
      if (i % 2 === 0) {
        parts.push(ball(0.11, i % 4 === 0 ? '#E63946' : '#FFC93C', x, 1.0, 0));
      } else {
        const fish = box(0.08, 0.26, 0.05, '#7FB3C8', x, 0.8, 0);
        parts.push(fish);
        parts.push(box(0.14, 0.06, 0.05, '#7FB3C8', x, 0.78, 0));
      }
    }
    return merge(parts);
  },
};

// אופני השכרה ירוקים מוחנים (גנריים, בלי שם ובלי לוגו): חוסמים נתיב
export const bikes = {
  id: 'bikes',
  kind: 'block',
  hitbox: { yMin: 0, yMax: 2.4, depth: 1.9 },
  build(width) {
    const parts = [];
    const GREEN = '#2E9E5B';
    const TIRE = '#2A2F38';
    // שני זוגות אופניים זה ליד זה, לאורך הנתיב
    const offsets = width > 1.5 ? [-0.45, 0.45] : [0];
    for (const ox of offsets) {
      for (const z of [-0.62, 0.62]) {
        const wheel = cyl(0.36, 0.36, 0.08, TIRE, 8);
        moved(wheel, 0, -0.04, 0, 0, 0, Math.PI / 2); // ציר הגלגל לרוחב
        wheel.translate(ox, 0.36, z);
        parts.push(wheel);
      }
      // שלדה
      const frame = box(0.08, 0.08, 1.25, GREEN, ox, 0.62, 0);
      parts.push(frame);
      const down = box(0.08, 0.5, 0.08, GREEN, ox, 0.36, 0.1);
      parts.push(down);
      // כידון ומושב
      parts.push(box(0.06, 0.4, 0.06, GREEN, ox, 0.6, -0.55));
      parts.push(box(0.5, 0.05, 0.05, '#20262F', ox, 1.0, -0.55));
      parts.push(box(0.2, 0.06, 0.28, '#20262F', ox, 0.98, 0.42));
      parts.push(box(0.06, 0.32, 0.06, GREEN, ox, 0.66, 0.42));
      // סל קדמי
      parts.push(box(0.34, 0.2, 0.26, '#3DBE74', ox, 0.88, -0.78));
    }
    // עמוד עגינה עם שלט גבוה (בלי טקסט ובלי לוגו)
    parts.push(box(0.16, 1.1, 0.16, '#C9D1D9', 0, 0, 1.05));
    parts.push(box(0.12, 1.5, 0.12, '#8D99A6', 0, 0.9, 1.05));
    parts.push(box(0.9, 0.5, 0.08, GREEN, 0, 2.0, 1.05));
    parts.push(box(0.7, 0.12, 0.09, '#FFFFFF', 0, 2.2, 1.05));
    return merge(parts);
  },
};

export const harborObstacles = { low: plank, high: fishingLine, block: bikes };
