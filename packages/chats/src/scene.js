// The view from here: a small, made-up piece of the Annapurna range, with Machhapuchhre, the Fishtail,
// and its two tips a little to the right. It is a real landscape in the sense that it has heights
// everywhere, and it is drawn by looking out over them, column by column, from near to far.

const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));

/** A random number for a point of a grid. The same point always gets the same one. */
const grid = (x, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

const noise = (x, z) => {
  const x0 = Math.floor(x), z0 = Math.floor(z);
  let u = x - x0, v = z - z0;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = grid(x0, z0), b = grid(x0 + 1, z0), c = grid(x0, z0 + 1), d = grid(x0 + 1, z0 + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

/** Noise folded over at the middle, which leaves sharp ridges. */
const ridges = (x, z, octaves) => {
  let sum = 0, size = 0.56, weight = 1;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(2 * noise(x, z) - 1);
    n *= n * weight;
    weight = clamp(n * 1.8);
    sum += n * size;
    size *= 0.46;
    // Turn a little each time, so that no direction stands out.
    [x, z] = [x * 1.62 - z * 1.22 + 17.1, x * 1.22 + z * 1.62 + 9.7];
  }
  return sum;
};

// Peaks: across, away, height, how wide they stand and which way their ridges run.
const PEAKS = [
  [-10.2, 22, 6.3, 5.4, 0.4], [-5.2, 23.5, 7.5, 6.2, 1.3], [0.2, 25, 6.2, 5, 2.2],
  [4.72, 18, 6.32, 3.7, 0.9], [5.16, 18.2, 6.42, 3.6, 1.9],
  [10.9, 23.5, 6.9, 5.8, 0.2], [16, 21, 5.4, 5, 1.1],
];

const height = (x, z, octaves = 6) => {
  let tall = 0.5 + clamp((z - 7) / 14) * 2.2, close = 0;
  for (const [px, pz, high, wide, turn] of PEAKS) {
    const dx = x - px, dz = (z - pz) * 0.85;
    const far = Math.hypot(dx, dz) / wide;
    if (far > 1.7) continue;
    // Three ridges run down from every top.
    const reach = far / (1 + 0.3 * Math.cos(3 * Math.atan2(dz, dx) + turn * 3));
    const here = high * (1 - reach ** 0.8 * 0.74);
    if (here > tall) [tall, close] = [here, clamp(1 - reach * 1.7)];
  }
  const rough = 0.7 + 0.52 * ridges(x * 0.4, z * 0.4, octaves);
  return tall * (rough + (0.99 - rough) * close * close);
};

/**
 * Looks out over the range once, column by column. For every pixel it notes how light it is, how much
 * snow there is, how high it lies and how far away it is, so that any sky can color it afterwards.
 * It takes short breaks to keep the page responsive.
 * @returns {Promise<{ width: number, tall: number, seen: Uint8ClampedArray, tops: Float32Array }>}
 */
async function survey(width, tall) {
  const seen = new Uint8ClampedArray(width * tall * 4);
  const tops = new Float32Array(width);
  const focal = tall * 2.75, eye = 1.35, level = tall * 0.88;
  let rested = performance.now();
  for (let px = 0; px < width; px++) {
    if (performance.now() - rested > 9) {
      await new Promise(done => setTimeout(done));
      rested = performance.now();
    }
    const way = (px - width * 0.5) / focal;
    let drawn = tall, before = null;
    for (let z = 5; z < 29 && drawn > 0;) {
      const x = way * z;
      const h = height(x, z, 5);
      const top = level - ((h - eye) * focal) / z;
      const y = Math.max(0, Math.floor(top));
      if (y >= drawn) {
        // Far below the line of sight, bigger steps are fine.
        const gap = eye + ((level - drawn) / focal) * z - h;
        z += 0.018 + z * 0.0016 + Math.max(0, gap) * 0.3;
        before = null;
        continue;
      }
      // Light comes in low from the left. Slopes are taken over a little distance, which keeps faces calm.
      const e = 0.09;
      const sx = (height(x + e, z, 4) - height(x - e, z, 4)) / (2 * e), sz = (height(x, z + e, 4) - height(x, z - e, 4)) / (2 * e);
      const light = clamp(0.44 + (sx * 0.86 + sz * 0.1) / Math.hypot(sx, sz, 0.8) * 0.72);
      const snowy = clamp((h - 1.7 - noise(x * 3, z * 3) * 0.9) * 1.5) * clamp(3.1 - Math.hypot(sx, sz) * 0.42);
      const now = [light * light * (3 - 2 * light) * 255, snowy * 255, clamp((h - 0.6) / 2.2) * 255, 1 + clamp((z - 7) / 22) * 254];
      const from = before ?? now;
      for (let row = y; row < drawn; row++) {
        const t = (drawn - row) / (drawn - y), at = (row * width + px) * 4;
        for (let i = 0; i < 4; i++) seen[at + i] = from[i] + (now[i] - from[i]) * t;
      }
      drawn = y;
      tops[px] = top;
      before = now;
      z += 0.018 + z * 0.0016;
    }
  }
  return { width, tall, seen, tops };
}

const surveys = new Map();
/** The view at one of two sizes. Looking out takes a moment, so each is kept. */
export function view(size = 'large') {
  if (!surveys.has(size)) surveys.set(size, size === 'large' ? survey(1200, 400) : survey(690, 230));
  return surveys.get(size);
}

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** Colors a view. `sun` and `shade` are the two sides of the snow, `haze` is what far things fade to. */
export function range({ width, tall, seen, tops }, { sun, shade, rock, haze, near }) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = tall;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, tall);
  const [bright, dark, stone, air, low] = [sun, shade, rock, haze, near].map(rgb);
  for (let at = 0; at < seen.length; at += 4) {
    if (!seen[at + 3]) continue;
    const light = seen[at] / 255, snowy = seen[at + 1] / 255, high = seen[at + 2] / 255, far = seen[at + 3] / 255;
    const mist = far * 0.42 + (1 - high) * clamp(far * 2.4) * 0.55;
    for (let i = 0; i < 3; i++) {
      const bare = low[i] + (stone[i] - low[i]) * high + (dark[i] - stone[i]) * light * 0.22;
      const color = bare + (dark[i] + (bright[i] - dark[i]) * light - bare) * snowy;
      image.data[at + i] = color + (air[i] - color) * mist;
    }
    image.data[at + 3] = 255;
  }
  // The skyline ends partway into a pixel, which keeps its edge smooth.
  tops.forEach((top, px) => {
    if (top > 0) image.data[(Math.floor(top) * width + px) * 4 + 3] = (1 - (top % 1)) * 255;
  });
  ctx.putImageData(image, 0, 0);
  return canvas;
}

