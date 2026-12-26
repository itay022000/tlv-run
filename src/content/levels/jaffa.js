// שלב 4: יפו. הגדרת השלב כנתונים: שם, מכשולים, פריט, תפאורה וצבעים.
// המספרים (מרווחים, המפולת, הירידה וכו') נמצאים ב-config.js תחת levels.jaffa.
import { CONFIG } from '../../config.js';
import { jaffaObstacles, planCollapse, buildSeller, animateSeller } from '../obstacles/jaffa.js';
import {
  JAFFA_COLORS, buildClockSquareChunk, buildClockTowerChunk, buildAlleyChunk, buildPortChunk, buildJaffaSea, buildJaffaSky,
  buildPortSkyline, buildOrange,
} from '../../art/jaffa.js';
import { buildCheckpoint, buildFinish } from '../../art/harbor.js';
import { darbuka } from '../obstacles/rolling.js';

const L = () => CONFIG.levels.jaffa;

export const jaffa = {
  id: 'jaffa',
  steps: 'stone', // צליל הצעדים (סוג הקרקע, src/audio/Audio.js)
  number: 4,
  name: 'יפו',
  item: { name: 'תפוז יפו', plural: 'תפוזים' },
  // האימון של הדמות של השלב (מכפתור "אימון" במפה): הכותרת, שמות המכשולים בבועות, הפריט והמכשול המתגלגל
  practice: { title: 'אימון ביפו', lane: 'דוכן', jump: 'ספות ישנות', slide: 'קשת אבן', trail: 'תפוזים! ככל שאוספים יותר מהם בשלב, מקבלים יותר כוכבים', rolling: darbuka },
  obstacles: jaffaObstacles,
  // אתגר הדקה ה-90: מפולת העתיקות. בסוף, המוכר רץ אחרי הסחורה
  challenge: {
    name: 'מפולת העתיקות',
    plan: planCollapse,
    sound: 'collapse',
    buildChaser: buildSeller,
    animateChaser: animateSeller,
    chaserSound: 'seller',
    chaserGap: 2.0,
    chaserSide: 1.4,
  },
  colors: JAFFA_COLORS,
  scenery: {
    chunkLength: 45,
    // שלושה חלקים: כיכר מגדל השעון, סמטאות האבן, והירידה לנמל
    sections: () => [
      { from: 0, buildChunk: buildClockSquareChunk, variants: 2 },
      { from: L().sections.alleysFrom, buildChunk: buildAlleyChunk, variants: 4 },
      { from: L().sections.portFrom, buildChunk: buildPortChunk, variants: 3 },
    ],
    buildStartChunk: buildClockTowerChunk,
    get descent() { return { from: L().sections.portFrom, ...L().descent }; },
    buildSea: buildJaffaSea,
    buildSky: buildJaffaSky,
    buildSkyline: buildPortSkyline,
    skylineDistance: [300, 140],
    skylineX: 6,
  },
  buildItem: buildOrange,
  buildCheckpoint,
  buildFinish,
};
