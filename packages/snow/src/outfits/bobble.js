import { bloom, woven } from './shapes.js';

const dome = 'M-90 -52C-96 -116 -62 -172 0 -172C62 -172 96 -116 90 -52Z';
const brim = 'M-97 -70C-60 -52 60 -52 97 -70C103 -62 104 -40 98 -30C60 -10 -60 -10 -98 -30C-104 -40 -103 -62 -97 -70Z';
const knit = woven((u, v) => [Math.sin(u * 1.45) * 93, -58 + Math.cos(u * 1.45) * 14 - v * 100]);

const ribs = Array.from({ length: 13 }, (_, i) => {
  const u = -1 + i / 6;
  const [x0, x1] = [Math.sin(u * 1.4) * 100, Math.sin(u * 1.4) * 100];
  const y = -66 + Math.cos(u * 1.4) * 12;
  return `M${x0.toFixed(1)} ${y.toFixed(1)}L${x1.toFixed(1)} ${(y + 38).toFixed(1)}`;
}).join('');

export default {
  id: 'bobble',
  name: 'Bobble hat',
  from: 'Cold bus stops everywhere',
  by: 'sahilxkhadka',
  about: 'Knitted, a little too big, with mountains around it.',
  hat: [
    { d: bloom(0, -184, 33, 11), fill: '#f3ead9' },
    { d: bloom(0, -184, 21, 8, 0.4), fill: '#fffaf0' },
    { d: dome, fill: '#1f6f78' },
    { inside: dome, d: knit.band(0.12, 0.17), fill: '#f3ead9' },
    { inside: dome, d: knit.row('peak', 6, 0.24, 0.94, 0.3), fill: '#f3ead9' },
    { inside: dome, d: knit.row('peak', 6, 0.24, 0.5, 0.15), fill: '#1f6f78' },
    { inside: dome, d: knit.row('diamond', 6, 0.68, 0.24, 0.05, 0.5), fill: '#f4a63a' },
    { d: brim, fill: '#2b8a92' },
    { inside: brim, d: ribs, stroke: '#175860', width: 5, opacity: 0.65 },
  ],
  scarf: { colors: ['#1f6f78', '#f3ead9'], pattern: 'stripes' },
  mittens: '#f4a63a',
};
