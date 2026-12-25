import { circle } from './shapes.js';

export default {
  id: 'topper',
  name: 'Top hat',
  from: 'Old postcards',
  by: 'sahilxkhadka',
  about: 'The hat every snowman owns by law.',
  hat: [
    { d: 'M-116 -58C-124 -44 -60 -30 0 -30C60 -30 124 -44 116 -58C96 -70 -96 -70 -116 -58Z', fill: '#1b1a26' },
    { d: 'M-70 -58C-76 -110 -80 -150 -76 -190C-40 -204 40 -204 76 -190C80 -150 76 -110 70 -58C40 -46 -40 -46 -70 -58Z', fill: '#262434' },
    { d: 'M-76 -190C-40 -178 40 -178 76 -190C40 -204 -40 -204 -76 -190Z', fill: '#3a3750' },
    { d: 'M-74 -92C-40 -80 40 -80 74 -92L70 -58C40 -46 -40 -46 -70 -58Z', fill: '#c8443c' },
    { d: 'M28 -70C36 -104 66 -112 78 -104C76 -84 56 -66 34 -62Z', fill: '#3f7d4e' },
    { d: circle(30, -66, 9) + circle(44, -58, 8), fill: '#f0c05a' },
  ],
  scarf: { colors: ['#c8443c', '#f6ead8'], pattern: 'stripes' },
  mittens: '#3f7d4e',
};
