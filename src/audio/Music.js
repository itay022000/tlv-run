// מוזיקה מקורית שנוצרת בקוד (Web Audio), בלי שום קובץ חיצוני: עבודה מקורית של הפרויקט.
// לכל שלב סגנון משלו (האפיון, פרק "סאונד ומוזיקה"): כלים מסונתזים, אקורדים, תופים ומנגינה קבועה.
// מתזמן קטן מנגן שמיניות/שש-עשריות קצת מראש (lookahead), כדי שהקצב יהיה יציב גם כשהמשחק עמוס.
// באתגר הדקה ה-90 נכנסת שכבת תופים. בדיזנגוף המוזיקה הולכת ומשתבשת לאורך השלב.
import { CONFIG } from '../config.js';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// מחולל מספרים קבוע (כדי שהמנגינה של כל שלב תהיה זהה בכל ריצה)
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ---------- השירים ----------
// root: תו הבסיס (MIDI). scale: מרווחים מהבסיס. chords: דרגות (0 = הבסיס) לכל תיבה, במחזור.
// chordsB, chordsC: מהלכי האקורדים של החלקים האחרים בשיר (ראו FORM).
// drums: תבניות של 16 צעדים לתיבה ("x" חזק, "o" חלש, "." שקט). melody: איך נבנית המנגינה.
const SONGS = {
  // 1. הנמל: פופ אלקטרוני קליל, בוקר שמשי
  harbor: {
    bpm: 112, root: 60, scale: [0, 2, 4, 5, 7, 9, 11],
    chords: [0, 4, 5, 3], // I V vi IV
    chordsB: [0, 4, 5, 3], chordsC: [3, 4, 0, 5], // כמעט תמיד אותם אקורדים, עם חלק אחד של שינוי
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..o...o...o...o.', shaker: 'o.o.o.o.o.o.o.o.' },
    bass: { pattern: 'x..x..x...x.x...', inst: 'synthBass', oct: -2 },
    harmony: { inst: 'pluck', pattern: 'x.x.x.x.x.x.x.x.', arp: true, oct: 0, bright: 0.85, vol: 0.5 },
    pad: { vol: 0.35 },
    melody: { inst: 'lead', oct: 1, density: 0.45, seed: 11, vol: 0.55, wave: 'triangle' },
    challenge: { tom: '..........x.x.xx', hat: 'xxxxxxxxxxxxxxxx' },
    steady: true, // כמו הגרסה הראשונה: אותו גרוב ואותם אקורדים כל הזמן, והמנגינה מתפתחת
  },
  // 2. הטיילת: חוף תל אביבי בצהריים. טרופי וקליל: סטיל-דראם, גיטרה על ההקשה החלשה,
  // ו"טק-טק" של מטקות (בלוק עץ) בתוך הקצב
  promenade: {
    bpm: 108, root: 55, scale: [0, 2, 4, 5, 7, 9, 11],
    chords: [0, 4, 5, 3], // I V vi IV
    chordsB: [3, 0, 4, 4], chordsC: [5, 3, 4, 0],
    drums: { kick: 'x.......x.......', snare: '....x.......x...', block: '......x......x..', shaker: 'xoxoxoxoxoxoxoxo', hat: '..x...x...x...x.' },
    bass: { pattern: 'x..x....x..x..x.', inst: 'roundBass', oct: -2 },
    harmony: { inst: 'skank', pattern: '..x...x...x...x.', oct: 0, vol: 0.7 },
    pad: { vol: 0.15 },
    melody: { inst: 'steelpan', oct: 1, density: 0.55, seed: 29, vol: 0.8 },
    challenge: { tom: '.....x.x.....xxx', block: '..x.x.x...x.x.x.' },
  },
  // 3. רוטשילד: אינדי עירוני עם גרוב
  rothschild: {
    bpm: 96, root: 62, scale: [0, 2, 3, 5, 7, 9, 10], // דוריאני
    chords: [0, 3, 0, 6],
    chordsB: [2, 3, 6, 0], chordsC: [3, 3, 0, 6],
    swing: 0.12,
    drums: { kick: 'x.....x...x.....', snare: '....x.......x..o', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { pattern: 'x..x...xx.x...x.', inst: 'roundBass', oct: -2 },
    harmony: { inst: 'cleanGuitar', pattern: '..x...x...x..x..', oct: 0, bright: 0.6, vol: 0.5 },
    pad: { vol: 0.2 },
    melody: { inst: 'guitarLead', oct: 1, density: 0.5, seed: 37, vol: 0.5 },
    challenge: { tom: '............xxxx', hat: '.x.x.x.x.x.x.x.x' },
  },
  // 4. יפו: מזרחי-ים תיכוני, עוד ודרבוקה (מקאם חיג'אז)
  jaffa: {
    bpm: 104, root: 62, scale: [0, 1, 4, 5, 7, 8, 10],
    chords: [0, 0, 6, 0], // בעיקר על הבסיס, עם מעבר קצר
    chordsB: [3, 0, 6, 0], chordsC: [1, 0, 3, 0],
    drums: { dum: 'x.....x...x.....', tek: '...x.x.x...x.x.x', riq: 'o.o.o.o.o.o.o.o.' },
    bass: { pattern: 'x.......x.......', inst: 'drone', oct: -2 },
    melody: { inst: 'oud', oct: 0, density: 0.6, seed: 41, vol: 0.75, ornament: true },
    challenge: { tom: '.......x.....x.x', hat: '..x...x...x...x.' },
  },
  // 5. שוק הכרמל: קצבי ותוסס, הרבה כלי הקשה
  carmel: {
    bpm: 124, root: 57, scale: [0, 1, 4, 5, 7, 8, 10], // פריגיש-דומיננטי
    chords: [0, 5, 6, 0],
    chordsB: [3, 0, 1, 0], chordsC: [1, 6, 5, 0],
    drums: { kick: 'x..x..x.x..x..x.', clap: '....x.......x...', tek: '.x.x.x.x.x.x.x.x', shaker: 'xxxxxxxxxxxxxxxx' },
    bass: { pattern: 'x..x..x.x..x..x.', inst: 'synthBass', oct: -2 },
    harmony: { inst: 'pluck', pattern: '..x...x...x...x.', oct: 0, bright: 0.8, vol: 0.45 },
    melody: { inst: 'accordion', oct: 1, density: 0.55, seed: 53, vol: 0.45 },
    challenge: { tom: '.x.x.x.x.x.xxxxx', hat: 'x.x.x.x.x.x.x.x.' },
  },
  // 6. דיזנגוף סנטר: פאנק-דיסקו של קניון משנות ה-80, קצבי ומותח (מבוך), שהולך ומשתבש לאורך השלב.
  // מצלתיים בשש-עשריות ובס שדוחף בשמיניות, ואקורדים מינוריים יותר
  dizengoff: {
    bpm: 124, root: 65, scale: [0, 2, 4, 5, 7, 9, 11],
    chords: [5, 3, 1, 4], // vi IV ii V: מינורי ומותח יותר
    chordsB: [1, 5, 2, 4], chordsC: [5, 5, 3, 4],
    sevenths: true,
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'xoxoxoxoxoxoxoxo', shaker: '..x...x...x...x.' },
    bass: { pattern: 'x.x.x.x.x.x.x.xx', inst: 'slapBass', oct: -2, octaves: true },
    steady: true, // בלי חלק רגוע: המתח לא יורד
    harmony: { inst: 'ep', pattern: '...x..x....x..x.', oct: 0, vol: 0.45 },
    melody: { inst: 'vibes', oct: 1, density: 0.5, seed: 71, vol: 0.55 },
    glitchy: true,
    challenge: { tom: '..........x.x.xx', hat: 'xxxxxxxxxxxxxxxx' },
  },
  // 7. פלורנטין: אלקטרוני לילי, "בנוי מכמה ברים": כל 8 תיבות הקצב מתחלף לבר אחר
  florentin: {
    bpm: 122, root: 53, scale: [0, 2, 3, 5, 7, 8, 10],
    chords: [0, 5, 2, 6],
    chordsB: [3, 0, 5, 4], chordsC: [5, 6, 0, 0],
    drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.' },
    altDrums: [
      { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.' }, // האוס
      { kick: 'x..x....x..x....', clap: '...x..x....x..x.', hat: 'x.x.x.x.x.x.x.x.' }, // דמבו
      { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx' }, // דיסקו
    ],
    bass: { pattern: '..x...x...x...x.', inst: 'subBass', oct: -2 },
    harmony: { inst: 'stab', pattern: '..x.....x.x.....', oct: 0, vol: 0.4 },
    pad: { vol: 0.3 },
    melody: { inst: 'lead', oct: 1, density: 0.45, seed: 79, vol: 0.4, wave: 'square' },
    challenge: { tom: '............x.xx', hat: '.x.x.x.x.x.x.x.x' },
  },
  // מסיבת הסיום: שלושה שירים של 10 שניות, ובכל סיום מתנגן אחד מהם באקראי (פעם אחת).
  // בהתחלה שלושת הברים של פלורנטין (האוס, דמבו, דיסקו) נשמעים לסירוגין ומתאחדים, ובסוף "בום" אחרון עם הלוגו.
  // groove: איזה בר "מוביל" את השיר אחרי האיחוד
  party1: {
    party: true, groove: 'house',
    bpm: 124, root: 53, scale: [0, 2, 3, 5, 7, 8, 10],
    chords: [5, 6, 0, 3], // תיבות 1-4
    endBar: 5, // בתיבה הזו: הקצב האחרון
    bass: { pattern: '..x...x...x...x.', inst: 'subBass', oct: -2 },
    harmony: { inst: 'stab', pattern: '..x.....x.x.....', oct: 0, vol: 0.45 },
    pad: { vol: 0.3 },
    melody: { inst: 'lead', oct: 1, density: 0.7, seed: 83, vol: 0.42, wave: 'square' },
  },
  party2: {
    party: true, groove: 'dembow',
    bpm: 124, root: 57, scale: [0, 2, 3, 5, 7, 8, 10],
    chords: [0, 5, 2, 6],
    endBar: 5,
    bass: { pattern: 'x..x....x..x....', inst: 'subBass', oct: -2 },
    harmony: { inst: 'pluck', pattern: 'x.x.x.x.x.x.x.x.', oct: 0, vol: 0.55, arp: true, bright: 0.9 },
    pad: { vol: 0.25 },
    melody: { inst: 'lead', oct: 1, density: 0.65, seed: 131, vol: 0.45, wave: 'triangle' },
  },
  party3: {
    party: true, groove: 'disco',
    bpm: 124, root: 55, scale: [0, 2, 4, 5, 7, 9, 11], // מז'ור: הכי שמח מהשלושה
    chords: [0, 4, 5, 3],
    endBar: 5,
    bass: { pattern: 'x.x.x.x.x.x.x.x.', inst: 'slapBass', oct: -2, octaves: true },
    harmony: { inst: 'stab', pattern: '..x...x...x...x.', oct: 0, vol: 0.4 },
    pad: { vol: 0.3 },
    melody: { inst: 'vibes', oct: 1, density: 0.7, seed: 57, vol: 0.55 },
  },
};
export const PARTY_SONGS = Object.keys(SONGS).filter((k) => SONGS[k].party);
export const MUSIC_LEVELS = Object.keys(SONGS).filter((k) => !SONGS[k].party);
// תיבה 0 של המסיבה: בכל פעמה גרוב של בר אחר, ובפעמה האחרונה כולם יחד
const PARTY_GROOVES = [
  { kick: 'x...', hat: '..x.' }, // האוס
  { kick: 'x..x', clap: '..x.' }, // דמבו
  { hat: 'xxxx', clap: 'x...' }, // דיסקו
  { kick: 'x.x.', clap: '..x.', hat: 'xxxx' }, // כולם יחד
];

// מבנה השיר: חלקים של 8 תיבות, כדי שהמוזיקה לא תחזור על לופ קצר.
// פתיחה קצרה פעם אחת (INTRO_BARS תיבות), ואז 7 חלקים שחוזרים (בערך שתי דקות עד שהשיר חוזר על עצמו).
// בכל חלק יש מנגינה. drums: full (הכל), light (בלי סנר / מחיאות), air (רק המצלתיים והשייקרים)
const INTRO_BARS = 4;
const FORM_INTRO = { chords: 'A', drums: 'light', bass: true, melody: 'C', soft: true };
const FORM = [
  { chords: 'A', drums: 'full', bass: true, melody: 'A' },
  { chords: 'B', drums: 'full', bass: true, melody: 'B' },
  { chords: 'A', drums: 'full', bass: true, melody: 'A2' },
  { chords: 'C', drums: 'air', bass: true, melody: 'C', soft: true }, // הפסקה: רגע רגוע יותר, אבל עם מנגינה ובס
  { chords: 'C', drums: 'full', bass: true, melody: 'C' },
  { chords: 'B', drums: 'full', bass: true, melody: 'B2' },
  { chords: 'A', drums: 'full', bass: true, melody: 'A' },
];
// שיר "יציב" (steady): בלי פתיחה ובלי חלק רגוע, כל הכלים כל הזמן. האקורדים והמנגינה מתחלפים
const FORM_STEADY = [
  { chords: 'A', drums: 'full', bass: true, melody: 'A' },
  { chords: 'A', drums: 'full', bass: true, melody: 'A2' },
  { chords: 'B', drums: 'full', bass: true, melody: 'B' },
  { chords: 'A', drums: 'full', bass: true, melody: 'A' },
  { chords: 'C', drums: 'full', bass: true, melody: 'C' },
  { chords: 'B', drums: 'full', bass: true, melody: 'B2' },
  { chords: 'A', drums: 'full', bass: true, melody: 'A2' },
];
const AIR = ['hat', 'shaker', 'riq', 'tek', 'block'];

export class Music {
  constructor(ctx, dest) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    // פילטר כללי: בדיזנגוף נסגר קצת כשהמוזיקה משתבשת, ובהנמכה לאזהרות
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 18000;
    this.duckGain = ctx.createGain();
    this.out.connect(this.tone);
    this.tone.connect(this.duckGain);
    this.duckGain.connect(dest);
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.ksCache = new Map();
    this.song = null;
    this.volume = 1;
    this.progress = 0;
    this.challenge = false;
    this.timer = null;
  }

  // ---------- שליטה ----------
  start(levelId) {
    // 'party': אחד משלושת שירי המסיבה, באקראי (לא אותו שיר פעמיים ברצף)
    if (levelId === 'party') {
      const options = PARTY_SONGS.filter((k) => k !== this.lastParty);
      levelId = options[Math.floor(Math.random() * options.length)];
      this.lastParty = levelId;
    }
    const song = SONGS[levelId];
    this.stop(true);
    this.setChallenge(false); // שיר חדש מתחיל בעוצמה מלאה
    if (!song) return;
    this.song = song;
    this.levelId = levelId;
    const m = song.melody;
    const prog = { A: song.chords, B: song.chordsB || song.chords, C: song.chordsC || song.chords };
    this.progs = prog;
    this.melodies = {
      A: buildMelody(song, prog.A, m.seed, 0),
      A2: buildMelody(song, prog.A, m.seed, 0, m.seed + 101), // אותה פתיחה, המשך אחר
      B: buildMelody(song, prog.B, m.seed + 7, 2),
      B2: buildMelody(song, prog.B, m.seed + 7, 2, m.seed + 202),
      C: buildMelody(song, prog.C, m.seed + 13, -1),
    };
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    // המסיבה: המוזיקה "עולה מהרחוב": עמומה בהתחלה, ונפתחת עד סוף התיבה הראשונה
    if (song.party) {
      const f = this.tone.frequency;
      const t0 = this.ctx.currentTime;
      f.cancelScheduledValues(t0);
      f.setValueAtTime(500, t0);
      f.exponentialRampToValueAtTime(18000, t0 + 0.1 + (60 / song.bpm) * 4);
    } else this.tone.frequency.setValueAtTime(18000, this.ctx.currentTime);
    const g = this.out.gain;
    g.cancelScheduledValues(this.ctx.currentTime);
    g.setValueAtTime(0.0001, this.ctx.currentTime);
    g.exponentialRampToValueAtTime(this.level(), this.ctx.currentTime + 1.2);
    this.timer = setInterval(() => this.schedule(), 25);
  }

  stop(now) {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    const t = this.ctx.currentTime;
    const g = this.out.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(Math.max(0.0001, g.value), t);
    g.exponentialRampToValueAtTime(0.0001, t + (now ? 0.05 : 0.8));
    this.song = null;
  }

  // ההשהיה: עוצרים את המתזמן בלי לאבד את המקום
  pause(on) {
    if (on && this.timer) { clearInterval(this.timer); this.timer = null; this.out.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05); }
    if (!on && !this.timer && this.song) {
      this.nextTime = this.ctx.currentTime + 0.1;
      this.out.gain.setTargetAtTime(this.level(), this.ctx.currentTime, 0.1);
      this.timer = setInterval(() => this.schedule(), 25);
    }
  }

  level() { return Math.max(0.0001, CONFIG.audio.musicVolume * this.volume); }

  setVolume(v) {
    this.volume = v;
    if (this.song && this.timer) this.out.gain.setTargetAtTime(this.level(), this.ctx.currentTime, 0.05);
  }

  setProgress(p) {
    this.progress = p;
    // דיזנגוף: הצליל הולך ונהיה עמום ומקולקל
    if (this.song?.glitchy) this.tone.frequency.setTargetAtTime(18000 - 14000 * p * p, this.ctx.currentTime, 0.3);
  }

  // באתגר: המוזיקה יורדת לעוצמה קבועה לכל האתגר (כדי שהאזהרות יבלטו), בלי לרדת ולעלות עם כל צליל
  setChallenge(on) {
    if (on === this.challenge) return;
    this.challenge = on;
    const t = this.ctx.currentTime;
    const g = this.duckGain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(on ? CONFIG.audio.challengeMusicLevel : 1, t + 0.8);
  }

  // הנמכה לרגע, כדי שאזהרה תבלוט מעל המוזיקה
  duck(seconds = 0.8) {
    if (this.challenge) return; // באתגר העוצמה כבר נמוכה וקבועה
    const t = this.ctx.currentTime;
    const g = this.duckGain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(CONFIG.audio.duckLevel, t + 0.06);
    g.setValueAtTime(CONFIG.audio.duckLevel, t + seconds);
    g.linearRampToValueAtTime(1, t + seconds + 0.4);
  }

  // ---------- המתזמן ----------
  schedule() {
    const s = this.song;
    if (!s) return;
    const sixteenth = 60 / s.bpm / 4;
    while (this.nextTime < this.ctx.currentTime + 0.15) {
      let t = this.nextTime;
      if (s.swing && this.step % 2 === 1) t += sixteenth * s.swing * 2;
      if (s.party) {
        if (this.partyStep(this.step, t, sixteenth)) { clearInterval(this.timer); this.timer = null; return; }
      } else this.playStep(this.step, t, sixteenth);
      this.nextTime += sixteenth;
      this.step++;
    }
  }

  chordNotes(degree, sevenths) {
    const s = this.song;
    const note = (i) => s.root + s.scale[i % 7] + 12 * Math.floor(i / 7);
    const n = [note(degree), note(degree + 2), note(degree + 4)];
    if (sevenths) n.push(note(degree + 6));
    return n;
  }

  playStep(step, t, sixteenth) {
    const s = this.song;
    const i = step % 16;
    const bar = Math.floor(step / 16);
    // החלק בשיר: פתיחה, ואז FORM במחזור
    const intro = s.steady ? 0 : INTRO_BARS;
    const form = s.steady ? FORM_STEADY : FORM;
    const sec = bar < intro ? FORM_INTRO : form[Math.floor((bar - intro) / 8) % form.length];
    const barInSec = bar < intro ? bar + 4 : (bar - intro) % 8; // בפתיחה: החצי השני של מנגינה C
    const chords = this.progs[sec.chords];
    const degree = chords[bar % chords.length];
    const chord = this.chordNotes(degree, s.sevenths);
    const glitch = s.glitchy ? this.progress : 0;
    // דיזנגוף: לקראת הסוף חלק מהתווים "נבלעים", והכל מזייף קצת
    const drop = () => glitch > 0.3 && Math.random() < (glitch - 0.3) * 0.35;
    const detune = glitch ? Math.sin(t * (1.3 + glitch * 2)) * 45 * glitch : 0;

    // תופים
    const drums = s.altDrums ? s.altDrums[Math.floor(bar / 8) % s.altDrums.length] : s.drums;
    // מעבר (fill) עדין בסוף כל חלק: שתי מכות קטנות לקראת החלק הבא
    const fill = barInSec === 7 && i >= 14 && sec.drums === 'full' && !s.steady;
    for (const [inst, pat] of Object.entries(drums)) {
      const c = pat[i];
      if (c === '.' || drop()) continue;
      if (sec.drums === 'air' && !AIR.includes(inst)) continue;
      if (sec.drums === 'light' && (inst === 'snare' || inst === 'clap')) continue;
      if (fill && inst !== 'kick' && !AIR.includes(inst)) continue;
      this.drum(inst, t, c === 'x' ? 1 : 0.55);
    }
    if (fill) this.drum(drums.snare ? 'snare' : drums.tek ? 'tek' : 'tom', t, i === 14 ? 0.45 : 0.6);
    if (this.challenge && s.challenge) {
      for (const [inst, pat] of Object.entries(s.challenge)) {
        const c = pat[i];
        if (c !== '.') this.drum(inst, t, 0.8);
      }
    }
    // בס
    if (s.bass && sec.bass && s.bass.pattern[i] === 'x' && !drop()) {
      let m = chord[0] + 12 * s.bass.oct + (s.bass.inst === 'drone' ? 0 : (i === 10 && Math.floor(step / 16) % 2 ? 7 : 0));
      if (s.bass.octaves && i % 4 === 2) m += 12; // בס מקפץ באוקטבות (דיסקו)
      this.bass(s.bass.inst, t, m, sixteenth * (s.bass.inst === 'drone' ? 8 : 2), detune);
    }
    // אקורדים
    const h = s.harmony;
    if (h && h.pattern[i] === 'x' && !drop() && !(sec.soft && i % 4 !== 2)) {
      const notes = chord.map((n) => n + 12 * h.oct);
      if (h.arp) this.pitched(h.inst, t, notes[(step / 2) % notes.length | 0] + (i >= 8 ? 12 : 0), sixteenth * 3, h.vol, h.bright, detune);
      else if (h.strum) notes.forEach((n, k) => this.pitched(h.inst, t + k * 0.012 * (i % 4 === 0 ? 1 : -1) + (i % 4 === 0 ? 0 : 0.036), n, sixteenth * 4, h.vol * (i % 4 === 0 ? 1 : 0.7), h.bright, detune));
      else notes.forEach((n) => this.pitched(h.inst, t, n, sixteenth * (h.inst === 'ep' ? 6 : 2), h.vol / 1.5, h.bright, detune));
    }
    // פד: אקורד ארוך בתחילת כל תיבה
    if (i === 0 && (s.pad || sec.soft)) this.pad(t, chord.map((n) => n - 12), sixteenth * 16, (s.pad?.vol || 0.2) * (sec.soft ? 1.4 : 1), detune);
    // מנגינה: לכל חלק מנגינה משלו (8 תיבות)
    const mel = this.melodies[sec.melody][barInSec * 16 + i];
    if (mel && !drop()) {
      const m = s.melody;
      this.pitched(m.inst, t, mel.note + 12 * m.oct, sixteenth * mel.len, m.vol * (sec.soft ? 0.8 : 1), 0.8, detune, m);
    }
  }

  // מסיבת הסיום: מחזיר true אחרי הקצב האחרון
  partyStep(step, t, sixteenth) {
    const s = this.song;
    const i = step % 16;
    const bar = Math.floor(step / 16);
    if (bar >= s.endBar) {
      // הקצב האחרון: בעיטה, מצילה גדולה ואקורד מז'ור מלא שדועך
      this.drum('kick', t, 1.3);
      this.drum('clap', t, 1);
      this.noiseHit(t, 1.6, 0.09, { f: 5000, f1: 9000 });
      const r = s.root;
      const big = [r, r + 4, r + 7, r + 12, r + 16]; // אקורד מז'ור על הבסיס: סוף שמח
      for (const n of big) this.pitched('stab', t, n, 0.6, 0.9);
      this.pad(t, big.map((n) => n - 12), 1.6, 0.6, 0);
      this.pitched(s.melody.inst, t, r + 24, 1.1, s.melody.vol, 0.8, 0, s.melody);
      this.bass('subBass', t, r - 12, 1.0, 0);
      return true;
    }
    if (bar === 0) {
      // ארבעה בתים: כל פעמה בר אחר, ואז כולם יחד. מעל: רעש שעולה
      const g = PARTY_GROOVES[Math.floor(i / 4)];
      for (const [inst, pat] of Object.entries(g)) if (pat[i % 4] === 'x') this.drum(inst, t, 0.9);
      if (i === 0) this.noiseHit(t, sixteenth * 16, 0.035, { type: 'bandpass', f: 600, f1: 7000, q: 1.5 });
      if (i === 0) this.pad(t, this.chordNotes(0).map((n) => n - 12), sixteenth * 16, 0.4, 0);
      return false;
    }
    const chord = this.chordNotes(s.chords[(bar - 1) % s.chords.length]);
    const last = bar === s.endBar - 1;
    // תופים: כל שלושת הברים יחד, והבר של השיר מוביל
    const g = s.groove;
    if (g === 'dembow' ? 'x..x....x..x....'[i] === 'x' : i % 4 === 0) this.drum('kick', t, 1);
    if (i === 4 || i === 12) this.drum('clap', t, g === 'dembow' ? 0.6 : 1);
    if ('...x..x....x..x.'[i] === 'x') this.drum('clap', t, g === 'dembow' ? 1 : 0.45);
    if (g === 'disco') { this.drum('hat', t, i % 2 ? 0.55 : 0.9); if (i % 4 === 2) this.noiseHit(t, 0.16, 0.04, { f: 7000 }); } // מצלתיים פתוחות
    else if (g === 'dembow') { if (i % 2 === 0) this.drum('hat', t, 0.9); }
    else { this.drum('hat', t, i % 4 === 2 ? 1 : 0.4); }
    // בתיבה האחרונה: תופים שמתגלגלים לקראת הסוף
    if (last && i >= 8) this.drum('snare', t, 0.35 + (i - 8) * 0.08);
    if (last && i >= 12) this.drum('snare', t + sixteenth / 2, 0.4 + (i - 12) * 0.1);
    if (last && i === 0) this.noiseHit(t, sixteenth * 16, 0.04, { type: 'bandpass', f: 800, f1: 9000, q: 1.5 });
    // בס, אקורדים, פד ומנגינה
    const b = s.bass;
    if (b.pattern[i] === 'x') this.bass(b.inst, t, chord[0] - 24 + (b.octaves ? (i % 4 === 2 ? 12 : 0) : (i % 8 === 6 ? 12 : 0)), sixteenth * 2, 0);
    const h = s.harmony;
    if (h.pattern[i] === 'x') {
      if (h.arp) this.pitched(h.inst, t, chord[(i / 2) % 3 | 0] + (i >= 8 ? 12 : 0), sixteenth * 3, h.vol, h.bright);
      else chord.forEach((n) => this.pitched(h.inst, t, n, sixteenth * 2, h.vol / 1.5));
    }
    if (i === 0) this.pad(t, chord.map((n) => n - 12), sixteenth * 16, s.pad.vol, 0);
    const mel = this.melodies.A[((bar - 1) % 8) * 16 + i];
    if (mel) this.pitched(s.melody.inst, t, mel.note + 12 * s.melody.oct, sixteenth * mel.len, s.melody.vol, 0.8, 0, s.melody);
    return false;
  }

  // ---------- כלים ----------
  env(g, t, a, peak, dur, curve = 'exp') {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    else { g.gain.setValueAtTime(peak, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.08); }
  }

  osc(type, f, t, dur, peak, { a = 0.005, detune = 0, filter, q = 1, curve, f1 } = {}) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.detune.value = detune;
    let node = o;
    if (filter) {
      const bq = this.ctx.createBiquadFilter();
      bq.type = 'lowpass';
      bq.frequency.setValueAtTime(filter, t);
      bq.Q.value = q;
      o.connect(bq);
      node = bq;
    }
    node.connect(g);
    g.connect(this.out);
    this.env(g, t, a, peak, dur, curve);
    o.start(t);
    o.stop(t + a + dur + 0.15);
    return { o, g };
  }

  noiseHit(t, dur, peak, { type = 'highpass', f = 6000, q = 0.7, f1 } = {}) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const bq = this.ctx.createBiquadFilter();
    bq.type = type;
    bq.frequency.setValueAtTime(f, t);
    if (f1) bq.frequency.exponentialRampToValueAtTime(f1, t + dur);
    bq.Q.value = q;
    const g = this.ctx.createGain();
    src.connect(bq);
    bq.connect(g);
    g.connect(this.out);
    this.env(g, t, 0.002, peak, dur);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  drum(inst, t, v) {
    switch (inst) {
      case 'kick': this.osc('sine', 150, t, 0.28, 0.5 * v, { f1: 42 }); break;
      case 'snare': this.noiseHit(t, 0.16, 0.16 * v, { type: 'bandpass', f: 2200, q: 0.6 }); this.osc('triangle', 220, t, 0.08, 0.1 * v, { f1: 160 }); break;
      case 'clap': for (let k = 0; k < 3; k++) this.noiseHit(t + k * 0.011, 0.12, 0.11 * v, { type: 'bandpass', f: 1500, q: 0.9 }); break;
      case 'hat': this.noiseHit(t, 0.04, 0.05 * v, { f: 8000 }); break;
      case 'shaker': this.noiseHit(t, 0.05, 0.03 * v, { type: 'bandpass', f: 6500, q: 1.2 }); break;
      case 'riq': this.noiseHit(t, 0.07, 0.035 * v, { type: 'bandpass', f: 7500, q: 2 }); this.osc('square', 3100, t, 0.03, 0.006 * v); break;
      case 'block': this.osc('sine', 1250, t, 0.06, 0.12 * v, { f1: 1150 }); this.osc('square', 2500, t, 0.02, 0.02 * v); break; // בלוק עץ, כמו מכת מטקות
      case 'tom': this.osc('sine', 190, t, 0.2, 0.22 * v, { f1: 95 }); break;
      case 'bongoHi': this.osc('sine', 420, t, 0.12, 0.16 * v, { f1: 380 }); break;
      case 'bongoLo': this.osc('sine', 260, t, 0.16, 0.18 * v, { f1: 230 }); break;
      case 'dum': this.osc('sine', 110, t, 0.3, 0.4 * v, { f1: 80 }); this.noiseHit(t, 0.03, 0.04 * v, { type: 'lowpass', f: 900 }); break;
      case 'tek': this.osc('triangle', 880, t, 0.05, 0.08 * v, { f1: 700 }); this.noiseHit(t, 0.03, 0.06 * v, { type: 'bandpass', f: 3500, q: 1.5 }); break;
      default: break;
    }
  }

  bass(inst, t, m, dur, detune) {
    const f = mtof(m);
    if (inst === 'synthBass') this.osc('sawtooth', f, t, dur, 0.13, { filter: 600, q: 4, detune });
    else if (inst === 'subBass') { this.osc('sine', f, t, dur, 0.28, { detune }); this.osc('square', f, t, dur * 0.5, 0.03, { filter: 400, detune }); }
    else if (inst === 'drone') this.osc('sawtooth', f, t, dur, 0.06, { a: 0.2, filter: 380, curve: 'lin', detune });
    else if (inst === 'slapBass') { this.osc('sawtooth', f, t, Math.min(dur, 0.22), 0.14, { filter: 1400, q: 5, detune }); this.osc('sine', f, t, Math.min(dur, 0.25), 0.16, { detune }); }
    else this.osc('triangle', f, t, dur, 0.22, { detune }); // roundBass
  }

  pad(t, notes, dur, vol, detune) {
    for (const n of notes) for (const d of [-8, 8]) this.osc('sawtooth', mtof(n), t, dur, 0.018 * vol / 0.3, { a: 0.4, filter: 1200, curve: 'lin', detune: detune + d });
  }

  pitched(inst, t, m, dur, vol = 0.5, bright = 0.8, detune = 0, opts = {}) {
    const f = mtof(m);
    switch (inst) {
      case 'pluck': this.osc('sawtooth', f, t, Math.min(dur, 0.3), 0.07 * vol, { filter: 1800 * bright + 600, q: 2, detune }); break;
      case 'lead': this.osc(opts.wave || 'triangle', f, t, dur * 0.9, 0.12 * vol, { a: 0.01, filter: 3000, detune, curve: 'lin' }); break;
      case 'stab': for (const d of [-10, 10]) this.osc('sawtooth', f, t, 0.18, 0.06 * vol, { filter: 1400, q: 3, detune: detune + d }); break;
      case 'steelpan': {
        // סטיל-דראם: צליל מתכתי עגול (יסוד, אוקטבה ואוקטבה וקווינטה), תקיפה מהירה ודעיכה רכה
        const d = Math.max(0.45, dur);
        this.osc('sine', f, t, d, 0.13 * vol, { detune });
        this.osc('sine', f * 2, t, d * 0.6, 0.05 * vol, { detune });
        this.osc('sine', f * 3.01, t, d * 0.3, 0.025 * vol, { detune });
        break;
      }
      case 'vibes': {
        // ויברפון: סינוס עם רעד עדין בעוצמה
        const d = Math.max(0.5, dur);
        const v = this.osc('sine', f, t, d, 0.12 * vol, { detune });
        this.osc('sine', f * 4, t, 0.08, 0.02 * vol, { detune });
        const lfo = this.ctx.createOscillator();
        const lg = this.ctx.createGain();
        lfo.frequency.value = 5.5;
        lg.gain.value = 0.035 * vol;
        lfo.connect(lg);
        lg.connect(v.g.gain);
        lfo.start(t);
        lfo.stop(t + d + 0.2);
        break;
      }
      case 'skank': this.osc('square', f, t, 0.09, 0.05 * vol, { filter: 2400, detune }); break; // אקורד קצר וחד על ההקשה החלשה (כל תו של האקורד בנפרד)
      case 'accordion': for (const d of [-6, 6]) this.osc('square', f, t, dur * 0.85, 0.05 * vol, { a: 0.03, filter: 2200, detune: detune + d, curve: 'lin' }); break;
      case 'ep': {
        // פסנתר חשמלי (FM): גל סינוס שמאפנן גל סינוס, צליל של קניון משנות ה-80
        const car = this.osc('sine', f, t, Math.max(dur, 0.6), 0.12 * vol, { detune });
        const mod = this.ctx.createOscillator();
        const mg = this.ctx.createGain();
        mod.frequency.value = f * 2;
        mg.gain.setValueAtTime(f * 1.2, t);
        mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.5);
        mod.connect(mg);
        mg.connect(car.o.frequency);
        mod.start(t);
        mod.stop(t + Math.max(dur, 0.6) + 0.2);
        break;
      }
      case 'guitar':
      case 'cleanGuitar':
      case 'guitarLead':
      case 'oud': this.string(inst, t, f, dur, vol, detune, opts); break;
      default: this.osc('triangle', f, t, dur, 0.1 * vol, { detune });
    }
  }

  // מיתר מורט (Karplus-Strong): גיטרה ועוד. מחשבים פעם אחת לכל גובה צליל ושומרים
  string(inst, t, f, dur, vol, detune, opts) {
    const dark = inst === 'oud' ? 0.42 : inst === 'cleanGuitar' ? 0.5 : 0.58;
    const key = `${inst}:${Math.round(f)}`;
    let buf = this.ksCache.get(key);
    if (!buf) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 1.6);
      buf = this.ctx.createBuffer(1, len, sr);
      const y = buf.getChannelData(0);
      const P = sr / f;
      const p = Math.floor(P);
      const frac = P - p;
      for (let n = 0; n < p + 2; n++) y[n] = (Math.random() * 2 - 1) * 0.6;
      const decay = inst === 'oud' ? 0.993 : 0.996;
      for (let n = p + 2; n < len; n++) {
        const a = y[n - p] * (1 - frac) + y[n - p - 1] * frac;
        const b = y[n - p - 1] * (1 - frac) + y[n - p - 2] * frac;
        y[n] = decay * (dark * a + (1 - dark) * b);
      }
      this.ksCache.set(key, buf);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.detune.value = detune;
    // העוד: גלישה קטנה אל התו, ולפעמים קישוט מהיר מהתו שמעל
    if (inst === 'oud' && opts.ornament) {
      src.playbackRate.setValueAtTime(0.97, t);
      src.playbackRate.linearRampToValueAtTime(1, t + 0.05);
    }
    const g = this.ctx.createGain();
    const len = Math.min(1.5, Math.max(dur * 1.6, 0.35));
    g.gain.setValueAtTime((inst === 'oud' ? 0.5 : 0.38) * vol, t);
    g.gain.setValueAtTime((inst === 'oud' ? 0.5 : 0.38) * vol, t + len - 0.08);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    src.connect(g);
    g.connect(this.out);
    src.start(t);
    src.stop(t + len + 0.02);
  }
}

