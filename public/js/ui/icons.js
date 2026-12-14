import { h } from '../core/dom.js';

// Inline stroke icons (24x24, Lucide-style geometry). Lucide itself is not bundled: no package install available.
const P = {
  home: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  tasbih: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2',
  book: 'M2 5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15a2 2 0 0 0-2-2H2z M22 5a2 2 0 0 0-2-2h-6a2 2 0 0 0-2 2v15a2 2 0 0 1 2-2h8z',
  heart: 'M12 21s-7-4.6-9.3-9.2C1.2 8.6 3 5 6.5 5c2 0 3.600 1.100 5.500 3 1.900-1.900 3.500-3 5.500-3 3.500 0 5.300 3.600 3.800 6.800C19 16.400 12 21 12 21z',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M16 8l-2 6-6 2 2-6z',
  calendar: 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M16 2v4 M8 2v4 M3 10h18',
  tracker: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M8 12l3 3 5-6',
  audio: 'M3 14v-2a9 9 0 0 1 18 0v2 M3 14h3a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2z M21 14h-3a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h1a2 2 0 0 0 2-2z',
  moon: 'M21 12.800A9 9 0 1 1 11.200 3a7 7 0 0 0 9.800 9.800z',
  settings: 'M4 6h10 M18 6h2 M4 12h4 M12 12h8 M4 18h12 M16 4v4 M10 10v4 M18 16v4',
  grid: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  undo: 'M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3',
  reset: 'M3 12a9 9 0 1 0 3-6.700L3 8 M3 3v5h5',
  star: 'M12 2l3.100 6.300 6.900 1-5 4.900 1.200 6.900-6.200-3.300-6.200 3.300 1.200-6.900-5-4.900 6.900-1z',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  play: 'M6 4l14 8-14 8z', pause: 'M7 4h4v16H7z M13 4h4v16h-4z',
  left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M21 21l-4.300-4.300',
  pin: 'M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z M12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9z M13.700 21a2 2 0 0 1-3.400 0',
  download: 'M12 3v12 M7 10l5 5 5-5 M5 21h14',
  share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7 M16 6l-4-4-4 4 M12 2v13',
  check: 'M5 12l5 5 9-10', x: 'M6 6l12 12 M18 6L6 18', plus: 'M12 5v14 M5 12h14',
  trash: 'M4 7h16 M10 11v6 M14 11v6 M6 7l1 13h10l1-13 M9 7V4h6v3',
  volume: 'M11 5L6 9H3v6h3l5 4z M16 9a4 4 0 0 1 0 6 M19 6a8 8 0 0 1 0 12',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.400 1.400 M17.600 17.600L19 19 M5 19l1.400-1.400 M17.600 6.400L19 5',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',
  wifioff: 'M2 2l20 20 M5 12.500a10 10 0 0 1 5-2.700 M16.500 10.500A10 10 0 0 1 19 12.500 M8.500 16a5 5 0 0 1 7 0 M12 20h.01',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M4 21a8 8 0 0 1 16 0',
  repeat: 'M17 2l4 4-4 4 M3 11V9a3 3 0 0 1 3-3h15 M7 22l-4-4 4-4 M21 13v2a3 3 0 0 1-3 3H3',
  shield: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z',
  list: 'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01',
  edit: 'M4 20h4L19 9l-4-4L4 16z',
  history: 'M3 12a9 9 0 1 0 3-6.700L3 8 M3 3v5h5 M12 7v5l3 2',
  alert: 'M12 3l10 18H2z M12 10v5 M12 18h.01',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 11v6 M12 7h.01',
};

export function icon(name, { size = 20, label } = {}) {
  const svg = h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'icon', ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true', focusable: 'false' }), __svg: true });
  for (const d of (P[name] || P.info).split(' M').map((s, i) => (i ? 'M' + s : s))) svg.append(h('path', { d, __svg: true }));
  return svg;
}
