// הדמות מבחינת המשחק: נתיב, קפיצה, גלישה, נחיתה מהירה, מעידה ולבבות.
// היתרונות של דמויות (שלב בנייה 11) יגיעו כשינויי פרמטרים ב-stats, בלי קוד מיוחד כאן.
import { CONFIG } from '../config.js';

const easeOut = (t) => 1 - (1 - t) * (1 - t);

export class Runner {
  constructor(track, stats = {}) {
    this.track = track;
    this.stats = {
      laneChangeDuration: CONFIG.laneChange.duration,
      slideDuration: CONFIG.slide.duration,
      slideHeight: CONFIG.runner.slideHeight,
      ...stats,
    };
    const H = CONFIG.jump.height;
    const T = CONFIG.jump.duration;
    this.gravity = (8 * H) / (T * T);
    this.jumpVelocity = (4 * H) / T;
    this.reset(0);
  }

  reset(distance) {
    this.d = distance;
    this.prevD = distance;
    this.lane = 1;
    this.fromLane = 1;
    this.fromX = this.track.laneX(1);
    this.x = this.fromX;
    this.laneT = 1;
    this.laneDuration = this.stats.laneChangeDuration;
    this.y = 0;
    this.vy = 0;
    this.airborne = false;
    this.slideTimer = 0;
    this.slideOnLand = false;
    this.tripTimer = 0;
    this.tripDuration = 1;
    this.graceTimer = 0;
    this.lean = 0;
  }

  get sliding() { return this.slideTimer > 0; }
  get tripping() { return this.tripTimer > 0; }
  get invulnerable() { return this.tripTimer > 0 || this.graceTimer > 0; }
  get height() { return this.sliding ? this.stats.slideHeight : CONFIG.runner.standHeight; }
  get changingLane() { return this.laneT < 1; }

  // מבצע פקודות מהתור. פקודה שאי אפשר לבצע עכשיו (קפיצה באוויר) נשארת בתור עד שתפוג
  handleInput(input, events) {
    for (const q of [...input.pending()]) {
      if (this.tryCommand(q.cmd, events)) input.consume(q);
    }
  }

  tryCommand(cmd, events) {
    switch (cmd) {
      case 'left':
      case 'right': {
        const dir = cmd === 'right' ? 1 : -1;
        const target = this.lane + dir;
        if (target < 0 || target >= this.track.laneCount) {
          events?.emit('edge', { dir });
          return true; // בקצה: אין לאן, הפקודה "נבלעת"
        }
        this.startLaneChange(target, this.stats.laneChangeDuration);
        events?.emit('lane', { dir });
        return true;
      }
      case 'jump':
        if (this.airborne) return false; // יתבצע מיד בנחיתה, אם עוד בתוך חלון ה-buffer
        this.slideTimer = 0;
        this.slideOnLand = false;
        this.airborne = true;
        this.vy = this.jumpVelocity;
        events?.emit('jump');
        return true;
      case 'slide':
        if (this.airborne) {
          // החלקה למטה באוויר: נוחתים מיד ועוברים לגלישה
          this.vy = -CONFIG.fastDrop.speed;
          this.slideOnLand = true;
          events?.emit('drop');
          return true;
        }
        this.slideTimer = this.stats.slideDuration;
        events?.emit('slide');
        return true;
      default:
        return true;
    }
  }

  startLaneChange(target, duration) {
    this.fromLane = this.lane;
    this.fromX = this.x;
    this.lane = target;
    this.laneT = 0;
    this.laneDuration = duration;
  }

  // הדיפה חזרה לנתיב הקודם אחרי מכה מהצד
  bumpBack(fromLane) {
    this.startLaneChange(fromLane, CONFIG.hit.sideBumpSeconds);
  }

  trip(duration) {
    this.tripDuration = duration;
    this.tripTimer = duration;
  }

  // מכפיל מהירות בגלל מעידה: מאט, ובסוף חוזר בהדרגה
  speedFactor() {
    if (this.tripTimer <= 0) return 1;
    const f = CONFIG.hit.tripSpeedFactor;
    const rec = Math.min(CONFIG.hit.tripRecoverSeconds, this.tripDuration);
    if (this.tripTimer > rec) return f;
    return f + (1 - f) * (1 - this.tripTimer / rec);
  }

  step(dt, speed, events) {
    this.prevD = this.d;
    this.d += speed * dt;

    // מעבר נתיב חלק
    if (this.laneT < 1) {
      this.laneT = Math.min(1, this.laneT + dt / this.laneDuration);
      const tx = this.track.laneX(this.lane);
      this.x = this.fromX + (tx - this.fromX) * easeOut(this.laneT);
      this.lean = (tx - this.fromX) > 0 ? -0.18 : 0.18;
      if (this.laneT >= 1) this.lean = 0;
    } else {
      this.lean = 0;
    }

    // קפיצה ונפילה
    if (this.airborne) {
      this.vy -= this.gravity * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.airborne = false;
        events?.emit('land');
        if (this.slideOnLand) {
          this.slideOnLand = false;
          this.slideTimer = this.stats.slideDuration;
          events?.emit('slide');
        }
      }
    }

    if (this.slideTimer > 0) this.slideTimer = Math.max(0, this.slideTimer - dt);
    if (this.tripTimer > 0) this.tripTimer = Math.max(0, this.tripTimer - dt);
    if (this.graceTimer > 0) this.graceTimer = Math.max(0, this.graceTimer - dt);
  }
}
