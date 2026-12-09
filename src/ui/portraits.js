// דיוקנאות פשוטים של 7 הדמויות (SVG מקורי, צויר לפרויקט), לפי פרק "דמויות" באפיון:
// לכל דמות 2–3 פרטים מזהים. דמות נעולה מוצגת כצללית (CSS).
// המודלים התלת-ממדיים והמראה הסופי ייבנו בשלב בנייה 11.

const INK = '#1B2333';
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

const body = (fill, extra = '') => `<path d="M12 104 C12 78 30 69 50 69 C70 69 88 78 88 104 Z" fill="${fill}" ${S}/>${extra}`;
const neck = (skin) => `<path d="M42 58 H58 V72 Q50 77 42 72 Z" fill="${skin}" ${S}/>`;
const head = (skin) => `<circle cx="50" cy="42" r="19" fill="${skin}" ${S}/>`;
const eyes = (y = 43) => `<circle cx="43" cy="${y}" r="2.2" fill="${INK}"/><circle cx="57" cy="${y}" r="2.2" fill="${INK}"/>`;
const smile = `<path d="M44 50 Q50 55 56 50" fill="none" ${S} stroke-width="2.4"/>`;
const flat = `<path d="M45 51 H55" fill="none" ${S} stroke-width="2.4"/>`;
const frown = `<path d="M44 53 Q50 48.5 56 53" fill="none" ${S} stroke-width="2.4"/>`;

