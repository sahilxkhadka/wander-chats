// The build for a plain <script> tag. It puts everything on `WanderSnow`, and starts by itself
// when the tag says where:
//
//   <script src="https://cdn.jsdelivr.net/npm/wander-snow" data-on="#composer" data-amount="0.6"></script>

import { snow } from './index.js';
import './element.js';

export * from './index.js';

const tag = typeof document === 'undefined' ? null : document.currentScript;

if (tag?.dataset.on) {
  const { on, ...rest } = tag.dataset;
  const options = {};
  for (const [name, value] of Object.entries(rest)) {
    options[name] = value === '' || value === 'true' ? true : value === 'false' ? false : value !== '' && !Number.isNaN(Number(value)) ? Number(value) : value;
  }
  const start = () => {
    tag.snow = snow(on, options);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}
