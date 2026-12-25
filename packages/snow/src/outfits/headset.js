import { circle } from './shapes.js';

// An upright oval on one side of the head.
const oval = (x, y, w, h) => `M${x} ${y - h}C${x + w * 1.3} ${y - h} ${x + w * 1.3} ${y + h} ${x} ${y + h}C${x - w * 1.3} ${y + h} ${x - w * 1.3} ${y - h} ${x} ${y - h}Z`;
const pair = (x, y, w, h) => oval(-x, y, w, h) + oval(x, y, w, h);

export default {
  id: 'headset',
  name: 'Player one',
  from: 'Wander Picks',
  by: 'sahilxkhadka',
  about: 'A gaming headset, for the winter sale.',
  hat: [
    { d: 'M-104 -14C-112 -150 112 -150 104 -14', stroke: '#10131f', width: 25 },
    { d: 'M-103 -22C-110 -148 110 -148 103 -22', stroke: '#2f3650', width: 16 },
    { d: 'M-66 -100C-34 -122 34 -122 66 -100', stroke: '#ff5a36', width: 7 },
    { d: pair(88, 2, 21, 44), fill: '#3a4260' },
    { d: pair(103, 2, 24, 38), fill: '#141b2d' },
    { d: pair(107, 2, 14, 22), fill: '#ff5a36' },
    { d: circle(-108, 2, 7) + circle(108, 2, 7), fill: '#ffe3d8' },
    { d: 'M-104 42C-96 78 -72 84 -46 74', stroke: '#10131f', width: 8 },
    { d: 'M-54 66C-46 60 -32 62 -30 70C-30 80 -46 84 -54 80Z', fill: '#10131f' },
  ],
  scarf: { colors: ['#ff5a36', '#141b2d'], pattern: 'blocks' },
  mittens: '#ff5a36',
};
