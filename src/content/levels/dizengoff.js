// שלב 6: דיזנגוף סנטר. הגדרת השלב כנתונים: שם, מכשולים, פריט, תפאורה וצבעים.
// המספרים (מרווחים, הרמפות, הפיצולים וכו') נמצאים ב-config.js תחת levels.dizengoff.
import { CONFIG } from '../../config.js';
import {
  shoppingBags, hangingPlants, kioskCart, planForks, buildExitKid, animateExitKid, buildShopper, animateShopper,
} from '../obstacles/dizengoff.js';
import {
  DIZENGOFF_COLORS, buildMallChunk, buildBridgeChunk, buildEntranceChunk, buildStreetChunk, buildExitChunk,
  buildMallGround, buildMallSky, buildMallSkyline, buildPopcorn,
} from '../../art/dizengoff.js';
import { buildCheckpoint, buildFinish } from '../../art/harbor.js';
import { bouncyBall } from '../obstacles/rolling.js';

const L = () => CONFIG.levels.dizengoff;
const CHUNK = 45;
// מספר מקטע ← חלק מאורך השלב
const frac = (k) => (k * CHUNK) / ((L().speed || CONFIG.run.baseSpeed) * CONFIG.run.levelSeconds);
const highest = () => Math.max(...L().ramps.map((r) => r[1]));

export const dizengoff = {
  id: 'dizengoff',
  steps: 'tile', // צליל הצעדים (סוג הקרקע, src/audio/Audio.js)
  number: 6,
  name: 'דיזנגוף סנטר',
  item: { name: 'דלי פופקורן', plural: 'דליי פופקורן' },
  // האימון של הדמות של השלב (מכפתור "אימון" במפה): הכותרת, שמות המכשולים בבועות, הפריט והמכשול המתגלגל
  practice: { title: 'אימון בדיזנגוף סנטר', lane: 'עגלת דוכן', jump: 'שקיות קניות', slide: 'צמחים תלויים', trail: 'דליי פופקורן! ככל שאוספים יותר מהם בשלב, מקבלים יותר כוכבים', rolling: bouncyBall },
  obstacles: { low: shoppingBags, high: hangingPlants, block: kioskCart },
  // אתגר הדקה ה-90: הלכת לאיבוד. ביציאה, ילד סנטר אומר "אל תחזור."
  challenge: {
    name: 'הלכת לאיבוד',
    plan: planForks,
    buildFinale: buildExitKid,
    animateFinale: animateExitKid,
    finaleSound: 'dontComeBack',
  },
  // הפיצול והילד נראים מוקדם יותר ממכשול רגיל
  get maxViewSeconds() { return L().challenge.viewSeconds; },
  colors: DIZENGOFF_COLORS,
  scenery: {
    chunkLength: CHUNK,
    // הכניסה, המבנה הראשון, הגשר מעל רחוב דיזנגוף, המבנה השני והיציאה
    sections: () => [
      { from: 0, buildChunk: buildMallChunk, variants: 4 },
      { from: frac(L().sections.bridgeFrom), buildChunk: (len, v) => buildBridgeChunk(len, v, highest()), variants: 2 },
      { from: frac(L().sections.bridgeTo), buildChunk: (len, v) => buildMallChunk(len, v + 4), variants: 4 },
      { from: frac(L().sections.exitFrom), buildChunk: buildExitChunk, variants: 1 },
    ],
    buildStartChunk: buildEntranceChunk,
    buildBehindChunk: buildStreetChunk,
    // הרמפות: [מספר מקטע, גובה]
    ramps: () => L().ramps.map(([k, h]) => [k * CHUNK, h]),
    buildSea: buildMallGround,
    buildSky: buildMallSky,
    buildSkyline: buildMallSkyline,
    skylineDistance: 200,
    skylineX: 0,
    // קונים מול הוויטרינות, רק בצד החנויות (שמאל)
    crowd: { count: 8, spacing: 9, x: 3.9, side: -1, from: 30, build: buildShopper, animate: animateShopper },
  },
  buildItem: buildPopcorn,
  buildCheckpoint,
  buildFinish,
};
