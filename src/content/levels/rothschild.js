// שלב 3: רוטשילד ולב העיר. הגדרת השלב כנתונים: שם, מכשולים, פריט, תפאורה וצבעים.
// המספרים (מרווחים, מהירויות הרוכבים, האתגר וכו') נמצאים ב-config.js תחת levels.rothschild.
import { rothschildObstacles, pickRider, planDogs, buildChaser, animateChaser } from '../obstacles/rothschild.js';
import {
  ROTHSCHILD_COLORS, buildRothschildChunk, buildRothschildGround, buildRothschildSky, buildCitySkyline, buildHabimaChunk,
  buildCoffeeCup,
} from '../../art/rothschild.js';
import { buildCheckpoint, buildFinish } from '../../art/harbor.js';

export const rothschild = {
  id: 'rothschild',
  steps: 'gravel', // צליל הצעדים (סוג הקרקע, src/audio/Audio.js)
  number: 3,
  name: 'רוטשילד ולב העיר',
  item: { name: 'קפה הפוך', plural: 'כוסות הפוך' },
  obstacles: rothschildObstacles,
  // מי בא ממול: אופניים וקורקינטים, ובהמשך גם רוכבים ממהרים
  pickBlock: pickRider,
  // אתגר הדקה ה-90: הכלבים משתחררים. בסוף, צ'יוואווה עם סוודר רודף אחרי הרץ עד קו הסיום
  challenge: {
    name: 'הכלבים משתחררים',
    plan: planDogs,
    buildChaser,
    animateChaser,
    chaserSound: 'yip',
  },
  colors: ROTHSCHILD_COLORS,
  scenery: {
    chunkLength: 45,
    chunkVariants: 4,
    buildChunk: buildRothschildChunk,
    buildSea: buildRothschildGround,
    buildSky: buildRothschildSky,
    buildSkyline: buildCitySkyline,
    // גורדי השחקים ומגדל שלום באופק: מתקרבים לאורך השלב (לקראת הדרום)
    skylineDistance: [340, 120],
    skylineX: -4,
    // כיכר הבימה בתחילת השלב: מקטע פתיחה מיוחד
    buildStartChunk: buildHabimaChunk,
  },
  buildItem: buildCoffeeCup,
  buildCheckpoint,
  buildFinish,
};
