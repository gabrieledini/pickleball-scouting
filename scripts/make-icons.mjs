// Genera le icone PNG/SVG in icons/ senza dipendenze (encoder PNG con zlib di Node).
// Soggetto: racchetta bianca inclinata + pallina gialla su sfondo blu squadra A.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');
mkdirSync(OUT, { recursive: true });

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
export function encodePng(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Scena in coordinate di design 512x512, origine al centro. Contenuto entro raggio ~200 (safe zone maskable).
const BLUE1 = [47, 127, 216], BLUE2 = [31, 95, 174], WHITE = [255, 255, 255], FACE = [222, 236, 252];
const YELLOW = [232, 213, 42], HOLE = [138, 122, 11];
const ANG = 35 * Math.PI / 180;           // inclinazione racchetta (oraria)
const PADDLE_OFF = [-14, -8];             // spostamento della racchetta
const BALL = { x: 96, y: 98, r: 58, ring: 12 };
const HOLES = [[0, 0], [0.52, 0], [-0.52, 0], [0.26, 0.45], [-0.26, 0.45], [0.26, -0.45], [-0.26, -0.45]];
const HOLE_R = 0.15; // relativo al raggio palla

const sdBox = (x, y, hx, hy, r) => {
  const qx = Math.abs(x) - hx + r, qy = Math.abs(y) - hy + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};

// Colore del punto (design coords dx,dy dal centro) oppure null se fuori dalla forma (per bg: sempre pieno)
function shade(dx, dy, t) {
  const bg = BLUE1.map((c, i) => c + (BLUE2[i] - c) * t);
  // palla
  const bd = Math.hypot(dx - BALL.x, dy - BALL.y);
  if (bd <= BALL.r) {
    const hole = HOLES.some(([hx, hy]) => Math.hypot(dx - BALL.x - hx * BALL.r, dy - BALL.y - hy * BALL.r) <= HOLE_R * BALL.r);
    return hole ? HOLE : YELLOW;
  }
  if (bd <= BALL.r + BALL.ring) return BLUE2;
  // racchetta: coordinate locali (inverse rotation)
  const px = dx - PADDLE_OFF[0], py = dy - PADDLE_OFF[1];
  const lx = px * Math.cos(ANG) + py * Math.sin(ANG), ly = -px * Math.sin(ANG) + py * Math.cos(ANG);
  const face = sdBox(lx, ly + 45, 88, 104, 70);
  if (face <= 0) return face <= -16 ? FACE : WHITE;
  if (Math.abs(lx) <= 17 && ly >= 40 && ly <= 168) return WHITE; // impugnatura
  if (sdBox(lx, ly - 172, 26, 8, 6) <= 0) return WHITE;          // fondo manico
  return bg;
}

// scale: ingrandimento del contenuto; rounded: angoli arrotondati trasparenti (solo icone "any")
function render(size, { scale = 1 }) {
  const buf = Buffer.alloc(size * size * 4);
  const N = 4, k = 512 / size / scale;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, b = 0;
    for (let sy = 0; sy < N; sy++) for (let sx = 0; sx < N; sx++) {
      const ux = x + (sx + 0.5) / N, uy = y + (sy + 0.5) / N;
      const c = shade((ux - size / 2) * k, (uy - size / 2) * k, (ux + uy) / (2 * size));
      r += c[0]; g += c[1]; b += c[2];
    }
    const i = (y * size + x) * 4, n = N * N;
    buf[i] = Math.round(r / n); buf[i + 1] = Math.round(g / n); buf[i + 2] = Math.round(b / n); buf[i + 3] = 255;
  }
  return buf;
}

const files = {
  'icon-192.png': [192, 1.12],
  'icon-512.png': [512, 1.12],
  'icon-512-maskable.png': [512, 1],   // contenuto nel cerchio 80%, sfondo pieno ai bordi
  'apple-touch-icon.png': [180, 1.12],
  'favicon-32.png': [32, 1.3],
};
for (const [name, [s, scale]] of Object.entries(files)) writeFileSync(join(OUT, name), encodePng(s, s, render(s, { scale })));

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const deg = (ANG * 180 / Math.PI).toFixed(1);
writeFileSync(join(OUT, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${hex(BLUE1)}"/><stop offset="1" stop-color="${hex(BLUE2)}"/>
  </linearGradient></defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(${256 * 1} ${256 * 1}) scale(1.12) translate(0 0)">
    <g transform="translate(${PADDLE_OFF[0]} ${PADDLE_OFF[1]}) rotate(${deg})" fill="#fff">
      <rect x="-88" y="-149" width="176" height="208" rx="70"/>
      <rect x="-72" y="-133" width="144" height="176" rx="54" fill="${hex(FACE)}"/>
      <rect x="-17" y="40" width="34" height="128"/>
      <rect x="-26" y="164" width="52" height="16" rx="6"/>
    </g>
    <circle cx="${BALL.x}" cy="${BALL.y}" r="${BALL.r + BALL.ring}" fill="${hex(BLUE2)}"/>
    <circle cx="${BALL.x}" cy="${BALL.y}" r="${BALL.r}" fill="${hex(YELLOW)}"/>
    <g fill="${hex(HOLE)}">
${HOLES.map(([x, y]) => `      <circle cx="${(BALL.x + x * BALL.r).toFixed(1)}" cy="${(BALL.y + y * BALL.r).toFixed(1)}" r="${(HOLE_R * BALL.r).toFixed(1)}"/>`).join('\n')}
    </g>
  </g>
</svg>
`);
console.log('Icone generate in', OUT);