const PORTRAITS = {
  // הרץ: גופייה כתומה (רואים כתפיים), שיער קצר כהה, חיוך
  runner: () => `
    ${body('#D9A27A')}
    <path d="M28 104 V82 Q32 74 38 72 Q50 80 62 72 Q68 74 72 82 V104 Z" fill="#FF6B35" ${S}/>
    ${neck('#D9A27A')}${head('#D9A27A')}
    <path d="M31 40 Q30 21 50 21 Q70 21 69 40 Q63 30 50 31 Q38 30 31 40 Z" fill="#2B2118" ${S}/>
    ${eyes()}${smile}`,

  // המצילה: חולצת "מציל" אדומה, משרוקית על שרוך, שיער אסוף
  lifeguard: () => `
    ${body('#E63946')}
    <path d="M40 72 L50 92 L60 72" fill="none" stroke="#FFF4E2" stroke-width="2.4"/>
    <rect x="45" y="90" width="12" height="7" rx="3" fill="#FFC93C" ${S} stroke-width="2.4"/>
    <text x="35" y="86" font-size="9" font-weight="900" fill="#FFF4E2" font-family="system-ui, sans-serif">מציל</text>
    ${neck('#C98E66')}
    <circle cx="50" cy="20" r="8" fill="#7A4A2A" ${S}/>
    ${head('#C98E66')}
    <path d="M31 41 Q31 22 50 22 Q69 22 69 41 Q60 32 50 33 Q40 32 31 41 Z" fill="#7A4A2A" ${S}/>
    ${eyes()}${smile}`,

  // ההייטקיסט: קפוצ'ון אפור עם כובע מאחור, כוס קפה ביד
  hitech: () => `
    <path d="M24 60 Q22 24 50 22 Q78 24 76 60 Z" fill="#6B7480" ${S}/>
    ${body('#7D8794')}
    <path d="M42 74 V92 M58 74 V92" stroke="#FFF4E2" stroke-width="2.4"/>
    ${neck('#E0B48F')}${head('#E0B48F')}
    <path d="M32 38 Q34 25 50 25 Q66 25 68 38 Q60 31 50 32 Q40 31 32 38 Z" fill="#3A2B20" ${S}/>
    ${eyes()}${flat}
    <path d="M68 80 H82 L80 100 H70 Z" fill="#FFF4E2" ${S}/>
    <path d="M68 86 H82" stroke="#12A4B4" stroke-width="3"/>`,

  // מוכר הפשפשים: כובע קסקט, אפוד, משקפיים על קצה האף
  flea: () => `
    ${body('#F2E6CF')}
    <path d="M24 104 V82 Q30 74 40 71 L46 104 Z M76 104 V82 Q70 74 60 71 L54 104 Z" fill="#5B4A3A" ${S}/>
    ${neck('#D9A27A')}${head('#D9A27A')}
    <path d="M30 34 Q32 18 52 19 Q70 20 70 32 Z" fill="#8A6A4A" ${S}/>
    <path d="M28 34 H70 Q74 34 72 37 H30 Q26 37 28 34 Z" fill="#6E5236" ${S} stroke-width="2.4"/>
    <circle cx="43" cy="42" r="2.2" fill="${INK}"/><circle cx="57" cy="42" r="2.2" fill="${INK}"/>
    <rect x="38" y="46" width="9" height="6" rx="2" fill="none" ${S} stroke-width="2"/>
    <rect x="53" y="46" width="9" height="6" rx="2" fill="none" ${S} stroke-width="2"/>
    <path d="M47 49 H53" ${S} stroke-width="2"/>
    <path d="M45 56 Q50 59 55 56" fill="none" ${S} stroke-width="2.2"/>`,

  // הסבתא: מטפחת, שמלה פרחונית
  grandma: () => `
    ${body('#12A4B4')}
    <circle cx="32" cy="88" r="3.5" fill="#FFC93C"/><circle cx="50" cy="96" r="3.5" fill="#FF6B35"/>
    <circle cx="68" cy="86" r="3.5" fill="#FFF4E2"/><circle cx="42" cy="80" r="3" fill="#FFF4E2"/>
    <circle cx="60" cy="100" r="3" fill="#FFC93C"/>
    ${neck('#E8BE98')}
    <path d="M28 46 Q26 18 50 18 Q74 18 72 46 L66 62 H34 Z" fill="#E63946" ${S}/>
    ${head('#E8BE98')}
    <path d="M30 40 Q30 20 50 20 Q70 20 70 40 Q62 28 50 28 Q38 28 30 40 Z" fill="#E63946" ${S}/>
    <circle cx="40" cy="27" r="2" fill="#FFF4E2"/><circle cx="56" cy="25" r="2" fill="#FFF4E2"/>
    ${eyes()}${smile}`,

  // ילדת הסנטר: בגדים שחורים, שיער צבוע, פרצוף חמוץ
  center: () => `
    ${body('#262A33')}
    ${neck('#E8C4A6')}
    <path d="M28 66 Q24 30 50 22 Q76 30 72 66 Z" fill="#B04ADB" ${S}/>
    ${head('#E8C4A6')}
    <path d="M31 42 Q30 22 50 22 Q70 22 69 42 Q62 30 46 32 Q36 33 31 42 Z" fill="#B04ADB" ${S}/>
    <path d="M38 38 L46 40 M62 38 L54 40" ${S} stroke-width="2.4"/>
    <circle cx="43" cy="44" r="2.2" fill="${INK}"/><circle cx="57" cy="44" r="2.2" fill="${INK}"/>
    ${frown}`,

  // ההיפסטר: זקן, כובע גרב, משקפיים עבים
  hipster: () => `
    ${body('#3F6B4E')}
    ${neck('#D9A27A')}${head('#D9A27A')}
    <path d="M32 44 Q32 66 50 67 Q68 66 68 44 Q64 54 50 54 Q36 54 32 44 Z" fill="#5A3A22" ${S}/>
    <path d="M30 36 Q29 14 50 14 Q71 14 70 36 Z" fill="#FFC93C" ${S}/>
    <path d="M29 33 H71 V39 H29 Z" fill="#E0A82A" ${S} stroke-width="2.4"/>
    <rect x="35" y="40" width="12" height="9" rx="2.5" fill="none" ${S} stroke-width="3.2"/>
    <rect x="53" y="40" width="12" height="9" rx="2.5" fill="none" ${S} stroke-width="3.2"/>
    <path d="M47 44 H53" ${S} stroke-width="2.4"/>
    <circle cx="41" cy="44.5" r="1.8" fill="${INK}"/><circle cx="59" cy="44.5" r="1.8" fill="${INK}"/>`,
};

export function portraitSvg(id) {
  const draw = PORTRAITS[id] || PORTRAITS.runner;
  return `<svg viewBox="0 0 100 104" aria-hidden="true">${draw()}</svg>`;
}
