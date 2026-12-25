/**
 * wander-snow: snow that settles on your page, and that people can roll, throw and stack.
 *
 *   import { snow } from 'wander-snow';
 *   snow('#composer');
 */

import { defineOutfit, outfitOf, outfits } from './outfits/index.js';
import { paletteOf, palettes } from './snow.js';
import { paintSnowman, standing } from './snowman.js';
import { Snow } from './stage.js';

/**
 * Lets it snow. Snow settles on the elements you name.
 *
 * On a server there is no page to snow on, so this returns `null` there.
 *
 * @param {import('../types/index.js').Target} target a selector, an element or a list of elements
 * @param {import('../types/index.js').SnowOptions} [options]
 */
export function snow(target, options) {
  if (typeof document === 'undefined') return null;
  return new Snow(target, options);
}

/**
 * Draws one snowman on a canvas of your own, for a picture, an icon or a wardrobe.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('../types/index.js').SnowmanPicture} [options]
 */
export function drawSnowman(ctx, options = {}) {
  const { x = 0, y = 0, size = 100, balls = 3, outfit = 'topi', palette = 'moon', scale = 1, ...life } = options;
  const tower = standing({ x, y, size, balls, outfit: outfitOf(outfit) });
  paintSnowman(ctx, tower, life, { scale, colors: paletteOf(palette) });
}

export { Snow, defineOutfit, outfitOf, outfits, palettes };
