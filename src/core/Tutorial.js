// הדרכה "חימום על המזח": ריצת דמו קצרה בקצה הנמל, לפני הריצה הראשונה בשלב 1.
// בדמו אין כישלון והלבבות לא נגמרים. מול כל מכשול המשחק מאט, מופיעה הדגמה של התנועה,
// וממשיכים רק אחרי שהפעולה נעשית. כל המספרים ב-config.js תחת tutorial.
import { CONFIG } from '../config.js';
import { harborObstacles } from '../content/obstacles/harbor.js';
import { beachBall } from '../content/obstacles/beachball.js';
import * as Screens from '../ui/Screens.js';

const FAR = 1e6; // נקודת שמירה, אתגר וקו סיום: אין בדמו, אז הם "רחוקים מאוד"

// המסלול של הדמו, באותו מבנה כמו שלב רגיל (LevelBuilder), כדי שהעולם והמנוע יעבדו בלי שינוי
export function buildTutorialPlan() {
  const T = CONFIG.tutorial;
  const all = [...Array(CONFIG.lanes.count).keys()];
  const mid = 1;
  const obstacles = [
    { d: T.ballAt, kind: 'block', def: beachBall, lanes: [mid] },
    { d: T.laneAt, kind: 'block', def: harborObstacles.block, lanes: [mid] },
    { d: T.jumpAt, kind: 'low', def: harborObstacles.low, lanes: [...all] },
    { d: T.slideAt, kind: 'high', def: harborObstacles.high, lanes: [...all] },
    { d: T.shieldTestAt, kind: 'block', def: harborObstacles.block, lanes: [mid] },
  ];
  obstacles.forEach((o, i) => { o.id = i; o.hit = false; });
  const bonuses = [{ id: 0, d: T.bonusAt, lane: mid, h: CONFIG.bonus.groundHeight, collected: false, type: 'shield' }];
  return {
    length: FAR, checkpoint: FAR, challengeAt: FAR, cart: { d: FAR },
    obstacles, items: [], bonuses, totalItems: 0, tutorial: true,
  };
}

// הצעדים: מתי מאטים, איזו פעולה מחכים לה, ומה כתוב בבועה (טלפון / מחשב)
function steps(plan) {
  const T = CONFIG.tutorial;
  const [, lane, jump, slide] = plan.obstacles;
  const bonus = plan.bonuses[0];
  return [
    { id: 'lane', at: lane.d - lane.def.hitbox.depth / 2, action: 'lane', obstacle: lane,
      touch: 'אופניים! מחליקים ימינה או שמאלה', keys: 'אופניים! לוחצים על חץ ימינה או שמאלה' },
    { id: 'jump', at: jump.d, action: 'jump', obstacle: jump,
      touch: 'קרשים! מחליקים למעלה כדי לקפוץ', keys: 'קרשים! לוחצים על חץ למעלה כדי לקפוץ' },
    { id: 'slide', at: slide.d, action: 'slide', obstacle: slide,
      touch: 'שמשייה! מחליקים למטה כדי לגלוש', keys: 'שמשייה! לוחצים על חץ למטה כדי לגלוש' },
    // הבונוס: מחכים רק אם הדמות לא בנתיב שלו
    { id: 'bonus', at: bonus.d, action: 'bonus', lane: bonus.lane,
      touch: 'בונוס! עוברים לנתיב שלו כדי לאסוף', keys: 'בונוס! עוברים לנתיב שלו כדי לאסוף' },
  ].map((s) => ({ ...s, freeze: T.freezeMeters[s.action] }));
}

// אילו פקודות מותרות: בהתחלה אף אחת (הכדור חייב לפגוע), ואז כל תנועה שכבר נלמדה.
// בזמן המתנה מול מכשול נחשבת רק הפעולה שמלמדים, ותנועה אחרת פשוט לא קורית
const CMDS = { lane: ['left', 'right'], jump: ['jump'], slide: ['slide'], bonus: ['left', 'right'] };

export class Tutorial {
  // game: המשחק. onEnd(skipped): נקרא בסוף הדמו או בדילוג. practice: נפתח מכפתור "תרגול"
  constructor(game, { onEnd, practice }) {
    this.game = game;
    this.onEnd = onEnd;
    this.practice = practice;
    this.keys = !window.matchMedia('(pointer: coarse)').matches;
    this.steps = steps(game.plan);
    this.stepIndex = 0;
    this.learned = new Set();
    this.waiting = null; // הצעד שמחכים לו עכשיו
    this.done = false;
    this.timeScale = 1;
    this.heartsShown = false;
    this.ballHit = false;
    this.shieldShown = false;
    this.ending = false;
    this.timers = [];
    this.offs = ['lane', 'jump', 'slide', 'drop'].map((ev) =>
      game.events.on(ev, () => this.onAction(ev === 'drop' ? 'slide' : ev)));
    this.skipEl = Screens.showSkip(game.ui, () => this.finish(true));
  }

  later(fn, s) { this.timers.push(setTimeout(fn, s * 1000)); }

