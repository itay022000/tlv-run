// אודיו: כל הצלילים נוצרים בקוד (Web Audio), בלי שום קובץ חיצוני. עבודה מקורית של הפרויקט.
// חוקים מהאפיון: לא יותר מ-3 צלילים בבת אחת, לכל צליל 3 וריאציות בלי חזרה ברצף,
// צלילים רכים ושקטים, בלי קפיצות עוצמה. סדר עוצמות: אזהרות, אפקטים, ואז המוזיקה ברקע.
// המוזיקה: src/audio/Music.js. המשפטים מוצגים בבועות (src/content/voices.js), בלי קול:
// לאזהרות יש צליל קצר בלי מילים (cue), ושאר המשפטים הם בועה בלבד (החלטה 70).
import { CONFIG } from '../config.js';
import { Music } from './Music.js';
import { SPEAKERS } from '../content/voices.js';

const VARY = [1, 1.045, 0.96];

// צעדים לפי קרקע: f תדר הרחש, dur אורך, q חדות, thump "בום" נמוך של עץ / אבן, vol עוצמה יחסית
const STEPS = {
  wood: { f: 700, dur: 0.07, q: 1.8, thump: 140, vol: 1.1 }, // דק עץ בנמל
  sand: { f: 2600, dur: 0.11, q: 0.5, type: 'highpass', vol: 0.8 }, // הטיילת: מדרכה עם חול
  gravel: { f: 3200, dur: 0.09, q: 0.6, vol: 1 }, // שביל השדרה ברוטשילד
  stone: { f: 1500, dur: 0.05, q: 2.5, thump: 200, vol: 1 }, // אבן ביפו
  asphalt: { f: 1100, dur: 0.06, q: 1.2, vol: 0.9 },
  tile: { f: 2200, dur: 0.04, q: 3, thump: 260, vol: 0.9 }, // הקניון
  wet: { f: 1800, dur: 0.1, q: 0.8, vol: 1 }, // שוק רטוב
};

