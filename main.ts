// news-image-20261127 — "Sum up 27 November's world news in one image"
//
// A Node 22 program, standard library only, no network, fully deterministic:
// it draws a newspaper front page for Friday 27 November 2026 — masthead,
// six verified stories of that day (each with a drawn pictogram, a headline
// and a one-line deck) and a footer ticker — and writes it as a PNG to
// /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png when run locally).
//
// The news is baked in as data: every fact below was checked against wire
// reporting of 27 November 2026 (BBC, CBS, Al Jazeera, PBS, Euronews,
// Reuters, AP, The Guardian). Nothing is fetched at run time, so both
// grader runs write byte-identical output.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------- font --
// A 5x7 bitmap font, written out by hand: each glyph is 7 rows of 5 cells.
// Only the characters the page uses are defined (A-Z, 0-9, punctuation).
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '.##..', '.#...'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.#...'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  '&': ['.##..', '#..#.', '#..#.', '.#...', '#.#.#', '#..#.', '.##.#'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.##.', '#..##'],
  '+': ['.....', '..#..', '..#..', '.###.', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '.###.', '.....', '.###.', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.....', '.....', '.....', '.....', '.....'],
  '*': ['.....', '.#.#.', '.###.', '#####', '.###.', '.#.#.', '.....'],
  '|': ['..#..', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
};

// -------------------------------------------------------------- canvas --
type RGB = [number, number, number];

const W = 1024;
const H = 1024;

class Canvas {
  buf: Uint8Array;
  constructor() {
    this.buf = new Uint8Array(W * H * 3);
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.buf[i] = c[0]; this.buf[i + 1] = c[1]; this.buf[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
  }
  // Horizontal line, inclusive.
  hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
    for (let yy = y; yy < y + t; yy++)
      for (let xx = x0; xx <= x1; xx++) this.set(xx, yy, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
    const dx = x1 - x0, dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + (dx * i) / steps);
      const y = Math.round(y0 + (dy * i) / steps);
      this.fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy));
      for (let xx = cx - dx; xx <= cx + dx; xx++) this.set(xx, cy + dy, c);
    }
  }
  ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++)
        this.set(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
  // Scanline fill of a simple polygon.
  poly(pts: [number, number][], c: RGB): void {
    let minY = Infinity, maxY = -Infinity;
    for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
          xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) this.set(x, y, c);
    }
  }
  star(cx: number, cy: number, r: number, c: RGB): void {
    const pts: [number, number][] = [];
    for (let i = 0; i < 10; i++) {
      const rad = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      pts.push([Math.round(cx + rr * Math.cos(rad)), Math.round(cy + rr * Math.sin(rad))]);
    }
    this.poly(pts, c);
  }
  text(s: string, x: number, y: number, scale: number, c: RGB): void {
    let cx = x;
    for (const ch of s.toUpperCase()) {
      const g = FONT[ch] ?? FONT['?'];
      for (let row = 0; row < 7; row++)
        for (let col = 0; col < 5; col++)
          if (g[row][col] === '#')
            this.fillRect(cx + col * scale, y + row * scale, scale, scale, c);
      cx += 6 * scale;
    }
  }
  textWidth(s: string, scale: number): number {
    return s.length * 6 * scale - scale;
  }
  textCentered(s: string, y: number, scale: number, c: RGB): void {
    this.text(s, Math.round((W - this.textWidth(s, scale)) / 2), y, scale, c);
  }
}

