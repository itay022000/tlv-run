// הקטלוג: כל 7 השלבים וכל 7 הדמויות, כפי שהם מופיעים במסכים.
// to = "רוץ ל..." בכפתור הראשי במפה. שלב שכבר נבנה מקושר להגדרה המלאה שלו (LEVELS). שלב שעוד לא נבנה מופיע במפה עם "בקרוב".
import { LEVELS } from './levels/index.js';
import { CONFIG } from '../config.js';

export const LEVEL_CATALOG = [
  { id: 'harbor', number: 1, name: 'הנמל', to: 'לנמל', item: { name: 'גלידה', plural: 'גלידות' } },
  { id: 'promenade', number: 2, name: 'הטיילת', to: 'לטיילת', item: { name: 'ארטיק קרח', plural: 'ארטיקים' } },
  { id: 'rothschild', number: 3, name: 'רוטשילד', to: 'לרוטשילד', short: 'רוטשילד', item: { name: 'קפה', plural: 'כוסות קפה' } },
  { id: 'jaffa', number: 4, name: 'יפו', to: 'ליפו', item: { name: 'תפוז יפו', plural: 'תפוזים' } },
  { id: 'carmel', number: 5, name: 'שוק הכרמל', to: 'לשוק הכרמל', item: { name: 'שקית תבלינים', plural: 'שקיות תבלינים' } },
  { id: 'dizengoff', number: 6, name: 'דיזנגוף סנטר', to: 'לדיזנגוף סנטר', item: { name: 'דלי פופקורן', plural: 'דליי פופקורן' } },
  { id: 'florentin', number: 7, name: 'פלורנטין', to: 'לפלורנטין', item: { name: 'כוס בירה', plural: 'כוסות בירה' } },
].map((l) => ({ ...l, short: l.short || l.name, def: LEVELS.find((d) => d.id === l.id) || null }));

export const levelMeta = (id) => LEVEL_CATALOG.find((l) => l.id === id);

// הדמויות. level = השלב של הדמות: היא נפתחת רק כשמשיגים את ההישג וגם עוברים את השלב שלה.
// progress(save) מחזיר {have, need} לתצוגת מד ההתקדמות.
const U = CONFIG.unlocks;
const levelDone = (save, id) => !!save.levels[id]?.done;

export const CHARACTERS = [
  {
    id: 'runner', name: 'הרץ מהנמל', level: 'harbor',
    look: 'גופייה, מכנסי ריצה קצרים ונעלי ריצה',
    perk: 'מתאושש ממעידה מהר יותר: המעידה קצרה בשליש',
    tagline: 'נופל? קם, בשנייה',
    condition: 'זמין מההתחלה',
    progress: () => ({ have: 1, need: 1 }),
  },
  {
    id: 'lifeguard', name: 'המצילה מהחוף', level: 'promenade',
    look: 'גופייה אדומה, מצחייה, קוקו ומצוף הצלה',
    perk: 'המגן נמשך 7 שניות במקום 5',
    tagline: 'חסינה כמו קרם הגנה 50',
    condition: `אוספים ${U.lifeguardItems} פריטים`,
    gate: true, // בתנאי מופיע גם "לעבור את" השלב של הדמות (בשאר הדמויות התנאי כבר מחייב אותו)
    progress: (s) => ({ have: totalItems(s), need: U.lifeguardItems }),
  },
  {
    id: 'hitech', name: 'ההייטקיסט מרוטשילד', level: 'rothschild',
    look: 'קפוצ\'ון, תיק גב וכוס קפה',
    perk: 'מעבר נתיב מהיר פי שניים',
    tagline: 'רגיל לקפוץ בין משימות',
    condition: `אוספים ${U.hitechBonuses} בונוסים`,
    gate: true,
    progress: (s) => ({ have: s.totals.bonuses, need: U.hitechBonuses }),
  },
  {
    id: 'flea', name: 'מוכר הפשפשים', level: 'jaffa',
    look: 'כובע קסקט, אפוד ומשקפיים על קצה האף',
    perk: '4 בונוסים בכל שלב במקום 3',
    tagline: 'יש לו עין למציאות',
    condition: 'עוברים את שלב פלורנטין',
    progress: (s) => ({ have: levelDone(s, 'florentin') ? 1 : 0, need: 1 }),
  },
  {
    id: 'grandma', name: 'הסבתא מהשוק', level: 'carmel',
    look: 'פקעת אפורה, קרדיגן ורוד, שמלה פרחונית ועגלה משובצת',
    perk: 'אוספת גם פריטים מהנתיב הסמוך כשהיא עוברת לידם',
    tagline: 'הידיים הכי ארוכות בשוק',
    condition: `משיגים ${U.grandmaStars} כוכבים בכל שלב`,
    progress: (s) => ({
      have: LEVEL_CATALOG.filter((l) => (s.levels[l.id]?.stars || 0) >= U.grandmaStars).length,
      need: LEVEL_CATALOG.length,
    }),
  },
  {
    id: 'center', name: 'ילדת הסנטר', level: 'dizengoff',
    look: 'בגדים שחורים, שיער צבוע ופרצוף חמוץ',
    perk: 'גלישה ארוכה ונמוכה יותר: עוברת שני מכשולים גבוהים בגלישה אחת',
    tagline: 'אני פה רק כי אין איפה לשבת',
    condition: 'עוברים את כל אתגרי הדקה ה-90 בלי פגיעה',
    progress: (s) => ({ have: LEVEL_CATALOG.filter((l) => s.levels[l.id]?.cleanChallenge).length, need: LEVEL_CATALOG.length }),
  },
  {
    id: 'hipster', name: 'ההיפסטר מפלורנטין', level: 'florentin',
    look: 'זקן מלא, פקעת שיער ומשקפיים עגולים',
    perk: 'סימן אזהרה על הרצפה לפני כל מכשול, והאזהרות מגיעות שנייה מוקדם יותר',
    tagline: 'המכשולים? מכיר אותם מהדמו',
    condition: 'מסיימים כל שלב בלי לאבד לב',
    progress: (s) => ({ have: LEVEL_CATALOG.filter((l) => s.levels[l.id]?.flawless).length, need: LEVEL_CATALOG.length }),
  },
];

export const characterById = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];

export function totalItems(save) {
  return Object.values(save.totals.items).reduce((a, b) => a + b, 0);
}
