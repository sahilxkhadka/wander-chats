// The wardrobe. To add an outfit, make a file next to this one and list it here.
// docs/outfits.md explains how to draw one.

import bobble from './bobble.js';
import camera from './camera.js';
import headset from './headset.js';
import marigold from './marigold.js';
import topi from './topi.js';
import topper from './topper.js';

const all = new Map();

const HEX = /^#[0-9a-f]{3,8}$/i;

/**
 * Checks an outfit and adds it to the wardrobe, so that it can be worn by its id.
 * @param {import('../../types/index.js').Outfit} outfit
 */
export function defineOutfit(outfit) {
  const say = problem => {
    throw new TypeError(`This outfit can't be used: ${problem}`);
  };
  if (!outfit || typeof outfit !== 'object') say('it should be an object.');
  if (!/^[a-z0-9-]{2,40}$/.test(outfit.id ?? '')) say('give it an id of small letters, digits and dashes.');
  if (!outfit.name) say('give it a name.');
  for (const part of ['hat', 'neck', 'chest']) {
    if (outfit[part] === undefined) continue;
    if (!Array.isArray(outfit[part])) say(`"${part}" should be a list of layers.`);
    outfit[part].forEach((layer, i) => {
      if (typeof layer === 'function') return;
      if (typeof layer?.d !== 'string') say(`layer ${i + 1} of "${part}" needs a path in "d".`);
      if (!layer.fill && !layer.stroke) say(`layer ${i + 1} of "${part}" needs a "fill" or a "stroke".`);
    });
  }
  if (outfit.scarf && !outfit.scarf.colors?.length) say('its scarf needs at least one color.');
  if (outfit.mittens && !HEX.test(outfit.mittens)) say('"mittens" should be a color such as #b5283c.');
  all.set(outfit.id, outfit);
  return outfit;
}

[topi, bobble, headset, camera, marigold, topper].forEach(defineOutfit);

/** Every outfit in the wardrobe. */
export const outfits = () => [...all.values()];

/** Finds an outfit by id, or passes an outfit object through. */
export const outfitOf = wanted => (typeof wanted === 'string' ? all.get(wanted) ?? null : wanted ?? null);
