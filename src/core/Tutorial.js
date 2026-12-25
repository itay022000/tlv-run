// הדרכה: ריצת דמו קצרה, לפני הריצה הראשונה בשלב 1 ("אימון בנמל", תמיד עם הרץ),
// ואימון מכפתור "אימון" במפה, בשלב של הדמות שנבחרה ("אימון בטיילת" של המצילה וכו').
// בדמו אין כישלון והלבבות לא נגמרים. מול כל מכשול המשחק מאט, מופיעה הדגמה של התנועה,
// וממשיכים רק אחרי שהפעולה נעשית. כל המספרים ב-config.js תחת tutorial.
// הטקסטים, המכשולים, הפריט והמכשול המתגלגל של כל שלב: בקובץ השלב, תחת practice
import { CONFIG } from '../config.js';
import * as Screens from '../ui/Screens.js';

const FAR = 1e6; // נקודת שמירה, אתגר וקו סיום: אין בדמו, אז הם "רחוקים מאוד"

// מכשולים שזזים בשלב (רץ ממול, רוכב, רוכל) זזים גם באימון, בדיוק כמו בשלב

// בסיס לשלב: בלי האתגר, הרמפות, הגשם והחלקים המאוחרים של השלב. רק תחילת השלב, קרקע ישרה וצפויה
export function practiceLevel(level) {
  const sc = level.scenery;
  const first = sc.sections ? sc.sections()[0] : null;
  return {
    ...level,
    challenge: null,
    scenery: {
      ...sc,
      sections: first ? () => [{ ...first, from: 0 }] : undefined,
      ramps: undefined,
      rain: undefined,
    },
  };
}

// המסלול של הדמו, באותו מבנה כמו שלב רגיל (LevelBuilder), כדי שהעולם והמנוע יעבדו בלי שינוי.
// shieldSeconds: כמה זמן המגן של הדמות נמשך (אצל המצילה יותר). שובל הפריטים מתחיל רק אחרי שהמגן נגמר
export function buildTutorialPlan(level, shieldSeconds) {
  const T = CONFIG.tutorial;
  // המגן נאסף ב-bonusAt ונגמר כעבור shieldSeconds. הבועה על הפריטים מופיעה בדיוק כשהוא נגמר, והשובל אחריה
  const shieldEnd = T.bonusAt + shieldSeconds * CONFIG.run.baseSpeed;
  const trailAt = shieldEnd + T.trailBubbleMeters;
  const trailEnd = trailAt + (T.trailItems - 1) * CONFIG.items.spacing;
  const all = [...Array(CONFIG.lanes.count).keys()];
  const mid = 1;
  const ob = level.obstacles;
  const obstacles = [
    { d: T.ballAt, kind: 'block', def: level.practice.rolling, lanes: [mid] },
    { d: T.laneAt, kind: 'block', def: ob.block, lanes: [mid] },
    { d: T.jumpAt, kind: 'low', def: ob.low, lanes: [...all] },
    { d: T.slideAt, kind: 'high', def: ob.high, lanes: [...all] },
    { d: T.shieldTestAt, kind: 'block', def: ob.block, lanes: [mid] },
  ];
  obstacles.forEach((o, i) => { o.id = i; o.hit = false; });
  const bonuses = [{ id: 0, d: T.bonusAt, lane: mid, h: CONFIG.bonus.groundHeight, collected: false, type: 'shield' }];
  // שובל פריטים בנתיב האמצעי, אחרי המכשול שהמגן מעיף: מלמד שאוספים פריטים בשביל הכוכבים
  const items = Array.from({ length: T.trailItems }, (_, k) => ({
    id: k, d: trailAt + k * CONFIG.items.spacing, lane: mid, h: CONFIG.items.height, collected: false,
  }));
  return {
    length: FAR, checkpoint: FAR, challengeAt: FAR, cart: { d: FAR },
    obstacles, items, bonuses, totalItems: items.length, tutorial: true,
    trailAt, trailEnd, endAt: trailEnd + T.endAfterTrailMeters,
  };
}