// ---------- המנגינה: 8 תיבות קבועות לכל שלב ----------
// על פעמות חזקות: תו מהאקורד. ביניהן: תווים שכנים בסולם. תיבות 5–8 חוזרות על 1–4 עם סיום אחר
// מנגינה של 8 תיבות: פסוק של 4 תיבות, ואז תשובה: מתחילה כמו הפסוק ונגמרת אחרת, בנחיתה על הבסיס.
// seed: המנגינה עצמה. lift: כמה דרגות גבוה יותר (חלק B נשמע "פתוח" יותר). answerSeed: המשך אחר לאותה פתיחה
function buildMelody(song, chords, seed, lift = 0, answerSeed) {
  const m = song.melody;
  const out = new Array(16 * 8).fill(null);
  const note = (i) => song.root + song.scale[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7);
  const rhythms = [
    [0, 4, 6, 8, 12], [0, 3, 6, 8, 10, 12], [0, 2, 4, 8, 12, 14], [0, 6, 8, 12], [0, 4, 8, 10, 12, 14], [0, 3, 8, 11, 12], [0, 8, 10, 12, 14],
  ];
  const writeBars = (rnd, count, startIdx, chordAt) => {
    let idx = startIdx;
    const bars = [];
    for (let bar = 0; bar < count; bar++) {
      const deg = chordAt(bar);
      let r = rhythms[Math.floor(rnd() * rhythms.length)];
      if (rnd() > m.density + 0.6) r = r.filter((_, k) => k % 2 === 0); // לפעמים תיבה דלילה יותר
      const notes = [];
      r.forEach((s, k) => {
        if (s % 8 === 0) {
          // הקרוב ביותר מבין תווי האקורד
          const opts = [deg, deg + 2, deg + 4, deg + 7, deg - 3].sort((a, b) => Math.abs(a - idx) - Math.abs(b - idx));
          idx = opts[rnd() < 0.7 ? 0 : 1];
        } else {
          idx += rnd() < 0.5 ? 1 : -1;
          if (rnd() < 0.2) idx += rnd() < 0.5 ? 2 : -2;
        }
        idx = Math.max(-2 + lift, Math.min(9 + lift, idx));
        const next = r[k + 1] ?? 16;
        notes.push({ s, note: note(idx), len: Math.max(1, next - s) });
      });
      bars.push(notes);
    }
    return { bars, idx };
  };
  const chordAt = (bar) => chords[bar % chords.length];
  const rnd = seeded(seed);
  const first = writeBars(rnd, 4, 2 + lift, chordAt);
  // התשובה: שתי התיבות הראשונות של הפסוק, ואז שתי תיבות חדשות
  const rnd2 = seeded(answerSeed || seed * 7 + 3);
  const tail = writeBars(rnd2, 2, first.idx, (b) => chordAt(b + 6));
  const all = [...first.bars, first.bars[0], first.bars[1], ...tail.bars];
  all.forEach((src, bar) => src.forEach((n, k) => {
    let nn = n.note;
    if (bar === 7 && k === src.length - 1) nn = song.root + 12 * Math.round((n.note - song.root) / 12); // נחיתה על הבסיס
    out[bar * 16 + n.s] = { note: nn, len: n.len };
  }));
  return out;
}
