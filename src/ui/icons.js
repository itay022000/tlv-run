// אייקונים ולוגו: כולם צורות SVG מקוריות שצוירו לפרויקט (בלי גופנים ובלי אימוג'י).

export const heartSvg = `<svg class="heart" viewBox="0 0 28 26" aria-hidden="true">
  <path d="M14 24.5 C5 18 1.5 13.5 1.5 8.2 C1.5 4.4 4.4 1.5 8 1.5 C10.6 1.5 12.6 2.9 14 5 C15.4 2.9 17.4 1.5 20 1.5 C23.6 1.5 26.5 4.4 26.5 8.2 C26.5 13.5 23 18 14 24.5 Z"
    fill="#E63946" stroke="#1B2333" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M6.5 6.5 C7.5 5.2 9 4.8 10.2 5.2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.7"/>
</svg>`;

export const iceCreamSvg = `<svg viewBox="0 0 24 28" aria-hidden="true">
  <path d="M6 12 L12 26.5 L18 12 Z" fill="#E2A65C" stroke="#1B2333" stroke-width="2" stroke-linejoin="round"/>
  <path d="M9 13.5 L15 19 M15 13.5 L10.3 18" stroke="#B97E3A" stroke-width="1.3"/>
  <circle cx="12" cy="9" r="6.5" fill="#FF9EB5" stroke="#1B2333" stroke-width="2"/>
  <circle cx="13.5" cy="3.4" r="2" fill="#E63946" stroke="#1B2333" stroke-width="1.5"/>
</svg>`;

export const pauseSvg = `<svg viewBox="0 0 22 22" aria-hidden="true">
  <rect x="3.5" y="2.5" width="5" height="17" rx="1.6" fill="#FFF4E2" stroke="#1B2333" stroke-width="1.5"/>
  <rect x="13.5" y="2.5" width="5" height="17" rx="1.6" fill="#FFF4E2" stroke="#1B2333" stroke-width="1.5"/>
</svg>`;

export const phoneSvg = `<svg viewBox="0 0 120 120" aria-hidden="true">
  <rect x="38" y="14" width="44" height="92" rx="9" fill="#FFF4E2" stroke="#FF6B35" stroke-width="5"/>
  <rect x="45" y="24" width="30" height="66" rx="3" fill="#12A4B4"/>
  <circle cx="60" cy="97" r="3.5" fill="#FF6B35"/>
</svg>`;

// סמלי הבונוסים (לתצוגה בזמן ריצה)
export const bonusSvgs = {
  shield: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 3 L27 7.5 V15 C27 22 22 27 16 29.5 C10 27 5 22 5 15 V7.5 Z" fill="#12A4B4" stroke="#1B2333" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16 7 V25 M10 14 H22" stroke="#FFF4E2" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  skate: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M3 13 Q4 18 8 18 H24 Q28 18 29 13" fill="none" stroke="#1B2333" stroke-width="6" stroke-linecap="round"/>
    <path d="M3 13 Q4 18 8 18 H24 Q28 18 29 13" fill="none" stroke="#FF6B35" stroke-width="3" stroke-linecap="round"/>
    <circle cx="10" cy="23" r="3.2" fill="#FFF4E2" stroke="#1B2333" stroke-width="2"/>
    <circle cx="22" cy="23" r="3.2" fill="#FFF4E2" stroke="#1B2333" stroke-width="2"/>
  </svg>`,
  magnet: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M6 5 H13 V16 A3 3 0 0 0 19 16 V5 H26 V16 A10 10 0 0 1 6 16 Z" fill="#E63946" stroke="#1B2333" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="6" y="5" width="7" height="5" fill="#DDE3E8" stroke="#1B2333" stroke-width="2"/>
    <rect x="19" y="5" width="7" height="5" fill="#DDE3E8" stroke="#1B2333" stroke-width="2"/>
  </svg>`,
};

export function starSvg(filled) {
  return `<svg class="star ${filled ? 'on' : 'off'}" viewBox="0 0 40 38" aria-hidden="true">
    <path d="M20 2.5 L25.2 13.4 L37 14.8 L28.3 22.9 L30.6 34.6 L20 28.8 L9.4 34.6 L11.7 22.9 L3 14.8 L14.8 13.4 Z"
      fill="${filled ? '#FFC93C' : '#3A4556'}" stroke="#1B2333" stroke-width="2.6" stroke-linejoin="round"/>
    ${filled ? '<path d="M14 15 L17 14.5" stroke="#FFF4E2" stroke-width="2" stroke-linecap="round"/>' : ''}
  </svg>`;
}

// לוגו זמני: TLV מעל RUN, אותיות עבות ונטויות שצוירו כצורות (לא גופן). העיצוב הסופי בשלב 3.
const LETTERS = {
  T: 'M0 0 H3 V1 H2 V5 H1 V1 H0 Z',
  L: 'M0 0 H1 V4 H3 V5 H0 Z',
  V: 'M0 0 H1 L1.5 3.3 L2 0 H3 L2.05 5 H0.95 Z',
  R: 'M0 0 H2.3 Q3 0 3 0.8 V2 Q3 2.6 2.4 2.85 L3 5 H1.95 L1.45 3 H1 V5 H0 Z M1 1 V2 H2 V1 Z',
  U: 'M0 0 H1 V4 H2 V0 H3 V4.3 Q3 5 2.3 5 H0.7 Q0 5 0 4.3 Z',
  N: 'M0 0 H1 L2 2.7 V0 H3 V5 H2 L1 2.3 V5 H0 Z',
};

function word(text, y, fill) {
  return [...text].map((ch, i) =>
    `<path fill-rule="evenodd" d="${LETTERS[ch]}" transform="translate(${i * 3.4} ${y})" fill="${fill}"/>`).join('');
}

export function logoSvg() {
  const body = word('TLV', 0, '#FFFFFF') + word('RUN', 5.8, '#FF6B35');
  return `<svg class="logo" viewBox="-0.4 -0.6 13.4 12.4" role="img" aria-label="TLV RUN">
    <g transform="skewX(-10) translate(1.4 0)">
      <g transform="translate(0.28 0.32)" fill="#1B2333">${word('TLV', 0, '#1B2333') + word('RUN', 5.8, '#1B2333')}</g>
      <g stroke="#1B2333" stroke-width="0.32" stroke-linejoin="round" paint-order="stroke">${body}</g>
    </g>
  </svg>`;
}
