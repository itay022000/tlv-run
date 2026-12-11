// שלב 7: פלורנטין, השלב האחרון. הגדרת השלב כנתונים: שם, מכשולים, פריט, תפאורה וצבעים.
// המספרים (מרווחים, החבורות, המוזיקה מהברים וכו') נמצאים ב-config.js תחת levels.florentin.
import { florentinObstacles, planCrawl, buildCheerGroup, animateCheerGroup } from '../obstacles/florentin.js';
import {
  FLORENTIN_COLORS, buildFlorentinChunk, buildFlorentinGround, buildFlorentinSky, buildFlorentinSkyline,
  buildBeer, buildBarCrowd, animateBarCrowd, buildNeonFinish,
} from '../../art/florentin.js';
import { buildCheckpoint } from '../../art/harbor.js';

export const florentin = {
  id: 'florentin',
  number: 7,
  name: 'פלורנטין',
  item: { name: 'בירה', plural: 'בירות' },
  obstacles: florentinObstacles,
  // אתגר הדקה ה-90: שלוש לפנות בוקר. בקו הסיום: חבורה קטנה שמרימה בירות, ושורה אחת באקראי
  challenge: {
    name: 'שלוש לפנות בוקר',
    plan: planCrawl,
    buildFinale: buildCheerGroup,
    animateFinale: animateCheerGroup,
    finaleSound: 'cheers',
    // השורות מהאפיון. עד שלב בנייה 12 (סאונד) הן מוצגות כבועת טקסט, עם צליל זמני של תרועה
    finaleLines: ['יאללה, הביתה!', 'תל אביב, לילה טוב!', 'איזה לילה!', 'לחיים!', 'עוד סיבוב!', 'מי בא לאפטר?'],
  },
  colors: FLORENTIN_COLORS,
  scenery: {
    chunkLength: 45,
    chunkVariants: 4,
    buildChunk: buildFlorentinChunk,
    buildSea: buildFlorentinGround,
    buildSky: buildFlorentinSky,
    buildSkyline: buildFlorentinSkyline,
    skylineDistance: 200,
    skylineX: 0,
    // מבלים שעומדים מחוץ לברים, על המדרכות משני הצדדים (קישוט, לא פוגעים)
    crowd: { count: 10, spacing: 8, x: 4.9, from: 20, build: buildBarCrowd, animate: animateBarCrowd },
  },
  buildItem: buildBeer,
  buildCheckpoint,
  buildFinish: buildNeonFinish,
};