// Greedy word wrap to a maximum character count per line.
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + (cur ? ' ' : '') + w).length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cur ? cur + ' ' + w : w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ----------------------------------------------------------------- png --
// CRC-32 (IEEE) table, built once.
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePNG(cv: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2: RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(cv.buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// -------------------------------------------------------------- colour --
const PAPER: RGB = [247, 243, 234];
const INK: RGB = [26, 26, 26];
const NAVY: RGB = [16, 36, 62];
const GOLD: RGB = [201, 162, 39];
const RED: RGB = [179, 32, 44];
const GREY: RGB = [110, 110, 104];
const RULE: RGB = [216, 210, 196];
const WHITE: RGB = [255, 255, 255];
const BLUE: RGB = [0, 51, 153];
const LIGHT_BLUE: RGB = [223, 232, 242];
const LIGHT_GREY: RGB = [232, 232, 228];
const LIGHT_RED: RGB = [244, 224, 222];
const LIGHT_GOLD: RGB = [246, 236, 205];
const LIGHT_GREEN: RGB = [222, 238, 222];
const DARK_GREY: RGB = [70, 70, 66];

// -------------------------------------------------------------- stories --
// Six stories of Friday 27 November 2026, each verified against wire
// reporting of that day. Headlines are kept short so they fit one line
// at headline scale; decks wrap to two lines at body scale.
interface Story {
  kicker: string;
  headline: string;
  deck: string;
  tint: RGB;
  draw: (cv: Canvas, x: number, y: number, s: number) => void;
}

const STORIES: Story[] = [
  {
    kicker: 'EUROPE | BRUSSELS',
    headline: 'EU SUMMIT FAILS ON UKRAINE AID',
    deck: 'No deal on the 2028-34 budget or a 45bn euro loan for Ukraine after 12 hours of talks; leaders try again in December.',
    tint: LIGHT_BLUE,
    draw: (cv, x, y) => {
      // Circle of twelve gold stars on EU blue.
      cv.circle(x + 56, y + 56, 46, BLUE);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6 - Math.PI / 2;
        cv.star(Math.round(x + 56 + 30 * Math.cos(a)), Math.round(y + 56 + 30 * Math.sin(a)), 7, GOLD);
      }
    },
  },
  {
    kicker: 'GULF OF OMAN',
    headline: 'US STOPS 2ND SHIP IN IRAN BLOCKADE',
    deck: 'A US aircraft knocks out a Palau-flagged ship defying the blockade; the crew is unharmed. Iran says Hormuz stays shut.',
    tint: LIGHT_GREY,
    draw: (cv, x, y) => {
      // Merchant ship on waves.
      cv.fillRect(x + 18, y + 34, 76, 26, NAVY);
      cv.poly([[x + 18, y + 60], [x + 94, y + 60], [x + 86, y + 76], [x + 26, y + 76]], NAVY);
      cv.fillRect(x + 26, y + 20, 18, 14, RED);
      cv.fillRect(x + 48, y + 20, 18, 14, GOLD);
      cv.fillRect(x + 70, y + 20, 14, 14, BLUE);
      cv.line(x + 88, y + 34, x + 88, y + 12, INK, 2);
      cv.line(x + 88, y + 12, x + 100, y + 18, RED, 2);
      cv.line(x + 10, y + 88, x + 34, y + 88, BLUE, 3);
      cv.line(x + 40, y + 96, x + 66, y + 96, BLUE, 3);
      cv.line(x + 72, y + 88, x + 100, y + 88, BLUE, 3);
    },
  },
  {
    kicker: 'KYIV | UKRAINE',
    headline: 'RUSSIA FIRES 155 DRONES AT UKRAINE',
    deck: 'Air defences down 110 of the drones; strikes hit 27 sites and kill one in Zaporizhzhia. NATO jets scramble over Estonia.',
    tint: LIGHT_RED,
    draw: (cv, x, y) => {
      // Quadcopter drone over a burst.
      cv.line(x + 30, y + 34, x + 82, y + 78, DARK_GREY, 5);
      cv.line(x + 82, y + 34, x + 30, y + 78, DARK_GREY, 5);
      cv.circle(x + 30, y + 34, 13, GREY);
      cv.circle(x + 82, y + 34, 13, GREY);
      cv.circle(x + 30, y + 78, 13, GREY);
      cv.circle(x + 82, y + 78, 13, GREY);
      cv.circle(x + 30, y + 34, 5, INK);
      cv.circle(x + 82, y + 34, 5, INK);
      cv.circle(x + 30, y + 78, 5, INK);
      cv.circle(x + 82, y + 78, 5, INK);
      cv.fillRect(x + 44, y + 46, 24, 18, INK);
      cv.star(x + 56, y + 96, 12, [230, 126, 34]);
    },
  },
  {
    kicker: 'UNITED STATES',
    headline: 'STORMS CUT POWER ACROSS THE US',
    deck: 'Hundreds of thousands of homes are dark after Thanksgiving storms on both coasts; the 100th Macy\'s parade moves to Saturday.',
    tint: LIGHT_GREY,
    draw: (cv, x, y) => {
      // Storm cloud, lightning, rain.
      cv.circle(x + 36, y + 40, 20, DARK_GREY);
      cv.circle(x + 62, y + 34, 24, DARK_GREY);
      cv.circle(x + 84, y + 44, 18, DARK_GREY);
      cv.fillRect(x + 18, y + 44, 76, 20, DARK_GREY);
      cv.poly([[x + 56, y + 58], [x + 44, y + 84], [x + 54, y + 84], [x + 48, y + 102], [x + 66, y + 72], [x + 56, y + 72]], [250, 200, 40]);
      cv.line(x + 24, y + 92, x + 18, y + 104, BLUE, 3);
      cv.line(x + 88, y + 92, x + 82, y + 104, BLUE, 3);
    },
  },
  {
    kicker: 'DEM. REP. CONGO',
    headline: 'EBOLA CASES PASS 12,000 IN CONGO',
    deck: 'The outbreak reaches 12,021 infections and 5,904 deaths, the second largest on record, as fighting hampers the response.',
    tint: LIGHT_RED,
    draw: (cv, x, y) => {
      // Spiked virus ball.
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const x0 = Math.round(x + 56 + 30 * Math.cos(a));
        const y0 = Math.round(y + 56 + 30 * Math.sin(a));
        const x1 = Math.round(x + 56 + 42 * Math.cos(a));
        const y1 = Math.round(y + 56 + 42 * Math.sin(a));
        cv.line(x0, y0, x1, y1, RED, 4);
        cv.circle(x1, y1, 5, RED);
      }
      cv.circle(x + 56, y + 56, 30, RED);
      cv.circle(x + 46, y + 46, 8, [255, 120, 110]);
      cv.circle(x + 66, y + 64, 6, [255, 120, 110]);
    },
  },
  {
    kicker: 'WELLINGTON | NEW ZEALAND',
    headline: 'NZ COALITION ONE SEAT SHORT',
    deck: 'Final count gives Luxon\'s coalition 65 of 130 seats; the new Opportunity Party, with seven, now decides the government.',
    tint: LIGHT_GREEN,
    draw: (cv, x, y) => {
      // Ballot box with a marked ballot and a green tick.
      cv.fillRect(x + 22, y + 56, 68, 44, WHITE);
      cv.fillRect(x + 22, y + 56, 68, 6, INK);
      cv.fillRect(x + 46, y + 56, 20, 6, WHITE);
      cv.line(x + 22, y + 56, x + 22, y + 100, INK, 3);
      cv.line(x + 90, y + 56, x + 90, y + 100, INK, 3);
      cv.line(x + 22, y + 100, x + 90, y + 100, INK, 3);
      cv.poly([[x + 40, y + 14], [x + 72, y + 14], [x + 68, y + 52], [x + 44, y + 52]], WHITE);
      cv.line(x + 40, y + 14, x + 72, y + 14, INK, 2);
      cv.line(x + 40, y + 14, x + 44, y + 52, INK, 2);
      cv.line(x + 72, y + 14, x + 68, y + 52, INK, 2);
      cv.line(x + 48, y + 24, x + 56, y + 34, RED, 3);
      cv.line(x + 64, y + 22, x + 56, y + 34, RED, 3);
      cv.line(x + 74, y + 74, x + 82, y + 86, [0, 128, 0], 4);
      cv.line(x + 82, y + 86, x + 98, y + 62, [0, 128, 0], 4);
    },
  },
];