export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.voices = 0;
    this.lastVariant = {};
    this.streak = 0;
    this.lastCollect = 0;
    this.noiseBuf = null;
    this.sfxVolume = CONFIG.settings.sfxVolume;
    this.musicVolume = CONFIG.settings.musicVolume;
    this.muted = false;
    this.music = null; // נוצר בלחיצה הראשונה (unlock)
    this.musicBus = null;
    this.onSpeak = null; // המשחק מציג את המשפט בבועה
    this.lastLine = {};
    this.vf = 1; // וריאציית הטון של הצליל הנוכחי
    this.stepT = 0;
    // בטלפון הצליל "נרדם" כשעוברים לאפליקציה אחרת, נועלים את המסך או מקבלים שיחה.
    // לכן מעירים אותו בכל נגיעה או מקש, ולא רק בלחיצה על "שחק"
    const wake = () => {
      if (!this.ctx || this.ctx.state !== 'running' || (this.silentEl && this.silentEl.paused)) { this.unlock(); this.checkStuck(true); }
    };
    // כשיוצאים מהמשחק הסאונד נעצר לגמרי (אחרת באייפון הוא ממשיך ברקע, מקוטע). כשחוזרים, בודקים שהוא באמת מתקדם
    const sleep = () => { if (this.ctx?.state === 'running') this.ctx.suspend().catch(() => {}); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else this.checkStuck(false); });
    window.addEventListener('pagehide', sleep);
    window.addEventListener('pageshow', () => this.checkStuck(false));
    for (const ev of ['pointerdown', 'touchend', 'keydown']) {
      window.addEventListener(ev, wake, { capture: true, passive: true });
    }
  }

  // באייפון, אחרי יציאה וחזרה, הסאונד לפעמים "נתקע": מדווח שהוא פועל אבל הזמן שלו לא מתקדם ולא נשמע כלום.
  // אם זה קורה, בונים אותו מחדש (המוזיקה של השלב מתחילה מחדש, דרך syncMusic במשחק)
  // fromGesture: נקרא מתוך נגיעה. רק אז בונים מחדש גם סאונד שלא הצליח לחזור לפעולה (בלי נגיעה האייפון לא מרשה)
  checkStuck(fromGesture) {
    const c = this.ctx;
    if (!c || !this.everRan || document.hidden) return;
    if (c.state !== 'running') c.resume().catch(() => {});
    const t0 = c.currentTime;
    clearTimeout(this.stuckTimer);
    this.stuckTimer = setTimeout(() => {
      if (this.ctx !== c || document.hidden) return;
      if (c.state === 'running' && c.currentTime - t0 > 0.15) return; // תקין
      if (c.state === 'running' || fromGesture) this.rebuild();
    }, CONFIG.audio.stuckCheckSeconds * 1000);
  }

  rebuild() {
    const old = this.ctx;
    try { this.music?.stop(true); } catch (e) { /* כבר לא פועל */ }
    this.ctx = null;
    this.music = null;
    try { old?.close(); } catch (e) { /* כבר סגור */ }
    this.unlock(); // הקשר חדש. אם עוד אין לחיצה, הנגיעה הבאה מעירה אותו (wake)
  }

  // עוצמת האפקטים והשתקה, מתוך מסך ההגדרות
  setVolume(sfxVolume, muted, musicVolume = this.musicVolume) {
    this.sfxVolume = sfxVolume;
    this.musicVolume = musicVolume;
    this.muted = muted;
    if (this.master) this.master.gain.setTargetAtTime(this.gainValue(), this.ctx.currentTime, 0.03);
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(muted ? 0 : CONFIG.audio.masterVolume, this.ctx.currentTime, 0.03);
    this.music?.setVolume(musicVolume);
  }

  // הנמכה של המוזיקה לרגע, כדי שאזהרה או משפט יבלטו
  duckMusic(seconds = CONFIG.audio.duckSeconds) {
    if (this.music?.song) this.music.duck(seconds);
  }

  gainValue() {
    return this.muted ? 0 : CONFIG.audio.masterVolume * this.sfxVolume;
  }

  // חייב להיקרא מתוך לחיצה של המשתמש (דרישה של הדפדפנים)
  unlock() {
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.gainValue();
        const comp = this.ctx.createDynamicsCompressor();
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 0.5;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        // המוזיקה: ערוץ נפרד (עוצמה משלה בהגדרות), אל אותו מדחס
        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = this.muted ? 0 : CONFIG.audio.masterVolume;
        this.musicBus.connect(comp);
        this.music = new Music(this.ctx, this.musicBus);
        const c = this.ctx;
        c.addEventListener?.('statechange', () => { if (c.state === 'running') this.everRan = true; });
        if (c.state === 'running') this.everRan = true;
        this.music.setVolume(this.musicVolume);
      }
      this.playInSilentMode();
      if (this.ctx.state !== 'running') this.ctx.resume();
      // באייפונים ישנים resume לבד לא מספיק: צריך לנגן משהו מתוך הלחיצה עצמה
      const src = this.ctx.createBufferSource();
      src.buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      src.connect(this.ctx.destination);
      src.start(0);
    } catch (e) {
      this.ctx = null;
    }
  }

  // באייפון, כשהמתג בצד על "שקט", הוא משתיק צלילים של אתרים. החלטנו לנגן גם אז.
  // בגרסאות חדשות יש לזה הגדרה ישירה. בישנות, קובץ שקט שמתנגן בלולאה (נוצר כאן בקוד)
  // גורם לאייפון להתייחס לדף כמו לנגן מדיה, ואז הצלילים לא מושתקים.
  playInSilentMode() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch (e) { /* לא נתמך */ }
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent))) return;
    try {
      if (!this.silentEl) {
        const rate = 8000, n = rate / 2; // חצי שנייה של שקט
        const buf = new ArrayBuffer(44 + n * 2);
        const v = new DataView(buf);
        const str = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
        str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt ');
        v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true);
        v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
        const el = document.createElement('audio');
        el.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
        el.loop = true;
        el.setAttribute('playsinline', '');
        el.setAttribute('x-webkit-airplay', 'deny');
        this.silentEl = el;
        // כשהדף מוסתר עוצרים את הקובץ השקט, כדי שלא יופיע נגן במסך הנעילה
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) el.pause();
        });
      }
      if (this.silentEl.paused && !document.hidden) this.silentEl.play().catch(() => {});
    } catch (e) { /* לא נתמך */ }
  }

  // בוחר וריאציה (0..2) שונה מהקודמת של אותו צליל
  variant(name) {
    let v = Math.floor(Math.random() * 3);
    if (v === this.lastVariant[name]) v = (v + 1 + Math.floor(Math.random() * 2)) % 3;
    this.lastVariant[name] = v;
    return v;
  }

  // מגביל ל-3 צלילים בבת אחת. צלילים פחות חשובים (priority נמוך) לא מתנגנים כשמלא
  begin(duration, priority = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return false;
    if (this.voices >= CONFIG.audio.maxVoices && priority < 2) return false;
    this.voices++;
    setTimeout(() => { this.voices = Math.max(0, this.voices - 1); }, duration * 1000 + 30);
    return true;
  }

  env(gainNode, t, attack, peak, release) {
    const g = gainNode.gain;
    g.setValueAtTime(0.0001, t);
    g.exponentialRampToValueAtTime(peak, t + attack);
    g.exponentialRampToValueAtTime(0.0001, t + attack + release);
  }

  tone({ type = 'sine', f0, f1 = f0, dur, peak = 0.2, attack = 0.01, delay = 0, pan = 0 }) {
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0 * this.vf, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * this.vf), t + dur);
    this.env(g, t, attack, peak, dur);
    let out = g;
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      out = p;
    }
    o.connect(g);
    out.connect(this.master);
    o.start(t);
    o.stop(t + attack + dur + 0.05);
  }

  noise({ dur, peak = 0.15, f = 1200, q = 0.8, type = 'bandpass', delay = 0, f1 }) {
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(f * this.vf, t);
    if (f1) filt.frequency.exponentialRampToValueAtTime(f1 * this.vf, t + dur);
    filt.Q.value = q;
    const g = this.ctx.createGain();
    this.env(g, t, 0.01, peak, dur);
    s.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    s.start(t);
    s.stop(t + dur + 0.05);
  }

  // ----- משפטים: בועה, ולאזהרות צליל קצר בלי מילים -----
  // בוחר משפט (בלי חזרה ברצף), מנגן את הצליל של הדובר (אם יש), ומבקש מהמשחק להציג בועה
  pickLine(key, lines) {
    if (lines.length === 1) return lines[0];
    let i = Math.floor(Math.random() * lines.length);
    if (i === this.lastLine[key]) i = (i + 1 + Math.floor(Math.random() * (lines.length - 1))) % lines.length;
    this.lastLine[key] = i;
    return lines[i];
  }

  say(speaker, { set = 'lines', text, pan = 0, delay = 0, priority = 2, cue } = {}) {
    const S = SPEAKERS[speaker];
    if (!S) return 0;
    const line = text || this.pickLine(`${speaker}.${set}`, S[set]);
    const dur = 0.4 + line.length * 0.05;
    // הצליל רק למשפטים שהם אזהרה (lines / point)
    const c = cue !== undefined ? cue : (set === 'lines' || set === 'point') ? S.cue : null;
    if (c && this.begin(0.7 + delay, priority)) {
      this[`cue_${c}`](pan, delay);
      this.duckMusic(delay + 0.7);
    }
    return dur;
  }

  // ----- הצלילים של האזהרות (בלי מילים) -----
  cue_crowd(pan, delay) { // רחש של קהל וצחקוק
    this.noise({ dur: 0.5, peak: 0.07, f: 650, f1: 900, q: 0.9, delay, pan });
    [0.12, 0.24, 0.36].forEach((d, k) => this.tone({ type: 'triangle', f0: 420 - k * 25, f1: 380 - k * 25, dur: 0.07, peak: 0.04, delay: delay + d, pan }));
  }
  cue_whistle(pan, delay) { // שריקה של "בוא הנה!": שני צלילים עולים
    this.tone({ type: 'sine', f0: 1500, f1: 2100, dur: 0.16, peak: 0.07, attack: 0.02, delay, pan });
    this.tone({ type: 'sine', f0: 1700, f1: 2500, dur: 0.24, peak: 0.07, attack: 0.02, delay: delay + 0.22, pan });
  }
  cue_smash(pan, delay) { // האלוף: "טק" חזק של מכת מטקות (ה"בום" מגיע אחריו, ב-sfx_champion)
    this.tak(delay, pan, 0.16, 1150);
  }
  cue_clap(pan, delay) { // מחיאת כפיים כפולה של רוכל
    [0, 0.13].forEach((d) => {
      this.noise({ dur: 0.06, peak: 0.16, f: 1300, q: 1, delay: delay + d, pan });
      this.noise({ dur: 0.03, peak: 0.08, f: 3000, q: 1.5, delay: delay + d + 0.008, pan });
    });
  }
  cue_phone(pan, delay) { // צליל התראה רך של טלפון (ילדי הסנטר)
    this.tone({ type: 'sine', f0: 988, dur: 0.12, peak: 0.06, attack: 0.008, delay, pan });
    this.tone({ type: 'sine', f0: 784, dur: 0.2, peak: 0.05, attack: 0.008, delay: delay + 0.12, pan });
  }
  cue_phoneHappy(pan, delay) { // הילד המטעה: אותה התראה, גבוהה ועליזה
    [1175, 1480, 1760].forEach((f, k) => this.tone({ type: 'sine', f0: f, dur: 0.1, peak: 0.05, attack: 0.006, delay: delay + k * 0.08, pan }));
  }

  // ----- האפקטים -----
  play(name, opts = {}) {
    if (!this.ctx) return;
    try {
      // לכל צליל 3 וריאציות: הטון זז מעט בכל פעם (בלי אותה וריאציה פעמיים ברצף).
      // צלילים שיש להם וריאציות משלהם מקבלים את זה בנוסף
      // צליל האיסוף נשאר בדיוק כמו שהוא: הטון שלו עולה ברצף, והזזה אקראית הייתה מבלבלת אותו
      this.vf = name === 'collect' ? 1 : VARY[this.variant(`~${name}`)];
      this[`sfx_${name}`]?.(opts);
    } catch (e) { /* אודיו לא קריטי */ }
    this.vf = 1;
  }

  sfx_jump() { // "וופ" קליל
    if (!this.begin(0.25)) return;
    const v = this.variant('jump');
    this.tone({ type: 'sine', f0: 300 + v * 30, f1: 620 + v * 50, dur: 0.18, peak: 0.12 });
  }

  sfx_slide() { // רחש החלקה
    if (!this.begin(0.3)) return;
    const v = this.variant('slide');
    this.noise({ dur: 0.28, peak: 0.07, f: 900 + v * 200, f1: 400, q: 0.6 });
  }

  sfx_drop() {
    if (!this.begin(0.15)) return;
    this.tone({ type: 'sine', f0: 500, f1: 180, dur: 0.12, peak: 0.08 });
  }

  sfx_lane() { // "סוויש" קצר
    if (!this.begin(0.15)) return;
    const v = this.variant('lane');
    this.noise({ dur: 0.12, peak: 0.05, f: 1800 + v * 300, f1: 900, q: 1.2 });
  }

  sfx_edge() {
    if (!this.begin(0.1)) return;
    this.tone({ type: 'triangle', f0: 160, f1: 140, dur: 0.06, peak: 0.06 });
  }

  sfx_collect() { // "דינג" שעולה בטון באיסוף ברצף
    const now = performance.now() / 1000;
    if (now - this.lastCollect > CONFIG.audio.collectStreakResetSeconds) this.streak = 0;
    this.lastCollect = now;
    const step = Math.min(this.streak++, 10);
    if (!this.begin(0.2, 1)) return;
    const v = this.variant('collect');
    const base = 880 * Math.pow(2, (step * CONFIG.audio.collectPitchStep * 12) / 12) * (1 + v * 0.01);
    this.tone({ type: 'triangle', f0: base, f1: base, dur: 0.14, peak: 0.07 });
    this.tone({ type: 'sine', f0: base * 2, f1: base * 2, dur: 0.08, peak: 0.025, delay: 0.01 });
  }

  sfx_hit({ last } = {}) { // "בום" רך ומצחיק + צליל יורד
    if (!this.begin(0.6, 2)) return;
    const v = this.variant('hit');
    this.tone({ type: 'sine', f0: 160 - v * 15, f1: 55, dur: 0.3, peak: 0.3 });
    this.noise({ dur: 0.18, peak: 0.12, f: 400, type: 'lowpass', q: 0.5 });
    const len = last ? 0.55 : 0.25;
    this.tone({ type: 'triangle', f0: 520, f1: last ? 160 : 300, dur: len, peak: 0.07, delay: 0.08 });
  }

  sfx_checkpoint() { // צליל מעודד
    if (!this.begin(0.6, 2)) return;
    [523, 659, 784].forEach((f, i) => this.tone({ type: 'triangle', f0: f, dur: 0.18, peak: 0.08, delay: i * 0.09 }));
  }

  sfx_heart() { // בונוס "לב": שני צלילים חמים שעולים, כמו פעימה שחוזרת
    if (!this.begin(0.6, 2)) return;
    this.tone({ type: 'sine', f0: 392, f1: 523, dur: 0.16, peak: 0.1 });
    this.tone({ type: 'triangle', f0: 659, dur: 0.3, peak: 0.08, delay: 0.14 });
    this.tone({ type: 'sine', f0: 1318, dur: 0.25, peak: 0.025, delay: 0.14 });
  }

  sfx_finish() { // מנגינת ניצחון קצרה (מקורית)
    if (!this.begin(1.2, 2)) return;
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      this.tone({ type: 'triangle', f0: f, dur: i === 5 ? 0.5 : 0.14, peak: 0.08, delay: i * 0.11 }));
  }

  sfx_oops() {
    if (!this.begin(0.8, 2)) return;
    this.tone({ type: 'triangle', f0: 440, f1: 220, dur: 0.6, peak: 0.08 });
  }

  // ----- בונוסים -----
  sfx_bonus({ type } = {}) {
    if (!this.begin(0.6, 2)) return;
    if (type === 'shield') { // "ווש" מתכתי
      this.noise({ dur: 0.35, peak: 0.08, f: 3000, f1: 1200, q: 3 });
      this.tone({ type: 'triangle', f0: 660, f1: 1320, dur: 0.3, peak: 0.06 });
    } else if (type === 'skate') { // רעש גלגלים
      for (let i = 0; i < 5; i++) this.noise({ dur: 0.07, peak: 0.07, f: 500 + i * 60, q: 2, delay: i * 0.07 });
      this.tone({ type: 'triangle', f0: 400, f1: 800, dur: 0.35, peak: 0.05 });
    } else { // זמזום
      this.tone({ type: 'sawtooth', f0: 140, f1: 150, dur: 0.45, peak: 0.035 });
      this.tone({ type: 'sine', f0: 560, f1: 1120, dur: 0.3, peak: 0.05 });
    }
  }

  sfx_bonusEnd() {
    if (!this.begin(0.3, 1)) return;
    this.tone({ type: 'triangle', f0: 700, f1: 350, dur: 0.22, peak: 0.05 });
  }

  sfx_shieldBump() { // "בוינג" כשהמגן / הסקייטבורד הודפים מכשול
    if (!this.begin(0.4, 2)) return;
    const v = this.variant('shieldBump');
    this.tone({ type: 'sine', f0: 220 + v * 20, f1: 520, dur: 0.25, peak: 0.12 });
    this.noise({ dur: 0.1, peak: 0.06, f: 900, q: 0.8 });
  }

  // ----- שחפים: צווחות מצחיקות, חלשות משאר הצלילים -----
  squawk(f0, f1, dur, delay, pan, peak = 0.035) {
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const g = this.ctx.createGain();
    const filt = this.ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    lfo.frequency.value = 28; // "רעד" בקול
    lfoGain.gain.value = f0 * 0.06;
    lfo.connect(lfoGain);
    lfoGain.connect(o.frequency);
    filt.type = 'bandpass';
    filt.frequency.value = 1800;
    filt.Q.value = 1.2;
    this.env(g, t, 0.015, peak, dur);
    o.connect(filt);
    filt.connect(g);
    let out = g;
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      out = p;
    }
    out.connect(this.master);
    o.start(t); lfo.start(t);
    o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }

  sfx_gullShort({ pan = 0 } = {}) { // צווחה קצרה: שחף שנוחת
    if (!this.begin(0.4, 2)) return;
    const v = this.variant('gullShort');
    const b = 900 + v * 90;
    this.squawk(b, b * 0.7, 0.13, 0, pan);
    if (v !== 1) this.squawk(b * 1.05, b * 0.75, 0.1, 0.16, pan);
  }

  sfx_gullLong({ pan = 0 } = {}) { // צווחה ארוכה שעולה בטון: שחפים צוללים
    if (!this.begin(0.7, 2)) return;
    const v = this.variant('gullLong');
    this.squawk(600 + v * 50, 1500 + v * 80, 0.5, 0, pan, 0.04);
    this.noise({ dur: 0.3, peak: 0.03, f: 700, q: 0.7, delay: 0.1 }); // משק כנפיים
  }

  sfx_flock() { // מקהלת שחפים שמגיעים לעגלה
    if (!this.begin(1.4, 2)) return;
    [[0.35, 950, -0.6], [0.55, 820, 0.2], [0.8, 1050, -0.3], [1.05, 900, 0.5]].forEach(([dl, f, pan]) =>
      this.squawk(f, f * 0.7, 0.14, dl, pan, 0.03));
  }

  sfx_cart() { // רעש עגלה מתהפכת
    if (!this.begin(0.9, 2)) return;
    this.noise({ dur: 0.35, peak: 0.14, f: 300, type: 'lowpass', q: 0.6 });
    this.tone({ type: 'square', f0: 180, f1: 90, dur: 0.25, peak: 0.04, delay: 0.05 });
    [1200, 1500, 1050].forEach((f, i) => this.tone({ type: 'triangle', f0: f, f1: f * 0.9, dur: 0.12, peak: 0.03, delay: 0.25 + i * 0.09 }));
  }

  // ----- הטיילת -----
  sfx_crowd({ pan = 0 } = {}) { // אנשים ממול: "יאללה, תתקדמו!", "סליחה, סליחה...", או צחוק קצר
    const v = this.variant('crowd');
    if (v === 2) { // צחוק קצר: רק הצליל, בלי בועה
      if (!this.begin(0.6, 2)) return;
      this.cue_crowd(pan, 0);
      this.duckMusic(0.6);
    } else this.say('crowd', { text: SPEAKERS.crowd.lines[v], pan });
  }

  // "טק-טק" של מטקות: רגוע בהתחלה, מהיר בסוף המסדרון
  tak(delay, pan, peak = 0.09, f = 1400) {
    this.noise({ dur: 0.035, peak, f, q: 4, delay });
    this.tone({ type: 'triangle', f0: f * 0.55, f1: f * 0.4, dur: 0.04, peak: peak * 0.6, delay, pan });
  }
  sfx_takSlow({ pan = 0 } = {}) {
    if (!this.begin(0.5, 2)) return;
    const v = this.variant('takSlow');
    this.tak(0, pan, 0.08, 1300 + v * 80);
    this.tak(0.3, -pan, 0.08, 1250 + v * 80);
  }
  sfx_takFast({ pan = 0 } = {}) {
    if (!this.begin(0.5, 2)) return;
    const v = this.variant('takFast');
    [0, 0.15, 0.3].forEach((dl, i) => this.tak(dl, i % 2 ? -pan : pan, 0.09, 1350 + v * 80));
  }
  sfx_champion() { // האלוף בספידו: "הופ!" ואז "בום" עמוק של מכה חזקה
    this.say('champion', { pan: 0.4 });
    if (!this.begin(1.0, 2)) return;
    this.tone({ type: 'sine', f0: 120, f1: 45, dur: 0.45, peak: 0.22, delay: 0.03 });
  }

  // ----- רוטשילד -----
  bell(delay, pan, f = 2400, dur = 0.35, peak = 0.06) {
    this.tone({ type: 'sine', f0: f, dur, peak, delay, pan });
    this.tone({ type: 'sine', f0: f * 2.76, dur: dur * 0.5, peak: peak * 0.35, delay, pan });
  }
  sfx_bellDouble({ pan = 0 } = {}) { // צלצול כפול של אופניים
    if (!this.begin(0.6, 2)) return;
    const f = 2300 + this.variant('bellDouble') * 120;
    this.bell(0, pan, f);
    this.bell(0.16, pan, f);
  }
  sfx_bellLong({ pan = 0 } = {}) { // צלצול ארוך ועצבני: הרבה צלצולים מהירים
    if (!this.begin(0.8, 2)) return;
    const f = 2500 + this.variant('bellLong') * 100;
    for (let i = 0; i < 7; i++) this.bell(i * 0.075, pan, f, 0.12, 0.05);
  }
  sfx_eBeep({ pan = 0 } = {}) { // צפצוף חשמלי של קורקינט
    if (!this.begin(0.5, 2)) return;
    const f = 1500 + this.variant('eBeep') * 150;
    this.tone({ type: 'square', f0: f, dur: 0.09, peak: 0.035, pan });
    this.tone({ type: 'square', f0: f * 1.25, dur: 0.12, peak: 0.035, delay: 0.12, pan });
  }
  woof(delay, pan, f = 220, peak = 0.07) {
    this.noise({ dur: 0.1, peak: peak * 0.7, f: f * 2.2, q: 1.2, delay });
    this.tone({ type: 'sawtooth', f0: f * 1.3, f1: f * 0.8, dur: 0.11, peak: peak * 0.5, delay, pan });
  }
  sfx_bark({ pan = 0 } = {}) { // נביחה של כלב לפני שהוא חוצה
    if (!this.begin(0.5, 2)) return;
    const v = this.variant('bark');
    const f = [200, 260, 170][v];
    this.woof(0, pan, f);
    if (v !== 1) this.woof(0.17, pan, f * 1.05);
  }
  sfx_bono({ pan = 0 } = {}) { // הבעלים רצים אחרי הכלבים: "בונו! בונו, תחזור!", "לולה, בואי!", "צ'ומפי, די!"
    this.say('owner', { pan });
  }
  sfx_yip() { // הצ'יוואווה: נביחות קטנות וגבוהות
    if (!this.begin(0.8, 2)) return;
    [0, 0.14, 0.4].forEach((dl) => this.woof(dl, 0, 620, 0.06));
  }

  // ----- יפו -----
  sfx_collapse() { // דוכן העתיקות קורס מאחור: רעש נפילה, ואז "הסחורה שלי!"
    if (!this.begin(0.8, 3)) return;
    const v = this.variant('collapse');
    this.noise({ dur: 0.7, peak: 0.28, f: 500 + v * 60, f1: 120, q: 0.6, type: 'lowpass' });
    [0.05, 0.18, 0.3, 0.46].forEach((dl, i) => this.noise({ dur: 0.12, peak: 0.12, f: 1600 + i * 500 + v * 150, q: 3, delay: dl }));
    this.tone({ type: 'triangle', f0: 140, f1: 55, dur: 0.5, peak: 0.18, delay: 0.02 });
    this.say('seller', { text: SPEAKERS.seller.lines[0], delay: 0.75, priority: 3 });
  }
  sfx_creak({ pan = 0 } = {}) { // כורסה: חריקת עץ
    if (!this.begin(0.5, 2)) return;
    this.tone({ type: 'sawtooth', f0: 180, f1: 260, dur: 0.35, peak: 0.05, pan });
  }
  sfx_rustle({ pan = 0 } = {}) { // שטיח מעופף: רשרוש בד
    if (!this.begin(0.5, 2)) return;
    this.noise({ dur: 0.45, peak: 0.12, f: 3000, f1: 1500, q: 0.7 });
  }
  sfx_dingdong({ pan = 0 } = {}) { // שעון סבא: "דינג-דונג"
    if (!this.begin(0.7, 2)) return;
    this.tone({ type: 'sine', f0: 880, dur: 0.4, peak: 0.09, pan });
    this.tone({ type: 'sine', f0: 698, dur: 0.5, peak: 0.09, delay: 0.25, pan });
  }
  sfx_scratch({ pan = 0 } = {}) { // פטיפון: שריטת תקליט
    if (!this.begin(0.4, 2)) return;
    this.noise({ dur: 0.25, peak: 0.13, f: 800, f1: 3500, q: 4 });
  }
  sfx_clang({ pan = 0 } = {}) { // קומקום נחושת: "קלאנג"
    if (!this.begin(0.4, 2)) return;
    this.tone({ type: 'square', f0: 1250, f1: 1180, dur: 0.25, peak: 0.04, pan });
    this.tone({ type: 'sine', f0: 1870, dur: 0.3, peak: 0.05, pan });
  }
  sfx_seller() { // המוכר רץ אחרי הסחורה וצועק: "זה יישבר!", "הכל נופל!", "הסחורה שלי!"
    this.say('seller', { pan: -0.3 });
  }

  // ----- שוק הכרמל -----
  sfx_vendor({ pan = 0 } = {}) { // הרוכל קורא לפני שהוא יוצא לנתיב: "רק היום!", "הכל בעשר!", "מה בשבילך אחי?"
    this.say('vendor', { pan });
  }
  sfx_bubble({ pan = 0 } = {}) { // בעבוע של מים שמצטברים על היריעה, ואז "פלופ" כבד
    if (!this.begin(0.9, 2)) return;
    [0, 0.12, 0.22, 0.34, 0.42].forEach((dl, i) => this.tone({ type: 'sine', f0: 380 + i * 60, f1: 620 + i * 80, dur: 0.07, peak: 0.07, delay: dl, pan }));
    this.tone({ type: 'sine', f0: 160, f1: 60, dur: 0.3, peak: 0.16, delay: 0.55, pan });
    this.noise({ dur: 0.3, peak: 0.08, f: 900, f1: 300, q: 0.8, delay: 0.55 });
  }
  sfx_rain({ strength = 0.5 } = {}) { // רחש גשם ברקע (שקט, לא חוסם אזהרות)
    if (!this.begin(1.4, 0)) return;
    this.noise({ dur: 1.3, peak: 0.02 + 0.04 * strength, f: 5200, f1: 4200, q: 0.4, type: 'highpass' });
  }
  sfx_broom() { // הרוכל עם המטאטא: "רגע, אני אסדר את זה!"
    this.say('broom', { pan: 0.4 });
  }
  sfx_splash() { // שפריץ: המים נשפכים על הרץ
    if (!this.begin(0.8, 3)) return;
    this.noise({ dur: 0.6, peak: 0.25, f: 2500, f1: 600, q: 0.6 });
    this.tone({ type: 'sine', f0: 200, f1: 70, dur: 0.35, peak: 0.12 });
  }

  // ----- הסנטר -----
  sfx_kidPoint({ pan = 0 } = {}) { // ילד הסנטר מצביע: "אוף... משם." ועוד. הקול מגיע מהצד שאליו הוא מצביע
    const v = this.variant('kidPoint');
    // וריאציה רביעית מהאפיון: אנחה ואז הכיוון במילים
    if (v === 2 && Math.random() < 0.5) this.say('kid', { text: SPEAKERS.kid.sigh[pan < 0 ? 'left' : 'right'], pan, cue: 'phone' });
    else this.say('kid', { text: SPEAKERS.kid.point[v], pan, cue: 'phone' });
  }
  sfx_liarPoint({ pan = 0 } = {}) { // הילד המטעה: "משם, בטח!" גבוה ונלהב
    this.say('liar', { set: 'point', pan });
  }
  sfx_kidPass() { // משפט מריר כשעוברים לידם
    this.say('kid', { set: 'pass', pan: -0.2, priority: 1 });
  }
  sfx_told() { // אחרי בחירה לא נכונה: "אמרתי לך."
    this.say('kid', { set: 'told' });
  }
  sfx_liarBack() { // אחרי שחוזרים: "סתם. משם." עם צחקוק
    this.say('liar', { set: 'back' });
  }
  sfx_shutter({ pan = 0 } = {}) { // תריס מתכת נסגר: "טררראח"
    if (!this.begin(0.8, 3)) return;
    this.noise({ dur: 0.35, peak: 0.16, f: 1500, f1: 500, q: 1.5, pan });
    this.tone({ type: 'square', f0: 120, f1: 70, dur: 0.25, peak: 0.07, delay: 0.3, pan });
  }
  sfx_dontComeBack() { // ביציאה מהסנטר: "אל תחזור." יבש ונמוך
    this.say('kid', { set: 'exit', pan: 0.3 });
  }

  // ----- פלורנטין -----
  sfx_barMusic({ pan = 0 } = {}) { // המוזיקה של הבר מתגברת מהצד שלו: קצב עמום (בס ותוף) שהולך ומתחזק
    if (!this.begin(1.3, 2)) return;
    for (let i = 0; i < 6; i++) {
      const dl = i * 0.2;
      const peak = 0.06 + i * 0.03;
      this.tone({ type: 'sine', f0: 95, f1: 45, dur: 0.16, peak, delay: dl, pan });
      if (i % 2) this.noise({ dur: 0.06, peak: peak * 0.5, f: 1800, q: 1.2, delay: dl + 0.1 });
      this.tone({ type: 'triangle', f0: [196, 233, 262, 233][i % 4], dur: 0.12, peak: peak * 0.35, delay: dl + 0.02, pan });
    }
  }
  sfx_cheers() { // החבורה בקו הסיום: תרועה, "צ'ינג" של כוסות, ושורה אחת מהאפיון
    if (this.begin(1.2, 3)) {
      const v = this.variant('cheers');
      this.noise({ dur: 0.9, peak: 0.1, f: 1300 + v * 150, q: 0.5 });
      this.tone({ type: 'sine', f0: 1800 + v * 60, f1: 1750, dur: 0.12, peak: 0.05, delay: 0.15 });
      this.tone({ type: 'sine', f0: 2400 + v * 60, dur: 0.15, peak: 0.04, delay: 0.2 });
    }
  }

  // ----- צעדים: שקטים מאוד, לפי סוג הקרקע בשלב. לא תופסים מקום של צליל אחר -----
  step(surface, level = 1) {
    if (!this.ctx || this.ctx.state !== 'running' || this.voices >= CONFIG.audio.maxVoices) return;
    const S = STEPS[surface] || STEPS.asphalt;
    const peak = Math.max(0.0002, CONFIG.audio.stepVolume * S.vol * level);
    const k = (this.stepT++ % 2) ? 1 : 0.9; // רגל ימין ושמאל נשמעות קצת אחרת
    const r = 0.92 + Math.random() * 0.16;
    this.noise({ dur: S.dur, peak, f: S.f * k * r, q: S.q, type: S.type || 'bandpass' });
    if (S.thump) this.tone({ type: 'sine', f0: S.thump * r, f1: S.thump * 0.6, dur: 0.06, peak: peak * 1.4 });
  }

  // ----- מסך הסיום: "טינג" לכל כוכב (השלישי גבוה יותר), ופתיחת דמות חדשה -----
  // "פלינג" של פעמון: עגול, קופץ קצת למעלה. שלושת הכוכבים עולים בסולם (דו, מי, סול), ובשלישי אקורד קטן ושמח
  sfx_star({ i = 0 } = {}) {
    if (!this.begin(0.9, 2)) return;
    const f = [523, 659, 784][i] || 523;
    this.tone({ type: 'sine', f0: f * 0.92, f1: f, dur: 0.05, peak: 0.05, attack: 0.004 });
    this.tone({ type: 'sine', f0: f, dur: 0.4, peak: 0.07, attack: 0.004, delay: 0.04 });
    this.tone({ type: 'sine', f0: f * 3, dur: 0.12, peak: 0.008, attack: 0.004, delay: 0.04 });
    if (i === 2) [1.25, 1.5, 2].forEach((m, k) => this.tone({ type: 'sine', f0: f * m, dur: 0.35, peak: 0.035, attack: 0.008, delay: 0.16 + k * 0.06 }));
  }

  sfx_unlock() { // דמות חדשה נפתחה: עלייה חגיגית ונצנוץ
    if (!this.begin(1.2, 3)) return;
    [523, 659, 784, 1047].forEach((f, i) => this.tone({ type: 'triangle', f0: f, dur: 0.16, peak: 0.07, delay: i * 0.08 }));
    this.tone({ type: 'triangle', f0: 1319, dur: 0.6, peak: 0.08, delay: 0.34 });
    [0.4, 0.5, 0.6, 0.7].forEach((dl, i) => this.tone({ type: 'sine', f0: 2637 + i * 220, dur: 0.1, peak: 0.025, delay: dl }));
  }

  sfx_ui() {
    if (!this.begin(0.1, 2)) return;
    this.tone({ type: 'sine', f0: 660, f1: 700, dur: 0.06, peak: 0.06 });
  }

  sfx_tick() {
    if (!this.begin(0.1, 2)) return;
    this.tone({ type: 'sine', f0: 990, f1: 990, dur: 0.05, peak: 0.05 });
  }
}
