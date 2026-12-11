// אודיו: ⚠️ כל הצלילים כאן זמניים! נוצרים בקוד (Web Audio), בלי שום קובץ חיצוני.
// יוחלפו בשלב בנייה 12 (סאונד), בכפוף לחוק זכויות היוצרים.
// חוקים מהאפיון שכבר מיושמים: לא יותר מ-3 צלילים בבת אחת, לכל צליל 3 וריאציות בלי חזרה ברצף,
// צלילים רכים ושקטים, בלי קפיצות עוצמה.
import { CONFIG } from '../config.js';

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
    this.muted = false;
    // בטלפון הצליל "נרדם" כשעוברים לאפליקציה אחרת, נועלים את המסך או מקבלים שיחה.
    // לכן מעירים אותו בכל נגיעה או מקש, ולא רק בלחיצה על "שחק"
    const wake = () => {
      if (!this.ctx || this.ctx.state !== 'running' || (this.silentEl && this.silentEl.paused)) this.unlock();
    };
    for (const ev of ['pointerdown', 'touchend', 'keydown']) {
      window.addEventListener(ev, wake, { capture: true, passive: true });
    }
  }

  // עוצמת האפקטים והשתקה, מתוך מסך ההגדרות
  setVolume(sfxVolume, muted) {
    this.sfxVolume = sfxVolume;
    this.muted = muted;
    if (this.master) this.master.gain.setTargetAtTime(this.gainValue(), this.ctx.currentTime, 0.03);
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
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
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
    filt.frequency.setValueAtTime(f, t);
    if (f1) filt.frequency.exponentialRampToValueAtTime(f1, t + dur);
    filt.Q.value = q;
    const g = this.ctx.createGain();
    this.env(g, t, 0.01, peak, dur);
    s.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    s.start(t);
    s.stop(t + dur + 0.05);
  }

  // ----- האפקטים (זמניים) -----
  play(name, opts = {}) {
    if (!this.ctx) return;
    try {
      this[`sfx_${name}`]?.(opts);
    } catch (e) { /* אודיו לא קריטי */ }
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

  sfx_finish() { // מנגינת ניצחון קצרה (מקורית, זמנית)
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

  // ----- הטיילת (זמני: במקום משפטים מדוברים כמו "יאללה, תתקדמו!" יגיעו קולות אמיתיים בשלב בנייה 12) -----
  // מלמול / צחוק קצר של אנשים שבאים ממול, מהצד שלהם
  voice(f, dur, delay, pan, peak = 0.03, vowel = 900) {
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const filt = this.ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t);
    o.frequency.linearRampToValueAtTime(f * (0.9 + Math.random() * 0.25), t + dur);
    filt.type = 'bandpass';
    filt.frequency.value = vowel;
    filt.Q.value = 2.5;
    this.env(g, t, 0.03, peak, dur);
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
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  sfx_crowd({ pan = 0 } = {}) {
    if (!this.begin(0.8, 1)) return;
    const v = this.variant('crowd');
    if (v === 2) {
      // צחוק קצר: "הה-הה-הה"
      for (let i = 0; i < 4; i++) this.voice(260 - i * 12, 0.09, i * 0.13, pan, 0.035, 1100);
    } else {
      // מלמול של משפט קצר, בשני קולות
      const base = v === 0 ? 180 : 230;
      const syl = [0, 0.14, 0.26, 0.42, 0.55];
      syl.forEach((dl, i) => this.voice(base * (1 + (i % 2) * 0.12), 0.11, dl, pan, 0.028, 700 + (i % 3) * 250));
    }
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
  // האלוף בספידו: "הופ!" ואז "בום" עמוק של מכה חזקה
  sfx_champion() {
    if (!this.begin(1.0, 2)) return;
    this.voice(210, 0.18, 0, 0.4, 0.05, 800);
    this.voice(260, 0.12, 0.05, 0.4, 0.04, 1200);
    this.tak(0.55, 0.3, 0.14, 1100);
    this.tone({ type: 'sine', f0: 120, f1: 45, dur: 0.45, peak: 0.22, delay: 0.56 });
  }

  // ----- רוטשילד (זמני: יוחלפו בצלילים אמיתיים בשלב בנייה 12) -----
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
  sfx_bono({ pan = 0 } = {}) { // "בו-נו!" (זמני: במקום הקריאה "בונו! בונו, תחזור!")
    if (!this.begin(0.8, 2)) return;
    this.voice(240, 0.16, 0, pan, 0.05, 700);
    this.voice(300, 0.24, 0.2, pan, 0.05, 1000);
  }
  sfx_yip() { // הצ'יוואווה: נביחות קטנות וגבוהות
    if (!this.begin(0.8, 2)) return;
    [0, 0.14, 0.4].forEach((dl) => this.woof(dl, 0, 620, 0.06));
  }

  // יפו (כל הצלילים זמניים עד שלב בנייה 12)
  sfx_collapse() { // דוכן העתיקות קורס מאחור: רעש נפילה, ואז "הסחורה שלי!"
    if (!this.begin(1.6, 3)) return;
    this.noise({ dur: 0.7, peak: 0.28, f: 500, f1: 120, q: 0.6, type: 'lowpass' });
    [0.05, 0.18, 0.3, 0.46].forEach((dl, i) => this.noise({ dur: 0.12, peak: 0.12, f: 1600 + i * 500, q: 3, delay: dl }));
    this.tone({ type: 'triangle', f0: 140, f1: 55, dur: 0.5, peak: 0.18, delay: 0.02 });
    [0, 0.13, 0.27, 0.45].forEach((dl, i) => this.voice(330 - i * 15, 0.12, 0.75 + dl, 0, 0.06, 1000 + (i % 2) * 300));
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
  sfx_seller() { // המוכר רץ אחרי הסחורה וצועק (זמני)
    if (!this.begin(1, 2)) return;
    [0, 0.15, 0.32, 0.6, 0.75].forEach((dl, i) => this.voice(250 + (i % 2) * 40, 0.13, dl, 0, 0.055, 900 + (i % 3) * 200));
  }

  // שוק הכרמל (כל הצלילים זמניים עד שלב בנייה 12)
  sfx_vendor({ pan = 0 } = {}) { // הרוכל קורא לפני שהוא יוצא לנתיב (זמני: במקום "רק היום!", "הכל בעשר!", "מה בשבילך אחי?")
    if (!this.begin(0.8, 2)) return;
    const v = this.variant('vendor');
    const syl = [[0, 0.16, 0.3], [0, 0.13, 0.26, 0.42], [0, 0.12, 0.24, 0.4, 0.52]][v];
    syl.forEach((dl, i) => this.voice(210 + (i === syl.length - 1 ? 60 : (i % 2) * 25), 0.12, dl, pan, 0.06, 800 + (i % 3) * 250));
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
  sfx_broom() { // הרוכל עם המטאטא (זמני: במקום "רגע, אני אסדר את זה!")
    if (!this.begin(1, 2)) return;
    [0, 0.14, 0.3, 0.44, 0.58, 0.72].forEach((dl, i) => this.voice(230 + (i % 2) * 35, 0.12, dl, 0.4, 0.055, 850 + (i % 3) * 220));
  }
  sfx_splash() { // שפריץ: המים נשפכים על הרץ
    if (!this.begin(0.8, 3)) return;
    this.noise({ dur: 0.6, peak: 0.25, f: 2500, f1: 600, q: 0.6 });
    this.tone({ type: 'sine', f0: 200, f1: 70, dur: 0.35, peak: 0.12 });
  }

  // דיזנגוף סנטר (כל הצלילים זמניים עד שלב בנייה 12)
  sfx_kidPoint({ pan = 0 } = {}) { // ילד הסנטר מצביע (זמני: במקום "אוף... משם.", "משם. די.", "ברור שמשם.")
    if (!this.begin(0.9, 2)) return;
    this.voice(190, 0.3, 0, pan, 0.06, 600); // "אוף..." נמוך ומשועמם
    [0.45, 0.6].forEach((dl, i) => this.voice(175 - i * 15, 0.13, dl, pan, 0.055, 650));
  }
  sfx_liarPoint({ pan = 0 } = {}) { // הילד המטעה (זמני: במקום "משם, בטח!") גבוה ונלהב
    if (!this.begin(0.8, 2)) return;
    [0, 0.12, 0.26, 0.4].forEach((dl, i) => this.voice(330 + (i % 2) * 60, 0.11, dl, pan, 0.06, 1300));
  }
  sfx_kidPass() { // משפט מריר כשעוברים לידם (זמני: "עוד אחד שהלך לאיבוד.", "כל יום אותו דבר.")
    if (!this.begin(1, 1)) return;
    const v = this.variant('kidPass');
    const n = [4, 5, 6][v];
    for (let i = 0; i < n; i++) this.voice(185 - i * 4, 0.11, i * 0.13, -0.2, 0.04, 600 + (i % 2) * 150);
  }
  sfx_told() { // "אמרתי לך" (זמני)
    if (!this.begin(0.8, 2)) return;
    [0, 0.14, 0.3].forEach((dl, i) => this.voice(180 - i * 10, 0.13, dl, 0, 0.06, 620));
  }
  sfx_liarBack() { // "סתם. משם." עם צחקוק (זמני)
    if (!this.begin(1.2, 2)) return;
    [0, 0.12, 0.24].forEach((dl, i) => this.voice(340 + i * 30, 0.08, dl, 0, 0.05, 1400));
    [0.55, 0.7].forEach((dl) => this.voice(260, 0.12, dl, 0, 0.055, 1000));
  }
  sfx_shutter({ pan = 0 } = {}) { // תריס מתכת נסגר: "טררראח"
    if (!this.begin(0.8, 3)) return;
    this.noise({ dur: 0.35, peak: 0.16, f: 1500, f1: 500, q: 1.5, pan });
    this.tone({ type: 'square', f0: 120, f1: 70, dur: 0.25, peak: 0.07, delay: 0.3, pan });
  }
  sfx_dontComeBack() { // ביציאה: "אל תחזור." (זמני) יבש ונמוך
    if (!this.begin(0.9, 2)) return;
    [0, 0.16, 0.36].forEach((dl, i) => this.voice(170 - i * 12, 0.14, dl, 0.3, 0.06, 600));
  }

  // פלורנטין (כל הצלילים זמניים עד שלב בנייה 12)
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
  sfx_cheers() { // החבורה בקו הסיום: תרועה וקריאה (זמני: במקום השורות מהאפיון)
    if (!this.begin(1.2, 3)) return;
    this.noise({ dur: 0.9, peak: 0.12, f: 1400, q: 0.5 });
    [0, 0.12, 0.24, 0.4].forEach((dl, i) => this.voice(240 + i * 30, 0.14, dl, 0.4, 0.05, 900 + i * 150));
    this.tone({ type: 'sine', f0: 1800, f1: 1750, dur: 0.12, peak: 0.05, delay: 0.55 }); // "צ'ינג" של כוסות
    this.tone({ type: 'sine', f0: 2400, dur: 0.15, peak: 0.04, delay: 0.6 });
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
