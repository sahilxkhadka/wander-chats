import { circle } from './shapes.js';

export default {
  id: 'camera',
  name: 'Photo walk',
  from: 'Wander Pixels',
  by: 'sahilxkhadka',
  about: 'A sun hat and a camera, for cafes, trails and golden hour.',
  hat: [
    { d: 'M-150 -44C-120 -84 120 -84 150 -44C156 -26 110 -16 0 -16C-110 -16 -156 -26 -150 -44Z', fill: '#c9a26b' },
    { d: 'M-150 -44C-100 -26 100 -26 150 -44C156 -26 110 -16 0 -16C-110 -16 -156 -26 -150 -44Z', fill: '#a9824f' },
    { d: 'M-82 -52C-86 -112 -70 -150 -34 -152C-14 -153 -10 -142 0 -142C10 -142 14 -153 34 -152C70 -150 86 -112 82 -52C40 -38 -40 -38 -82 -52Z', fill: '#d8b47e' },
    { d: 'M-83 -82C-40 -68 40 -68 83 -82L82 -52C40 -38 -40 -38 -82 -52Z', fill: '#7b3f2b' },
    { d: 'M44 -66L64 -104L72 -100L58 -62Z', fill: '#f4a63a' },
  ],
  chest: [
    { d: 'M-72 -78C-60 -40 -48 -22 -38 -10M72 -78C60 -40 48 -22 38 -10', stroke: '#3a2a22', width: 9 },
    { d: 'M-50 -14Q-50 -22 -42 -22L-22 -22L-15 -34L15 -34L22 -22L42 -22Q50 -22 50 -14L50 34Q50 42 42 42L-42 42Q-50 42 -50 34Z', fill: '#23262e' },
    { d: 'M-50 -6L50 -6L50 4L-50 4Z', fill: '#c9ccd4' },
    { d: circle(0, 12, 25), fill: '#c9ccd4' },
    { d: circle(0, 12, 20), fill: '#11131a' },
    { d: circle(0, 12, 13), fill: '#3c6ea8' },
    { d: circle(-5, 6, 5), fill: '#e6f3ff' },
    { d: circle(38, -13, 4), fill: '#ff5a36' },
  ],
  mittens: '#7b3f2b',
};
