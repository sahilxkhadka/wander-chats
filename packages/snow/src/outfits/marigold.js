import { bloom, circle } from './shapes.js';

// Two strings of flowers: one around the neck, hanging low, and one around the head.
const string = (count, place) => Array.from({ length: count }, (_, i) => place(-1 + (i / (count - 1)) * 2));
const neck = string(11, u => [Math.sin(u * 1.35) * 84, 62 + Math.cos(u * 1.35) * 66]);
const head = string(9, u => [Math.sin(u * 1.35) * 92, -78 + Math.cos(u * 1.35) * 22]);
const every = (list, odd, r) => list.map(([x, y], i) => (i % 2 === odd ? bloom(x, y, r, 8, i) : '')).join('');
const hearts = (list, r) => list.map(([x, y]) => circle(x, y, r)).join('');

export default {
  id: 'marigold',
  name: 'Marigold garland',
  from: 'Tihar, Nepal',
  by: 'sahilxkhadka',
  about: 'A mala of marigolds and a red tika, as worn at Tihar.',
  hat: [
    { d: every(head, 0, 21), fill: '#f59a1f' },
    { d: every(head, 1, 21), fill: '#ffc83d' },
    { d: hearts(head, 7), fill: '#d96d10' },
    { d: 'M-8 -46Q0 -52 8 -46L6 -26Q0 -20 -6 -26Z', fill: '#c4182f' },
  ],
  neck: [
    { d: every(neck, 0, 24), fill: '#f59a1f' },
    { d: every(neck, 1, 24), fill: '#ffc83d' },
    { d: hearts(neck, 8), fill: '#d96d10' },
  ],
  mittens: '#c4182f',
};
