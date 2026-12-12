// ⚠️ זמני: לא ייכנס לגרסה הסופית (האפיון, החלטה 70). בגרסה הסופית: רק בועות, או הקלטות של איתי.
// "קול מצויר": מלמול בלי מילים (בסגנון משחקי Sims), נוצר בקוד (Web Audio). עבודה מקורית של הפרויקט.
// כל דמות מדברת בטון ובקצב משלה, ומעליה מופיעה בועה עם המשפט בעברית (ראו src/content/voices.js).
// הקול: מקור צליל (שן-מסור) בגובה הקול, דרך שני פילטרים שמדמים תנועות (a, e, i, o, u).
// מספר ההברות נגזר מהמשפט, וסימני הפיסוק קובעים את המנגינה: "!" עולה, "." יורד, "..." עוצר.

// תדרי התנועות (F1, F2) בקירוב
const VOWELS = { a: [780, 1250], e: [520, 1850], i: [330, 2250], o: [520, 920], u: [360, 820] };
const ORDER = ['a', 'e', 'o', 'i', 'a', 'u', 'e', 'a'];
// הפילטרים של התנועות מחלישים את הצליל. מגבירים בחזרה, כדי שהמשפטים יישמעו בעוצמה של אזהרה
const FILTER_LOSS = 5;

// מהמשפט לרשימת הברות: { vowel, stress, pauseAfter, end }
export function syllables(text) {
  const out = [];
  const words = text.replace(/[()*]/g, ' ').split(/\s+/).filter(Boolean);
  let k = 0;
  words.forEach((w, wi) => {
    const letters = w.replace(/[^א-ת]/g, '');
    if (!letters) return;
    const n = Math.max(1, Math.round(letters.length / 2));
    for (let i = 0; i < n; i++) {
      // אותיות שמרמזות על התנועה: ו = o/u, י = i/e, א/ה/ע = a
      const ch = letters[Math.min(letters.length - 1, i * 2 + 1)];
      const vowel = ch === 'ו' ? (k % 2 ? 'u' : 'o') : ch === 'י' ? (k % 2 ? 'e' : 'i') : 'אהע'.includes(ch) ? 'a' : ORDER[k % ORDER.length];
      out.push({ vowel, stress: i === n - 1, pauseAfter: 0, end: '' });
      k++;
    }
    const last = out[out.length - 1];
    if (/\.\.\.|…/.test(w)) last.pauseAfter = 0.28;
    else if (/[,]/.test(w)) last.pauseAfter = 0.12;
    else if (/[.!?]$/.test(w) && wi < words.length - 1) last.pauseAfter = 0.18;
    if (/!/.test(w)) last.end = '!';
    else if (/\?/.test(w)) last.end = '?';
    else if (/\./.test(w)) last.end = '.';
  });
  return out;
}

// מנגן משפט. dest: לאן מחברים. מחזיר את משך המשפט בשניות
export function babble(ctx, dest, noiseBuf, profile, text, { delay = 0, pan = 0 } = {}) {
  const P = { pitch: 200, rate: 6.5, range: 0.18, peak: 0.06, contour: 'speak', breath: 0.15, ...profile };
  const syl = syllables(text);
  if (!syl.length) return 0;
  let t = ctx.currentTime + 0.02 + delay;
  const start = t;
  const out = ctx.createGain();
  out.gain.value = FILTER_LOSS;
  let node = out;
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    out.connect(p);
    node = p;
  }
  node.connect(dest);
  const len = 1 / P.rate;
  syl.forEach((s, i) => {
    const k = syl.length > 1 ? i / (syl.length - 1) : 0;
    // מנגינת המשפט לפי האופי של הדמות
    let m = 1;
    if (P.contour === 'flat') m = 1 - 0.08 * k; // משועמם, יורד קצת
    else if (P.contour === 'excited') m = 1 + 0.25 * Math.sin(i * 1.7) * P.range * 3 + 0.1 * k;
    else if (P.contour === 'call') m = 1 + 0.12 * k;
    else m = 1 + P.range * Math.sin(i * 2.3 + 0.5) - 0.05 * k;
    if (s.stress) m *= 1.06;
    if (s.end === '!') m *= 1.22;
    if (s.end === '?') m *= 1.3;
    if (s.end === '.') m *= 0.86;
    const f = P.pitch * m * (1 + (Math.random() - 0.5) * 0.05);
    const dur = len * (s.stress ? 1.25 : 0.9) * (s.end === '!' && P.contour === 'call' ? 1.8 : 1) * (0.92 + Math.random() * 0.16);
    voiceSyllable(ctx, out, noiseBuf, t, dur, f, s.end, VOWELS[s.vowel], P, i);
    t += dur + s.pauseAfter;
  });
  return t - start;
}

function voiceSyllable(ctx, out, noiseBuf, t, dur, f, end, [f1, f2], P, i) {
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  const fEnd = end === '!' ? f * 0.85 : end === '?' ? f * 1.2 : end === '.' ? f * 0.82 : f * (0.95 + Math.random() * 0.08);
  o.frequency.setValueAtTime(f, t);
  o.frequency.linearRampToValueAtTime(fEnd, t + dur);
  // רעד קטן בקול
  const vib = ctx.createOscillator();
  const vibG = ctx.createGain();
  vib.frequency.value = 5.5;
  vibG.gain.value = f * 0.015;
  vib.connect(vibG);
  vibG.connect(o.frequency);
  const g = ctx.createGain();
  const A = ctx.createBiquadFilter();
  const B = ctx.createBiquadFilter();
  A.type = B.type = 'bandpass';
  A.frequency.value = f1 * (P.formant || 1);
  B.frequency.value = f2 * (P.formant || 1);
  A.Q.value = 6; B.Q.value = 9;
  const bG = ctx.createGain();
  bG.gain.value = 0.55;
  o.connect(A); o.connect(B);
  A.connect(g); B.connect(bG); bG.connect(g);
  const peak = P.peak * (end === '!' ? 1.25 : 1);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.035, dur * 0.3));
  g.gain.setValueAtTime(peak, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  o.start(t); vib.start(t);
  o.stop(t + dur + 0.03); vib.stop(t + dur + 0.03);
  // עיצור קצר בתחילת חלק מההברות (רחש)
  if (noiseBuf && i % 3 !== 2) {
    const n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 2500 + (i % 4) * 700;
    nf.Q.value = 1.5;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(P.peak * P.breath * 2, t + 0.01);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    n.connect(nf); nf.connect(ng); ng.connect(out);
    n.start(t, Math.random() * 0.3); n.stop(t + 0.06);
  }
}

// צחוק קצר: "חה-חה-חה" יורד
export function laugh(ctx, dest, noiseBuf, profile, { delay = 0, pan = 0, n = 4 } = {}) {
  const P = { pitch: 220, peak: 0.05, breath: 0.4, ...profile };
  const out = ctx.createGain();
  out.gain.value = FILTER_LOSS;
  let node = out;
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    out.connect(p);
    node = p;
  }
  node.connect(dest);
  const t0 = ctx.currentTime + 0.02 + delay;
  for (let i = 0; i < n; i++) voiceSyllable(ctx, out, noiseBuf, t0 + i * 0.13, 0.09, P.pitch * (1.15 - i * 0.06), '', VOWELS.a, P, 0);
  return n * 0.13;
}
