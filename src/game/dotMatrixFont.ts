// Authentic 5x7 dot-matrix module font for the Familiada LED board.
// Every glyph is 7 rows of 5-char strings ('#' = lit LED, '.' = dim LED).

export const MODULE_COLS = 5;
export const MODULE_ROWS = 7;

export const FONT_5X7: Record<string, string[]> = {
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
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

  // Polish accents (so classic team names like KOMUNIŚCI render accurately!)
  Ś: ['..#..', '.####', '#....', '.###.', '....#', '....#', '####.'],
  Ć: ['..#..', '.###.', '#...#', '#....', '#....', '#...#', '.###.'],
  Ń: ['..#..', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
  Ó: ['..#..', '.###.', '#...#', '#...#', '#...#', '#...#', '.###.'],
  Ł: ['#....', '#....', '#..#.', '#.#..', '##...', '#....', '#####'],
  Ż: ['..#..', '#####', '...#.', '..#..', '.#...', '#....', '#####'],
  Ź: ['..#..', '#####', '...#.', '..#..', '.#...', '#....', '#####'],
  Ą: ['.###.', '#...#', '#####', '#...#', '#...#', '#...#', '...#.'],
  Ę: ['#####', '#....', '####.', '#....', '#####', '...#.', '..#..'],

  // Digits (classic retro rounded LED look)
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '####.', '#...#', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],

  // Punctuation & Board specials
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  '_': ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
  // Fast Money double-line placeholder bar (matches reference Image 3!)
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  // Fast Money unrevealed score checkerboard pattern (matches reference Image 3!)
  '░': ['#.#.#', '.#.#.', '#.#.#', '.#.#.', '#.#.#', '.#.#.', '#.#.#'],
  // Subtle single dash placeholder for unrevealed main-board slots
  '·': ['.....', '.....', '.....', '..#..', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '..#..', '..#..'],
  ',': ['.....', '.....', '.....', '.....', '..#..', '..#..', '.#...'],
  ':': ['.....', '..#..', '..#..', '.....', '..#..', '..#..', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.....', '.....', '.....', '.....', '.....'],
  '&': ['.##..', '#..#.', '.##..', '.###.', '#..#.', '#..#.', '.##.#'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '.#.##', '#..##'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '×': ['.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '.....'],
};

export function getGlyph(ch: string): string[] {
  const upper = ch.toUpperCase();
  return FONT_5X7[upper] ?? FONT_5X7[' '];
}

// Compute whether a single LED dot (px, py) inside a 3x3-module giant 'X' block is lit.
// Matches the exact iconic tapered Familiada hourglass X seen in reference Image 2.
// Local coordinates span: x in [0..14] (3 modules x 5 dots), y in [0..20] (3 modules x 7 dots).
export function isBigXDotLit(mx: number, my: number, dx: number, dy: number): boolean {
  const x = mx * MODULE_COLS + dx; // 0..14
  const y = my * MODULE_ROWS + dy; // 0..20
  const cx = 7; // center x
  const cy = 10; // center y
  const ax = Math.abs(x - cx);
  const ay = Math.abs(y - cy);

  // Tight hourglass center knot (classic Image 2 look)
  if (ay <= 2 && ax <= 2 - Math.floor(ay / 2)) {
    return ay === 0 ? ax <= 1 : ax <= 1;
  }

  // Four crisp wedge arms matching Image 2 (thick outer corner triangles tapering toward center)
  // Using a diagonal ratio adjusted for module aspect ratio (21 tall vs 15 wide)
  const expectedX = (ay / 10) * 7;
  const distFromDiag = Math.abs(ax - expectedX);
  const thickness = 1.65 + (ay / 10) * 1.45;

  // Keep a small gap vertically right in the middle of the outer triangles (authentic Image 2 silhouette)
  if (distFromDiag <= thickness && ax >= 0 && ay >= 1) {
    return true;
  }

  return false;
}

// Returns a 2D boolean grid of size (29 modules * 5) x (10 modules * 7) — wait:
// In Image 1, the giant "FAMILIADA" logo spans rows 2..6 (5 modules high!) across cols 0..28 (29 modules wide).
// Each module is 5 dots wide x 7 dots tall, with dark gaps between modules just like the physical board!
export const LOGO_WIDTH_MODULES = 29;
export const LOGO_HEIGHT_MODULES = 5;

export function isFamiliadaLogoDotLit(
  modCol: number,
  modRow: number,
  dx: number,
  dy: number,
): boolean {
  // We draw in continuous "logical pixel" space matching 29x5 modules
  // (using module coords + intra-module dot coords)
  const x = modCol * 6 + dx; // 0..173 (5 dots + 1 gap unit)
  const y = modRow * 8 + dy; // 0..39 (7 dots + 1 gap unit)

  // Normalized per letter slot (startCol, widthModules, glyphKind)
  // Total: 2+1 + 3+1 + 3+1 + 1+1 + 2+1 + 1+1 + 3+1 + 3+1 + 3 = 29 modules!
  const letters: Array<{ start: number; w: number; kind: string }> = [
    { start: 0, w: 2, kind: 'F' },
    { start: 3, w: 3, kind: 'A' },
    { start: 7, w: 3, kind: 'M' },
    { start: 11, w: 1, kind: 'I' },
    { start: 13, w: 2, kind: 'L' },
    { start: 16, w: 1, kind: 'I' },
    { start: 18, w: 3, kind: 'A' },
    { start: 22, w: 3, kind: 'D' },
    { start: 26, w: 3, kind: 'A' },
  ];

  for (const letter of letters) {
    if (modCol < letter.start || modCol >= letter.start + letter.w) continue;
    const lx = x - letter.start * 6; // local x within letter
    const lw = letter.w * 6 - 1; // total dot width including gaps inside letter
    const lh = 5 * 8 - 1; // 39
    const stroke = 5; // 1 full module thick vertical bars!
    const hStroke = 6; // crisp horizontal crossbar

    switch (letter.kind) {
      case 'F': {
        // Left vertical bar
        if (lx < stroke) return true;
        // Top horizontal bar
        if (y < hStroke) return true;
        // Middle bar (row 2 = y 16..22)
        if (y >= 16 && y <= 22 && lx < lw) return true;
        return false;
      }
      case 'A': {
        // Chamfered top corners matching Image 1!
        const topCut = y < 8 ? Math.max(0, 7 - y) : 0;
        if (lx < topCut || lx >= lw - topCut) return false;
        // Left & right vertical bars
        if (lx < stroke || lx >= lw - stroke) return true;
        // Top horizontal bar
        if (y < hStroke) return true;
        // Middle bar
        if (y >= 16 && y <= 22) return true;
        return false;
      }
      case 'M': {
        // Left & right full vertical bars
        if (lx < stroke || lx >= lw - stroke) return true;
        // Distinctive center V dip inside top module (modCol === 8, modRow === 0) just like Image 1!
        if (modCol === letter.start + 1 && modRow === 0) {
          const cx = 2; // center dot of middle module
          const dist = Math.abs(dx - cx);
          // V shape pointing downward at bottom of row 0
          const vY = 6 - dist * 1.4;
          if (dy >= Math.floor(vY) && dy <= Math.ceil(vY + 1)) return true;
          return false;
        }
        // Subtle chamfer on outer top corners of M
        return false;
      }
      case 'I': {
        return true; // solid 1-module wide pillar
      }
      case 'L': {
        // Left vertical bar
        if (lx < stroke) return true;
        // Bottom horizontal bar (row 4)
        if (y >= lh - 7) return true;
        return false;
      }
      case 'D': {
        // Chamfered right corners matching Image 1!
        const topCut = y < 8 ? Math.max(0, 7 - y) : 0;
        const botCut = y >= lh - 8 ? Math.max(0, y - (lh - 8)) : 0;
        const rightCut = Math.max(topCut, botCut);
        if (lx >= lw - rightCut) return false;
        // Left vertical bar
        if (lx < stroke) return true;
        // Right vertical bar
        if (lx >= lw - stroke) return true;
        // Top & bottom bars
        if (y < hStroke || y >= lh - 7) return true;
        return false;
      }
    }
  }

  return false;
}
