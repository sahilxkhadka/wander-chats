// Little helpers that write SVG path strings, for patterns that are tedious to draw by hand.

const n = v => Math.round(v * 10) / 10;

/** A closed shape through a list of points. */
export const shape = points => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;

export const circle = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0Z`;

/** A flower head with round petals. */
export function bloom(x, y, r, petals = 9, turn = 0) {
  let d = circle(x, y, r * 0.5);
  for (let i = 0; i < petals; i++) {
    const a = turn + (i / petals) * Math.PI * 2;
    d += circle(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42);
  }
  return d;
}

/**
 * Bends a flat pattern around something round, such as a hat.
 * Give it a function that turns (across, up), across from -1 to 1, into a point.
 */
export const woven = place => ({
  diamond: (u, v, w, h) => shape([[u - w, v], [u, v + h], [u + w, v], [u, v - h]].map(([a, b]) => place(a, b))),
  peak: (u, v, w, h) => shape([[u - w, v], [u, v + h], [u + w, v]].map(([a, b]) => place(a, b))),
  row(kind, count, v, w, h, shift = 0) {
    let d = '';
    for (let i = 0; i < count; i++) d += this[kind](-1 + ((i + 0.5 + shift) / count) * 2, v, w / count, h);
    return d;
  },
  band(low, high) {
    const steps = Array.from({ length: 13 }, (_, i) => -1 + i / 6);
    return shape([...steps.map(u => place(u, low)), ...steps.reverse().map(u => place(u, high))]);
  },
});
