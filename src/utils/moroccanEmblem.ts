export const MOROCCAN_MINISTRY_EMBLEM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 190" width="220" height="190">
  <defs>
    <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f6d365"/>
      <stop offset="50%" stop-color="#d4af37"/>
      <stop offset="100%" stop-color="#9e7610"/>
    </linearGradient>
    <linearGradient id="redGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#d92b2b"/>
      <stop offset="100%" stop-color="#9b111e"/>
    </linearGradient>
  </defs>

  <!-- Royal Crown -->
  <g transform="translate(110, 26)">
    <path d="M-28,12 L-34,-6 L-18,4 L0,-14 L18,4 L34,-6 L28,12 Z" fill="url(#goldGrad)" stroke="#7a5708" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="-29" y="12" width="58" height="7" rx="2.5" fill="url(#goldGrad)" stroke="#7a5708" stroke-width="1.5"/>
    <circle cx="0" cy="-16" r="3.5" fill="#d92b2b" stroke="#7a5708" stroke-width="1.2"/>
    <circle cx="-34" cy="-8" r="2.5" fill="#006233"/>
    <circle cx="34" cy="-8" r="2.5" fill="#006233"/>
    <circle cx="0" cy="15.5" r="2.2" fill="#006233"/>
  </g>

  <!-- Laurel / Olive Wreath Support -->
  <g fill="none" stroke="url(#goldGrad)" stroke-width="4" stroke-linecap="round">
    <path d="M52,66 C34,92 40,132 76,154"/>
    <path d="M168,66 C186,92 180,132 144,154"/>
  </g>
  <g fill="#d4af37" stroke="#7a5708" stroke-width="0.9">
    <ellipse cx="44" cy="84" rx="7" ry="3.5" transform="rotate(-30 44 84)"/>
    <ellipse cx="40" cy="102" rx="7" ry="3.5" transform="rotate(-12 40 102)"/>
    <ellipse cx="44" cy="120" rx="7" ry="3.5" transform="rotate(14 44 120)"/>
    <ellipse cx="55" cy="136" rx="7" ry="3.5" transform="rotate(34 55 136)"/>
    <ellipse cx="176" cy="84" rx="7" ry="3.5" transform="rotate(30 176 84)"/>
    <ellipse cx="180" cy="102" rx="7" ry="3.5" transform="rotate(12 180 102)"/>
    <ellipse cx="176" cy="120" rx="7" ry="3.5" transform="rotate(-14 176 120)"/>
    <ellipse cx="165" cy="136" rx="7" ry="3.5" transform="rotate(-34 165 136)"/>
  </g>

  <!-- Central Escutcheon Shield -->
  <path d="M68,52 L152,52 L152,102 C152,130 110,152 110,152 C110,152 68,130 68,102 Z" fill="url(#redGrad)" stroke="url(#goldGrad)" stroke-width="4.5" stroke-linejoin="round"/>

  <!-- Rising Golden Sun Rays in upper shield -->
  <path d="M72,82 Q110,64 148,82 L148,56 L72,56 Z" fill="#1b4d3e" opacity="0.24"/>
  <path d="M84,82 A26,26 0 0,1 136,82 Z" fill="#f6d365" opacity="0.92"/>
  <g stroke="#f6d365" stroke-width="2" stroke-linecap="round">
    <line x1="110" y1="53" x2="110" y2="61"/>
    <line x1="91" y1="59" x2="96" y2="66"/>
    <line x1="129" y1="59" x2="124" y2="66"/>
  </g>

  <!-- Green Moroccan Pentagram Star -->
  <polygon
    points="110,76 116,95 136,95 120,107 126,126 110,114 94,126 100,107 84,95 104,95"
    fill="none"
    stroke="#008444"
    stroke-width="4.8"
    stroke-linejoin="round"
  />
  <polygon
    points="110,76 116,95 136,95 120,107 126,126 110,114 94,126 100,107 84,95 104,95"
    fill="none"
    stroke="#f6d365"
    stroke-width="1.2"
    stroke-linejoin="round"
  />

  <!-- Ribbon Banner -->
  <path d="M58,150 Q110,168 162,150 L156,166 Q110,182 64,166 Z" fill="url(#goldGrad)" stroke="#7a5708" stroke-width="1.5"/>
  <text x="110" y="164" text-anchor="middle" font-family="Cairo, Arial, sans-serif" font-size="11" font-weight="800" fill="#422006">المملكة المغربية</text>
</svg>`;

export const MOROCCAN_MINISTRY_EMBLEM_DATA_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  MOROCCAN_MINISTRY_EMBLEM_SVG
)}`;

export function getEmblemPngBase64(customLogoDataUrl?: string): Promise<string> {
  return new Promise((resolve) => {
    const src = customLogoDataUrl || MOROCCAN_MINISTRY_EMBLEM_DATA_URL;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = 220;
        const h = 180;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('');
          return;
        }
        ctx.clearRect(0, 0, w, h);
        const scale = Math.min((w - 12) / (img.width || w), (h - 12) / (img.height || h));
        const dw = (img.width || w) * scale;
        const dh = (img.height || h) * scale;
        const dx = (w - dw) / 2;
        const dy = (h - dh) / 2;
        ctx.drawImage(img, dx, dy, dw, dh);
        const dataUrl = canvas.toDataURL('image/png');
        resolve(dataUrl.replace(/^data:image\/png;base64,/, ''));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = src;
  });
}