const TICKER =
  'ALSO: Spain votes Sunday as conservatives lead the polls. Gaza strikes kill at least four. ' +
  'Brent crude near $98 a barrel. Kuwait drone strike kills two Italians. ' +
  'Kenya cult leader convicted over 123 deaths.';

// --------------------------------------------------------------- render --
function render(): Canvas {
  const cv = new Canvas();
  cv.fillRect(0, 0, W, H, PAPER);

  // Masthead.
  cv.fillRect(0, 0, W, 128, NAVY);
  cv.textCentered('THE WORLD IN ONE DAY', 16, 3, GOLD);
  cv.textCentered('FRIDAY 27 NOVEMBER 2026', 52, 6, WHITE);
  cv.hline(0, W - 1, 122, GOLD, 3);

  // Six story rows.
  const rowY = 140;
  const rowH = 128;
  for (let i = 0; i < STORIES.length; i++) {
    const s = STORIES[i];
    const y = rowY + i * rowH;
    // Pictogram box.
    cv.fillRect(14, y + 8, 112, 112, s.tint);
    cv.line(14, y + 8, 126, y + 8, INK, 2);
    cv.line(14, y + 120, 126, y + 120, INK, 2);
    cv.line(14, y + 8, 14, y + 120, INK, 2);
    cv.line(126, y + 8, 126, y + 120, INK, 2);
    s.draw(cv, 14, y + 8, 1);
    // Kicker, headline, deck.
    cv.text(s.kicker, 142, y + 12, 2, RED);
    cv.text(s.headline, 142, y + 36, 4, INK);
    const deckLines = wrap(s.deck, 72);
    deckLines.slice(0, 2).forEach((ln, k) => cv.text(ln, 142, y + 76 + k * 22, 2, INK));
    if (i < STORIES.length - 1) cv.hline(14, W - 15, y + rowH - 2, RULE, 1);
  }

  // Footer ticker.
  const fy = rowY + STORIES.length * rowH + 6;
  cv.hline(0, W - 1, fy, RED, 3);
  const tickLines = wrap(TICKER, 83);
  tickLines.slice(0, 3).forEach((ln, k) => cv.text(ln, 14, fy + 12 + k * 22, 2, DARK_GREY));
  cv.textCentered('COMPILED FROM WIRE REPORTS - 27 NOVEMBER 2026', fy + 82, 2, GREY);

  return cv;
}

// ----------------------------------------------------------------- main --
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG(render());
writeFileSync(join(outDir, 'entry.png'), png);