  bubble(text, seconds, tone) {
    this.bubbleEl?.remove();
    this.bubbleEl = Screens.showBubble(this.game.ui, text, { seconds, tone });
  }

  // מסננים את תור הפקודות לפני שהדמות מקבלת אותו
  filterInput(input) {
    for (const q of [...input.pending()]) {
      const ok = this.waiting ? CMDS[this.waiting.action].includes(q.cmd)
        : [...this.learned].some((a) => CMDS[a].includes(q.cmd));
      if (!ok) input.consume(q);
    }
  }

  onAction(action) {
    const w = this.waiting;
    if (!w || w.action === 'bonus' || w.action !== action) return;
    // קפיצה או גלישה מוקדמות מדי נגמרות לפני המכשול: הן קורות, אבל לא נחשבות, וממשיכים לחכות
    const early = { jump: CONFIG.jump.duration, slide: CONFIG.slide.duration }[action];
    if (early && w.obstacle.d - this.game.runner.d > early * CONFIG.run.baseSpeed * 0.8) return;
    this.release();
  }

  release() {
    const w = this.waiting;
    this.waiting = null;
    this.learned.add(w.action === 'bonus' ? 'lane' : w.action);
    this.hintEl?.remove();
    this.hintEl = null;
    this.bubble('יופי!', CONFIG.tutorial.praiseSeconds, 'praise');
    this.game.audio.play('ui');
  }

  // פגיעה בדמו: הלב מתרוקן, ואחרי רגע מתמלא בחזרה
  onHit() {
    const T = CONFIG.tutorial;
    if (!this.ballHit) {
      this.ballHit = true;
      this.later(() => this.bubble('הלב חזר! בדמו הלבבות לא נגמרים', T.bubbleSeconds), T.heartRefillSeconds);
    }
    this.later(() => {
      const g = this.game;
      if (g.tutorial !== this) return;
      g.hearts = CONFIG.hit.hearts;
      g.hud.setHearts(g.hearts);
    }, T.heartRefillSeconds);
  }

  onBonus() {
    if (this.shieldShown) return;
    this.shieldShown = true;
    this.bubble('מגן! 5 שניות שבהן שום מכשול לא פוגע בך', CONFIG.tutorial.bubbleSeconds);
  }

  // נקרא בכל פריים, עם הזמן האמיתי (לא המואט). מחזיר את קצב הזמן של המשחק
  update(dt) {
    const g = this.game;
    const T = CONFIG.tutorial;
    const r = g.runner;
    // ההסבר על הלבבות: אחרי ששם ההדרכה נעלם, ולפני שהכדור מגיע
    this.clock = (this.clock || 0) + dt;
    if (!this.heartsShown && g.state === 'running' && this.clock >= CONFIG.ui.levelNameSeconds) {
      this.heartsShown = true;
      this.bubble('יש לך 3 לבבות בכל שלב. כל פגיעה מורידה לב.', T.bubbleSeconds + 0.6);
    }
    // הצעד הבא: כשמתקרבים אליו מתחילים להאט ומציגים את ההדגמה
    const next = this.steps[this.stepIndex];
    if (!this.waiting && next && r.d >= next.at - T.slowMeters) {
      this.stepIndex++;
      const already = next.action === 'bonus' && r.lane === next.lane && !r.changingLane;
      if (!already) {
        this.waiting = next;
        const dir = next.action === 'bonus' ? (next.lane > r.lane ? 'right' : 'left') : next.action;
        this.bubble(this.keys ? next.keys : next.touch, 0);
        this.hintEl = Screens.showGestureHint(g.ui, dir, this.keys);
      }
    }
    const w = this.waiting;
    if (w && w.action === 'bonus' && r.lane === w.lane) this.release();

    let target = 1;
    let frozen = false;
    if (this.waiting) {
      target = T.slowFactor;
      frozen = r.d >= this.waiting.at - this.waiting.freeze;
    }
    if (frozen) this.timeScale = 0;
    else {
      const k = Math.min(1, dt / T.slowRampSeconds);
      this.timeScale += (Math.max(target, 0.02) - this.timeScale) * Math.min(1, k * 3);
      if (Math.abs(this.timeScale - target) < 0.01) this.timeScale = target;
    }

    if (!this.ending && r.d >= T.endAt) {
      this.ending = true;
      this.bubble(this.practice ? 'כל הכבוד! חוזרים למפה' : 'מוכנים? רצים לנמל!', T.endSeconds, 'praise');
      this.later(() => this.finish(false), T.endSeconds);
    }
    return this.timeScale;
  }

  finish(skipped) {
    if (this.done) return;
    this.dispose();
    this.onEnd(skipped);
  }

  // יציאה באמצע (מפה / התחלה מחדש) או בסוף
  dispose() {
    this.done = true;
    this.timers.forEach(clearTimeout);
    this.offs.forEach((off) => off());
    for (const k of ['bubbleEl', 'hintEl', 'skipEl']) { this[k]?.remove(); this[k] = null; }
  }
}