// הצעדים: מתי מאטים, איזו פעולה מחכים לה, ומה כתוב בבועה (טלפון / מחשב). P = practice של השלב
function steps(plan, P) {
  const T = CONFIG.tutorial;
  const [, lane, jump, slide] = plan.obstacles;
  const bonus = plan.bonuses[0];
  return [
    { id: 'lane', at: lane.d - lane.def.hitbox.depth / 2, action: 'lane', obstacle: lane,
      touch: `${P.lane}! מחליקים ימינה או שמאלה כדי לעבור נתיב`, keys: `${P.lane}! לוחצים על חץ ימינה או שמאלה כדי לעבור נתיב` },
    { id: 'jump', at: jump.d, action: 'jump', obstacle: jump,
      touch: `${P.jump}! מחליקים למעלה כדי לקפוץ`, keys: `${P.jump}! לוחצים על חץ למעלה כדי לקפוץ` },
    { id: 'slide', at: slide.d, action: 'slide', obstacle: slide,
      touch: `${P.slide}! מחליקים למטה כדי לגלוש`, keys: `${P.slide}! לוחצים על חץ למטה כדי לגלוש` },
    // הבונוס: בלי הדגמה. הדמות עוברת לבד לנתיב שלו (update)
    { id: 'bonus', at: bonus.d, action: 'bonus', lane: bonus.lane },
  ].map((s) => ({ ...s, freeze: T.freezeMeters[s.action] }));
}

// טווח המרחקים מהמכשול (מטרים, ממרכזו) שבו קפיצה או גלישה שמתחילות עכשיו עוברות אותו בשלום.
// מחושב מהמספרים של config.js, כך שכיוונון של הקפיצה או הגלישה מתעדכן כאן לבד
function clearWindow(action, o) {
  const speed = CONFIG.run.baseSpeed;
  const reach = o.def.hitbox.depth / 2 + CONFIG.runner.halfDepth; // מאיפה עד איפה הגוף חופף למכשול
  if (action === 'jump') {
    // החלק של הקפיצה שבו הרגליים מעל המכשול: u(1-u) > yMax / 4H
    const k = o.def.hitbox.yMax / (4 * CONFIG.jump.height);
    const u0 = (1 - Math.sqrt(1 - 4 * k)) / 2;
    const run = CONFIG.jump.duration * speed;
    return [reach + u0 * run, (1 - u0) * run - reach];
  }
  if (action === 'slide') return [reach, CONFIG.slide.duration * speed - reach];
  return [0, Infinity];
}

// אילו פקודות מותרות: בהתחלה אף אחת (הכדור חייב לפגוע), ואז כל תנועה שכבר נלמדה.
// בזמן המתנה מול מכשול נחשבת רק הפעולה שמלמדים, ותנועה אחרת פשוט לא קורית
const CMDS = { lane: ['left', 'right'], jump: ['jump'], slide: ['slide'], bonus: ['left', 'right'] };

export class Tutorial {
  // game: המשחק. onEnd(exited): נקרא בסוף הדמו, או ביציאה מהאימון. practice: נפתח מכפתור "אימון" במפה
  constructor(game, { onEnd, practice }) {
    this.game = game;
    this.onEnd = onEnd;
    this.practice = practice;
    this.keys = !window.matchMedia('(pointer: coarse)').matches;
    this.steps = steps(game.plan, game.practiceInfo);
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
    // בדמו הראשון אין דילוג: כל שחקן לומד את השליטה. באימון אפשר לצאת, חזרה למפה
    if (practice) this.skipEl = Screens.showExit(game.ui, 'יציאה', () => this.finish(true));
  }

  later(fn, s) { this.timers.push(setTimeout(fn, s * 1000)); }

  bubble(text, seconds, tone) {
    this.bubbleEl?.remove();
    this.bubbleEl = Screens.showBubble(this.game.ui, text, { seconds, tone });
  }

  // מסננים את תור הפקודות לפני שהדמות מקבלת אותו
  filterInput(input) {
    const lockLanes = this.bonusLaneLocked();
    for (const q of [...input.pending()]) {
      let ok = this.waiting ? CMDS[this.waiting.action].includes(q.cmd)
        : [...this.learned].some((a) => CMDS[a].includes(q.cmd));
      // בקטע הנעול גם קפיצה וגלישה חסומות: אחרת אפשר לעבור מעל המגן או הפריטים (או מתחתם) ולא לאסוף אותם
      if (lockLanes) ok = false;
      if (!ok) input.consume(q);
    }
  }

