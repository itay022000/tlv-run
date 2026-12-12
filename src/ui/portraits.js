// דיוקנאות פשוטים של 7 הדמויות (SVG מקורי, צויר לפרויקט), לפי פרק "דמויות" באפיון:
// לכל דמות 2–3 פרטים מזהים. דמות נעולה מוצגת כצללית (CSS).
// תואמים למודלים התלת-ממדיים (src/art/runner.js).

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

  // המצילה: גופייה אדומה, מצחייה לבנה, קוקו ארוך, משרוקית
  lifeguard: () => `
    <path d="M58 24 Q80 30 74 64 Q70 52 62 40 Z" fill="#5A2E16" ${S}/>
    ${body('#C68A5E')}
    <path d="M32 104 V84 Q34 76 40 74 Q50 84 60 74 Q66 76 68 84 V104 Z" fill="#E63946" ${S}/>
    <path d="M42 72 L50 88 L58 72" fill="none" stroke="#FFC93C" stroke-width="2.4"/>
    <rect x="45" y="86" width="10" height="6" rx="3" fill="#FFC93C" ${S} stroke-width="2.2"/>
    ${neck('#C68A5E')}${head('#C68A5E')}
    <path d="M31 41 Q31 24 50 24 Q69 24 69 41 Q60 33 50 34 Q40 33 31 41 Z" fill="#5A2E16" ${S}/>
    <path d="M30 31 Q50 24 70 31 V36 H30 Z" fill="#FFFFFF" ${S} stroke-width="2.4"/>
    <path d="M28 35 H72 Q76 36 72 39 H28 Q24 36 28 35 Z" fill="#FFFFFF" ${S} stroke-width="2.4"/>
    <path d="M40 40 L44 41 M60 40 L56 41" ${S} stroke-width="2"/>
    ${eyes(44)}<path d="M44 50 Q50 55 56 50" fill="none" stroke="#C0404A" stroke-width="2.6" stroke-linecap="round"/>`,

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

  // הסבתא: שיער אפור בפקעת, משקפיים עגולים, קרדיגן ורוד מעל חולצה לבנה, לחיים ורודות
  grandma: () => `
    ${body('#F4EFE6')}
    <path d="M12 104 C12 78 30 69 44 69 L46 104 Z M88 104 C88 78 70 69 56 69 L54 104 Z" fill="#E8A0A8" ${S}/>
    ${neck('#D2A07C')}
    <circle cx="50" cy="22" r="8" fill="#D8D8D8" ${S}/>
    ${head('#D2A07C')}
    <path d="M31 40 Q30 22 50 22 Q70 22 69 40 Q62 30 50 31 Q38 30 31 40 Z" fill="#D8D8D8" ${S}/>
    <circle cx="35" cy="49" r="3.6" fill="#E88A8A" opacity="0.8"/><circle cx="65" cy="49" r="3.6" fill="#E88A8A" opacity="0.8"/>
    <circle cx="43" cy="43" r="5.5" fill="none" ${S} stroke-width="2.2"/><circle cx="57" cy="43" r="5.5" fill="none" ${S} stroke-width="2.2"/>
    <path d="M48.5 43 H51.5" ${S} stroke-width="2"/>
    ${eyes()}${smile}`,

  // ילדת הסנטר: בגדים שחורים, שיער שחור ארוך וחלק עם קצוות סגולים ופוני, פרצוף חמוץ
  center: () => `
    <path d="M28 70 Q24 28 50 22 Q76 28 72 70 Z" fill="#1B1B22" ${S}/>
    <path d="M27 62 Q26 70 29 74 H39 V62 Z M73 62 Q74 70 71 74 H61 V62 Z" fill="#D45CF0" ${S} stroke-width="2.4"/>
    ${body('#16181F')}
    ${neck('#F0C6A0')}${head('#F0C6A0')}
    <path d="M31 44 Q30 22 50 22 Q70 22 69 40 Q60 30 52 33 Q42 36 36 44 Q34 40 31 44 Z" fill="#1B1B22" ${S}/>
    <path d="M38 39 L46 41 M62 39 L54 41" ${S} stroke-width="2.4"/>
    <circle cx="43" cy="45" r="2.2" fill="${INK}"/><circle cx="57" cy="45" r="2.2" fill="${INK}"/>
    <path d="M44 54 Q50 49.5 56 54" fill="none" ${S} stroke-width="2.4"/>`,

  // ההיפסטר: פקעת שיער, זקן מלא, משקפיים עגולים, חולצת טי זיתית וקעקועים
  hipster: () => `
    ${body('#D9A27A')}
    <path d="M24 104 V84 Q28 74 38 71 Q50 76 62 71 Q72 74 76 84 V104 Z" fill="#6B7A3A" ${S}/>
    <path d="M18 92 L24 90 M17 98 L23 96" stroke="#2E3A5A" stroke-width="3"/>
    <path d="M82 92 L76 90 M83 98 L77 96" stroke="#2E3A5A" stroke-width="3"/>
    ${neck('#D9A27A')}
    <circle cx="50" cy="18" r="7" fill="#3A2616" ${S}/>
    ${head('#D9A27A')}
    <path d="M31 38 Q31 22 50 22 Q69 22 69 38 Q60 30 50 30 Q40 30 31 38 Z" fill="#3A2616" ${S}/>
    <path d="M32 44 Q30 70 50 72 Q70 70 68 44 Q64 54 50 54 Q36 54 32 44 Z" fill="#3A2616" ${S}/>
    <circle cx="42" cy="43" r="6" fill="none" ${S} stroke-width="2.6"/><circle cx="58" cy="43" r="6" fill="none" ${S} stroke-width="2.6"/>
    <path d="M48 43 H52" ${S} stroke-width="2.2"/>
    <circle cx="42" cy="43.5" r="1.8" fill="${INK}"/><circle cx="58" cy="43.5" r="1.8" fill="${INK}"/>`,
};

export function portraitSvg(id) {
  const draw = PORTRAITS[id] || PORTRAITS.runner;
  return `<svg viewBox="0 0 100 104" aria-hidden="true">${draw()}</svg>`;
}