// The same mountains behind the page, where they must not get in the way of the words.
const BEHIND = {
  moon: { sun: '#8293d3', shade: '#36457f', rock: '#273467', haze: '#2a3975', near: '#1a2455' },
  dawn: { sun: '#e89f96', shade: '#6d4170', rock: '#4f315c', haze: '#7c4669', near: '#3a2552' },
  aurora: { sun: '#7cc9bb', shade: '#256a6c', rock: '#174a54', haze: '#1e6163', near: '#0d3b45' },
};

/** Draws the mountains behind the page, and shows them once they are there. */
export async function backdrop(canvas, sky) {
  canvas.dataset.sky = sky;
  const seen = await view(innerWidth > 900 ? 'large' : 'small');
  if (canvas.dataset.sky !== sky) return;
  const picture = range(seen, BEHIND[sky]);
  canvas.width = picture.width;
  canvas.height = picture.height;
  canvas.getContext('2d').drawImage(picture, 0, 0);
  canvas.classList.add('there');
}

export const SKIES = {
  moon: { name: 'Moonlight', top: '#0b1130', low: '#566aa6', sun: '#f4f7ff', shade: '#6f84bf', rock: '#3d4a7a', haze: '#5b6fab', near: '#2a366b', light: '#fdf6df', ink: '#ffffff' },
  dawn: { name: 'First light', top: '#3a2a62', low: '#ffb991', sun: '#ffe9d2', shade: '#a96f95', rock: '#6d4a7a', haze: '#e5a497', near: '#4b3565', light: '#ffe2b0', ink: '#ffffff' },
  aurora: { name: 'Northern sky', top: '#061f2b', low: '#2f8f86', sun: '#e6fff6', shade: '#55a29b', rock: '#22616a', haze: '#3f9a92', near: '#124650', light: '#e6fff4', ink: '#ffffff' },
};