  // מול המגן הדמות עוברת לבד לנתיב שלו (כמו ההובלה אחרי מבוי סתום בדיזנגוף), ומשם אי אפשר לעבור נתיב,
  // לקפוץ או לגלוש ברצף: עד שהמגן נאסף, דרך המכשול שהמגן מעיף, ועד סוף שובל הפריטים
  bonusLaneLocked() {
    const b = this.game.plan.bonuses[0];
    const r = this.game.runner;
    if (!b) return false;
    const T = CONFIG.tutorial;
    return r.d >= b.d - T.slowMeters && r.d <= this.game.plan.trailEnd + 1;
  }

  onAction(action) {
    const w = this.waiting;
    if (!w || w.action === 'bonus' || w.action !== action) return;
    // נחשבת רק פעולה שבאמת עוברת את המכשול. קפיצה או גלישה מוקדמות מדי קורות, אבל לא נחשבות,
    // והדמו ממשיך לחכות (ולא נעצר בזמן שהדמות באוויר או גולשת, ראו update)
    const dist = w.obstacle.d - this.game.runner.d;
    const [min, max] = clearWindow(w.action, w.obstacle);
    if (dist < min || dist > max) return;
    this.release();
  }

  release() {
    const w = this.waiting;
    this.waiting = null;
    this.learned.add(w.action === 'bonus' ? 'lane' : w.action);
    this.hintEl?.remove();
    this.hintEl = null;
    const T = CONFIG.tutorial;
    const sb = this.stepBubble;
    this.stepBubble = null;
    if (sb && sb === this.bubbleEl && sb.isConnected) {
      // בועת ההנחיה לא נעלמת מיד: היא מקבלת "✓ יופי!" בתוכה, ונשארת עד שעבר הזמן המינימלי שלה
      const shown = (performance.now() - sb.shownAt) / 1000;
      const left = Math.max(T.stepBubbleMinSeconds - shown, T.praiseSeconds);
      const ok = document.createElement('span');
      ok.className = 'tut-ok';
      ok.textContent = '✓ יופי!';
      sb.appendChild(ok);
      sb.classList.add('done');
      setTimeout(() => sb.classList.add('out'), left * 1000);
      setTimeout(() => { sb.remove(); if (this.bubbleEl === sb) this.bubbleEl = null; }, left * 1000 + 250);
    } else {
      this.bubble('יופי!', T.praiseSeconds, 'praise');
    }
    this.game.audio.play('ui');
    this.timeScale = 1; // ההילוך האיטי נגמר מיד עם הלחיצה
  }

  // פגיעה בדמו: הלב מתרוקן כמו בריצה אמיתית (הוא לא חוזר). הלב האחרון לא יורד, כך שאין כישלון (ב-Game)
  // saved: הפגיעה הייתה מורידה את הלב האחרון, והוא נשמר (הודעה פעם אחת בכל דמו)
  onHit(saved) {
    if (saved) {
      if (this.savedShown) return;
      this.savedShown = true;
      this.bubble(this.practice ? 'אופס! באימון הלב האחרון נשמר' : 'אופס! בדמו הלב האחרון נשמר', CONFIG.tutorial.bubbleSeconds);
      return;
    }
    this.ballHit = true; // בלי בועה: רואים את הלב מתרוקן למעלה
  }

  onBonus() {
    if (this.shieldShown) return;
    this.shieldShown = true;
    const secs = this.game.perks.shieldSeconds || CONFIG.bonus.seconds; // אצל המצילה המגן נמשך יותר
    this.bubble(`מגן! ${secs} שניות שבהן שום מכשול לא פוגע בך`, CONFIG.tutorial.bubbleSeconds);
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
      this.bubble('יש לך 3 לבבות בכל שלב, כל פגיעה מורידה לב', T.bubbleSeconds + 0.6);
    }
    // הצעד הבא: כשמתקרבים אליו מתחילים להאט ומציגים את ההדגמה
    const next = this.steps[this.stepIndex];
    // קפיצה וגלישה: ההדגמה מתחילה רק כשהמכשול כבר בטווח שבו לחיצה מיידית עוברת אותו,
    // כך שהלחיצה הראשונה על הכפתור המבוקש מבצעת את הפעולה מיד, ותמיד בהצלחה
    const startDist = next && next.obstacle && next.action !== 'lane'
      ? Math.min(T.slowMeters, clearWindow(next.action, next.obstacle)[1] - T.windowMarginMeters)
      : T.slowMeters;
    if (!this.waiting && next && r.d >= next.at - startDist) {
      this.stepIndex++;
      if (next.action === 'bonus') {
        // הבונוס: בלי הדגמה ובלי המתנה. הדמות עוברת לבד לנתיב המגן
        if (r.lane !== next.lane) r.startLaneChange(next.lane, T.guideLaneSeconds * Math.abs(r.lane - next.lane));
        return this.endTick(dt);
      }
      const already = next.action === 'bonus' && r.lane === next.lane && !r.changingLane;
      if (!already) {
        this.waiting = next;
        const dir = next.action === 'bonus' ? (next.lane > r.lane ? 'right' : 'left') : next.action;
        this.bubble(this.keys ? next.keys : next.touch, 0);
        this.stepBubble = this.bubbleEl;
        this.stepBubble.shownAt = performance.now();
        this.hintEl = Screens.showGestureHint(g.ui, dir, this.keys);
      }
    }
    const w = this.waiting;
    if (w && w.action === 'bonus' && r.lane === w.lane) this.release();

