// Compiled by `npm run types`, never run. It uses the package the way people do, and it breaks when the types do.

import { useRef } from 'react';
import { defineOutfit, drawSnowman, outfitOf, outfits, palettes, snow, type Outfit, type Snow } from 'wander-snow';
import { Snowfall, useSnow } from 'wander-snow/react';
import 'wander-snow/element';

const weather: Snow = snow('#composer', { amount: 0.6, palette: 'dawn', snowman: { at: 0.8, outfit: 'topi' }, targets: document.querySelectorAll('.card') });
weather.add('.card', { depth: 8 }).buildSnowman().storm(5).set({ wind: -0.4, palette: ['#112233', '#ffffff'] });
const stop = weather.on('hit', ({ element, speed }) => element.classList.toggle('hit', speed > 400));
weather.on('snowman', ({ balls, outfit }) => console.log(balls + 1, outfit?.name.toUpperCase()));
stop();
console.log(weather.stats.snowmen + 1);

// @ts-expect-error there is no such event
weather.on('sunshine', () => {});
// @ts-expect-error these need a fresh start
weather.set({ flakes: 'none' });
// @ts-expect-error snowmen have two or three balls
weather.buildSnowman({ balls: 5 });

const scarf: Outfit = defineOutfit({ id: 'red-scarf', name: 'Red scarf', scarf: { colors: ['#b5283c'], pattern: 'plain' } });
// @ts-expect-error a layer needs a path
defineOutfit({ id: 'broken', name: 'Broken', hat: [{ fill: '#fff' }] });
drawSnowman(document.createElement('canvas').getContext('2d')!, { x: 60, y: 140, outfit: scarf, mood: 'oh' });
palettes.petals = ['#7a3b52', '#e79ab3', '#ffffff'];
outfits().map(o => o.id);
outfitOf('topi')?.mittens;

document.querySelector('wander-snow')?.snow?.melt();

export function Composer() {
  const { ref, snow: running } = useSnow<HTMLFormElement>({ amount: 0.4 });
  const page = useRef<Snow>(null);
  return (
    <Snowfall ref={page} as="section" className="box" depth={12} onSnowman={({ balls }) => balls === 3 && page.current?.storm()}>
      <form ref={ref} onSubmit={() => running?.shake()} />
    </Snowfall>
  );
}
