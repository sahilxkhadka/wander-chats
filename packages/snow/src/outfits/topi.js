import { woven } from './shapes.js';

const cap = 'M-90 -45C-93 -82 -93 -124 -86 -158C-82 -182 -58 -194 -30 -188C16 -178 62 -160 84 -134C94 -122 92 -78 90 -45Q0 -20 -90 -45Z';
const crown = 'M-88 -146C-86 -178 -60 -194 -30 -188C16 -178 62 -160 84 -134C90 -126 91 -116 91 -106C40 -132 -30 -148 -88 -146Z';

// The weave goes around the head, so it is squeezed at the sides and follows the brim.
const cloth = woven((u, v) => {
  const a = u * 1.45;
  return [Math.sin(a) * 92, -45 + Math.cos(a) * 13 - v * (92 - Math.sin(a) * 18)];
});

export default {
  id: 'topi',
  name: 'Dhaka topi',
  from: 'Nepal',
  by: 'sahilxkhadka',
  about: 'The everyday cap of Nepal, cut from handwoven Dhaka cloth.',
  hat: [
    { d: cap, fill: '#b5283c' },
    { inside: cap, d: cloth.row('diamond', 5, 0.5, 0.98, 0.23), fill: '#f8ead2' },
    { inside: cap, d: cloth.row('diamond', 5, 0.5, 0.7, 0.165), fill: '#231f3a' },
    { inside: cap, d: cloth.row('diamond', 5, 0.5, 0.42, 0.1), fill: '#f4a63a' },
    { inside: cap, d: cloth.row('diamond', 5, 0.77, 0.4, 0.09, 0.5), fill: '#f4a63a' },
    { inside: cap, d: cloth.row('diamond', 5, 0.25, 0.4, 0.09, 0.5), fill: '#f8ead2' },
    { inside: cap, d: cloth.band(-0.1, 0.15), fill: '#231f3a' },
    { inside: cap, d: cloth.row('peak', 11, 0.015, 0.8, 0.1), fill: '#f4a63a' },
    // The crown is folded over and leans to one side.
    { d: crown, fill: '#8f1d33' },
    { inside: crown, d: 'M-80 -160C-30 -166 40 -146 88 -118M-66 -178C-20 -180 40 -162 82 -134', stroke: '#f4a63a', width: 4, opacity: 0.75 },
    { inside: cap, d: 'M-90 -146C-30 -148 40 -132 92 -106', stroke: '#4d0f22', width: 6, opacity: 0.6 },
  ],
  scarf: { colors: ['#b5283c', '#f8ead2', '#231f3a', '#f4a63a'], pattern: 'diamonds' },
  mittens: '#b5283c',
};