    // עברנו את המכשול בלי שהפעולה נחשבה (למשל קפיצה מוקדמת שנחתה עליו): ממשיכים הלאה
    const ob = this.waiting?.obstacle;
    if (ob && r.d > ob.d + ob.def.hitbox.depth / 2 + CONFIG.runner.halfDepth + 0.5) {
      this.learned.add(this.waiting.action);
      this.waiting = null;
      this.hintEl?.remove();
      this.hintEl = null;
      this.bubbleEl?.remove();
    }

    let target = 1;
    let frozen = false;
    if (this.waiting) {
      target = T.slowFactor;
      // עוצרים רק כשהדמות על הקרקע, אחרת היא "תיתקע" באוויר בלי יכולת לקפוץ שוב
      const busy = r.airborne || r.sliding || r.changingLane;
      frozen = !busy && r.d >= this.waiting.at - this.waiting.freeze;
    }
    // מחכים הרבה זמן במקום: הבועה וההדגמה "קופצות" פעם אחת כל כמה שניות, כדי למשוך את העין (בלי טקסט חדש)
    this.waitedFor = frozen ? (this.waitedFor || 0) + dt : 0;
    if (frozen && T.nudgeAfterSeconds > 0 && this.waitedFor >= (this.nextNudgeAt || T.nudgeAfterSeconds)) {
      this.nextNudgeAt = this.waitedFor + T.nudgeEverySeconds;
      for (const el of [this.stepBubble, this.hintEl]) {
        if (!el) continue;
        el.classList.remove('nudge');
        void el.offsetWidth; // כדי שהאנימציה תתחיל מחדש
        el.classList.add('nudge');
      }
    }
    if (!frozen) this.nextNudgeAt = 0;
    if (frozen) this.timeScale = 0;
    else {
      const k = Math.min(1, dt / T.slowRampSeconds);
      this.timeScale += (Math.max(target, 0.02) - this.timeScale) * Math.min(1, k * 3);
      if (Math.abs(this.timeScale - target) < 0.01) this.timeScale = target;
    }

    // שובל הפריטים: בועה קצרה, והמונה מופיע (כמו בריצה אמיתית)
    // רק אחרי שהמגן נגמר (החסינות והפריטים לא באים יחד)
    if (!this.trailShown && r.d >= g.plan.trailAt - T.trailBubbleMeters && !g.bonus) {
      this.trailShown = true;
      g.hud.setTutorial(false);
      g.hud.setCount(g.count);
      this.bubble(g.practiceInfo.trail, T.bubbleSeconds);
    }
    if (!this.ending && r.d >= g.plan.endAt) {
      this.ending = true;
      // במחשב: גם המקשים שהדמו לא מלמד (השהיה והשתקה)
      const sub = this.keys ? 'להשהיה לוחצים Esc או P · להשתקה לוחצים M' : '';
      this.bubbleEl?.remove();
      // הבועה נשארת עד הסוף, והספירה לאחור עומדת בזמן השהיה (update לא נקרא כשהמשחק מושהה)
      this.bubbleEl = Screens.showBubble(g.ui, this.practice ? 'סוף האימון! חוזרים למפה' : 'מוכנים? יוצאים לדרך!',
        { seconds: 0, tone: 'praise', sub });
      this.endLeft = T.endSeconds + (this.keys ? 0.8 : 0);
    }
    return this.endTick(dt);
  }

  endTick(dt) {
    if (this.endLeft != null) {
      this.endLeft -= dt;
      if (this.endLeft <= 0) { this.endLeft = null; this.finish(false); }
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
