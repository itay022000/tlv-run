import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

// מצרף לגרסה המתפרסמת את הודעות הרישיון של הספריות (חובה לפי רישיון MIT)
function licenseNotice() {
  return {
    name: 'license-notice',
    generateBundle() {
      const three = readFileSync('node_modules/three/LICENSE', 'utf8');
      const vite = readFileSync('node_modules/vite/LICENSE.md', 'utf8').split('\n# Licenses of bundled dependencies')[0];
      this.emitFile({
        type: 'asset',
        fileName: 'licenses.txt',
        source:
          'TLV RUN uses the following open-source libraries.\n\n' +
          '=== three.js (MIT) ===\n' + three + '\n\n' +
          '=== Vite (MIT), build tool; small runtime helpers may be included ===\n' + vite + '\n',
      });
    },
  };
}

export default defineConfig({
  // נתיב יחסי: עובד גם בעמוד פרטי ב-Claude וגם ב-GitHub Pages בהשקה
  base: './',
  plugins: [licenseNotice()],
  build: { target: 'es2020', chunkSizeWarningLimit: 1200 },
});
