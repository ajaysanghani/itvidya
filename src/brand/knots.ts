/**
 * The knots: ITVidya's ring with a dot, as it appears in bandhani, the tie-dye craft of Gujarat and
 * Rajasthan. Each tied knot leaves a small ring with a dot in it. A programme of n days gets a cloth
 * of n knots, so 7 days make a flower, 15 a triangle of five rows and 21 a triangle of six.
 */

export interface Point {
  x: number;
  y: number;
}

/** A small repeatable random generator, so that a knot looks the same on the server and in the browser. */
function random(seed: number) {
  let t = (seed + 1) * 0x6d2b79f5;
  return () => {
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How many knots go in each row, for the most balanced shape with n knots. Neighbouring rows differ by one. */
export function rowsFor(n: number): number[] {
  if (n <= 1) return [Math.max(n, 1)];
  let best: { rows: number[]; score: number } | undefined;

  const judge = (rows: number[]) => {
    const width = Math.max(...rows);
    const height = rows.length * 0.87;
    const mirrored = rows.every((r, i) => r === rows[rows.length - 1 - i]);
    const triangle = rows.every((r, i) => r === i + 1);
    // Rows should grow, then shrink. A row that shrinks and grows again looks accidental.
    let turns = 0;
    for (let i = 2; i < rows.length; i++) if (rows[i - 1] < rows[i] && rows[i - 1] < rows[i - 2]) turns++;
    return Math.abs(Math.log(width / height)) + turns * 0.6 - (mirrored ? 0.5 : 0) - (triangle ? 0.75 : 0);
  };

  const build = (rows: number[], left: number) => {
    if (left === 0) {
      const score = judge(rows);
      if (!best || score < best.score) best = { rows: [...rows], score };
      return;
    }
    if (rows.length >= 8) return;
    const last = rows[rows.length - 1];
    for (const next of [last + 1, last - 1]) {
      if (next >= 1 && next <= Math.min(left, 9)) build([...rows, next], left - next);
    }
  };
  // Beyond 45 days there are too many shapes to compare, and a plain block reads better anyway.
  if (n <= 45) for (let first = 1; first <= Math.min(n, 8); first++) build([first], n - first);
  if (best) return best.rows;
  const width = Math.ceil(Math.sqrt(n));
  return Array.from({ length: Math.ceil(n / width) }, (_, i) => Math.min(width, n - i * width));
}

/**
 * The rows of a hanging cloth: three knots and two knots in turn, so that twice the days make a cloth
 * twice as long.
 */
export function hangingRows(n: number): number[] {
  if (n <= 3) return n === 3 ? [1, 2] : [n];
  // Begin with the row that lets the last one come out whole.
  const ends = (first: number) => {
    const rows: number[] = [];
    for (let left = n, next = first; left > 0; left -= next, next = 5 - next) rows.push(Math.min(left, next));
    return rows;
  };
  const whole = (rows: number[]) => rows[rows.length - 1] >= 2;
  return [ends(2), ends(3)].find(whole) ?? ends(3);
}

/** Where each knot sits, in the order of the days. Neighbouring knots are 100 apart; the middle is 0, 0. */
export function arrange(n: number, hanging = false): Point[] {
  if (n === 7 && !hanging) {
    // The flower: day 1 in the middle, then once around from the top.
    const petal = (i: number): Point => {
      const angle = ((-120 + i * 60) * Math.PI) / 180;
      return { x: Math.round(Math.cos(angle) * 100), y: Math.round(Math.sin(angle) * 100) };
    };
    return [{ x: 0, y: 0 }, ...Array.from({ length: 6 }, (_, i) => petal(i))];
  }
  const rows = hanging ? hangingRows(n) : rowsFor(n);
  const step = 50 * Math.sqrt(3);
  return rows.flatMap((count, row) =>
    Array.from({ length: count }, (_, i) => ({
      x: Math.round((i - (count - 1) / 2) * 100),
      y: Math.round((row - (rows.length - 1) / 2) * step),
    })),
  );
}

/** The box that holds an arrangement, with room for the knots themselves. */
export function bounds(points: Point[], margin = 42) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs) - margin;
  const y = Math.min(...ys) - margin;
  return { x, y, width: Math.max(...xs) + margin - x, height: Math.max(...ys) + margin - y };
}

/** A closed, softly uneven loop, like dye that crept under a thread. */
function loop(cx: number, cy: number, radius: number, uneven: number, next: () => number, turn: number): string {
  const count = 8;
  const points = Array.from({ length: count }, (_, i) => {
    const angle = turn + (i / count) * Math.PI * 2;
    // A tied knot is a little square: the cloth is folded in four before it is tied.
    const square = 1 + 0.022 * Math.cos(4 * (angle - turn));
    const r = radius * square * (1 + (next() - 0.5) * uneven);
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
  });
  const tenth = (value: number) => Math.round(value * 10) / 10;
  let d = `M${tenth(points[0].x)} ${tenth(points[0].y)}`;
  for (let i = 0; i < count; i++) {
    const [a, b, c, e] = [-1, 0, 1, 2].map((k) => points[(i + k + count) % count]);
    d += `C${tenth(b.x + (c.x - a.x) / 6)} ${tenth(b.y + (c.y - a.y) / 6)} ${tenth(c.x - (e.x - b.x) / 6)} ${tenth(c.y - (e.y - b.y) / 6)} ${tenth(c.x)} ${tenth(c.y)}`;
  }
  return `${d}Z`;
}

/** Hand-tied knots are never quite the same. These few are drawn once for a page and used again and again. */
export const KNOT_SHAPES = 7;

/** The ring (two loops, filled with the even-odd rule) and the dot of one knot, around 0, 0. */
export function knotShape(seed: number, radius = 33): { ring: string; dot: string } {
  const next = random(seed * 31 + 5);
  const turn = next() * Math.PI * 0.5;
  const off = (share: number) => (next() - 0.5) * radius * share;
  return {
    ring: loop(0, 0, radius, 0.05, next, turn) + loop(off(0.05), off(0.05), radius * 0.77, 0.06, next, turn + 0.1),
    dot: loop(off(0.08), off(0.08), radius * 0.3, 0.1, next, turn),
  };
}

/** Which of the drawn knots stands at a place, so that neighbours differ. */
export const shapeAt = (index: number, size: number) => (index * 3 + size) % KNOT_SHAPES;
