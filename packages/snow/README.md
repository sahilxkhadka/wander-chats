<img src="https://raw.githubusercontent.com/sahilxkhadka/wander-chats/main/docs/pictures/play.webp" width="960" alt="Someone sweeps the snow on a chat box with the mouse, rolls it into three balls and stacks them into a snowman with a hat and a camera, throws a snowball at the greeting, and puts a fourth ball on him, so that he falls into a heap">

# wander-snow

Snow that settles on your page, and that people can play with. They can sweep it aside, roll it into balls, throw them, and build a snowman who waves back. One ball too many, and he falls into a heap.

- No dependencies, 22 KB gzipped, and light to run: plain white shapes, no textures
- Works with a mouse, a pen or a finger, and leaves the rest of the page alone: only the snow itself can be grabbed
- Picks colors that can be seen on your page, light or dark
- Keeps still for people who ask their device for less motion, and sleeps in hidden tabs
- Types included, and it does nothing on a server, so it is safe to import there

## Start

**One script tag**

```html
<script src="https://cdn.jsdelivr.net/npm/wander-snow" data-on="#box" data-amount="0.6"></script>
```

`data-on` says where the snow lands. Every option below can be written as an attribute.

**JavaScript**

```sh
npm install wander-snow
```

```js
import { snow } from 'wander-snow';

const weather = snow('#box, .card', { amount: 0.6, start: 30 });
```

The first argument is a selector, an element or a list of elements.

**React** 18 or newer

```jsx
import { Snowfall } from 'wander-snow/react';

<Snowfall amount={0.6} onSnowman={() => console.log('Someone built one')}>
  <textarea />
</Snowfall>
```

`<Snowfall>` puts a `div` around its children (choose another with `as`) and passes on `onSnowman`, `onThrow`, `onHit`, `onBurst` and `onTap`. A `ref` gives you the running snow. To put snow on an element you already have, use the hook:

```jsx
const { ref, snow } = useSnow({ amount: 0.6 });

return <form ref={ref} onSubmit={() => snow?.shake()}>…</form>;
```

**Custom element**, for Vue, Svelte, Astro and plain HTML

```html
<script type="module">
  import 'wander-snow/element';
</script>

<wander-snow amount="0.6" outfit="topi">
  <div class="card">Snow settles on whatever is in here</div>
</wander-snow>
```

Use `for="#box"` to point somewhere else. It takes the attributes `amount`, `wind`, `depth`, `ground`, `start`, `palette`, `outfit`, `flakes`, `snowman`, `play="off"` and `paused`, and sends the events `snowman`, `collapse`, `throw`, `hit`, `burst` and `tap`. Its `snow` property is the running snow.

## Options

| Option | Default | |
| --- | --- | --- |
| `amount` | `0.5` | how hard it snows, 0 to 1 |
| `wind` | `0.1` | -1 (to the left) to 1 (to the right) |
| `depth` | `20` | how deep the snow gets, in pixels |
| `ground` | `0` | how deep the snow gets along the bottom of the window, in pixels. It lies above the page, so leave room for it |
| `palette` | `'auto'` | `'day'` for light pages, `'moon'`, `'dawn'` or `'aurora'` for dark ones, or a list of three colors: outline, shade and snow. With two, there is no outline. `'auto'` looks at the page and follows it when it changes |
| `outfit` | `'any'` | what the snowman wears: an id, an outfit, or a surprise |
| `play` | `true` | whether people can move the snow |
| `snowman` | `false` | start with a snowman. Can also be `{ at, size, balls, outfit }` |
| `start` | `0` | seconds of snow that have already fallen |
| `flakes` | `'front'` | whether flakes fall in front of the page, `'behind'` it, or `'none'` |
| `zIndex` | `40` | where the snow sits above the page |
| `targets` | | elements that a thrown ball can hit |
| `calm` | | `true` for still snow. Follows the visitor's setting by default |
| `random` | `Math.random` | your own source of random numbers, for scenes that repeat |
| `manual` | `false` | do not run by itself. Call `tick(seconds)` |

The first seven can be changed while it snows, with `weather.set({ wind: -0.4 })`.

## Methods

| Method | |
| --- | --- |
| `add(elements, { depth })` | lets snow settle on more elements |
| `remove(elements)` | takes them away again. What lay there falls off |
| `buildSnowman({ at, size, balls, outfit, ready, on })` | builds a snowman, ball by ball. There is one at a time, so the last one makes room |
| `wear(outfit)` | dresses the snowman, this one and the next |
| `storm(seconds, force)` | blows up a snowstorm |
| `shake(force)` | shakes the page like a snow globe |
| `melt(seconds)` | melts everything. Then it starts snowing again |
| `toss(from, to, size)` | throws a ball from one `{ x, y }` to another |
| `nudge(x, y)` | throws up a little powder, for example where someone types |
| `addTargets(elements)`, `removeTargets(elements)` | what a thrown ball can hit |
| `snowFor(seconds)`, `clear()` | piles snow up at once, or takes it all away |
| `pause()`, `resume()`, `destroy()` | |
| `follow()` | catches up at once with elements you moved yourself |
| `stats` | `{ balls, snowmen, flakes, snow }` |

## Events

```js
const stop = weather.on('hit', ({ element, speed }) => element.classList.add('hit'));
```

| Event | when | with |
| --- | --- | --- |
| `snowman` | a ball was put on another one | `x, y, balls, outfit` |
| `collapse` | a snowman fell into a heap, because of a fourth ball or, with `replaced`, because someone built a new one | `x, y, balls, outfit, replaced` |
| `scoop` | someone picked up snow | `x, y, size` |
| `throw` | a ball was let go with some speed | `x, y, vx, vy` |
| `hit` | it hit one of the `targets` | `element, x, y, speed, size` |
| `burst` | a ball broke | `x, y, size, outfit` |
| `topple` | a ball fell off a snowman | `x, y` |
| `land` | a ball landed on snow | `x, y, speed, size` |
| `tap` | someone tapped a snowman. A tap on his head changes his clothes | `x, y, outfit` |
| `storm`, `calm`, `melt`, `shake` | the weather changed | |

## Outfits

```js
import { defineOutfit, drawSnowman, outfits } from 'wander-snow';

defineOutfit({
  id: 'party',
  name: 'Party hat',
  hat: [{ d: 'M-66 -72L0 -232L66 -72Q0 -44 -66 -72Z', fill: '#e8457a' }],
  scarf: { colors: ['#e8457a', '#ffd166'], pattern: 'stripes' },
  mittens: '#ffd166',
});

weather.wear('party');
```

`outfits()` lists the whole wardrobe, and `drawSnowman(ctx, { x, y, size, outfit })` draws someone on a canvas of your own. The [outfit guide](https://github.com/sahilxkhadka/wander-chats/blob/main/docs/outfits.md) shows how to draw one, and how to send yours in so that everyone gets to wear it.

## Good to know

- The snow is drawn on a canvas above the page that ignores the pointer, so everything under it still works. A menu or a dialog with a higher `z-index` covers the snow and keeps its clicks. The snow is hidden from screen readers.
- It follows elements that move, scroll, resize or leave. If you animate one with JavaScript, call `follow()` in every step to keep the two in line.
- With `flakes: 'behind'`, flakes fall behind the page's content. Anything that covers the whole window and has a background hides them.
- It works under a strict content security policy. Nothing is loaded, and no styles are written into the page.
- It uses what Chrome, Edge, Firefox and Safari have had since 2023. The tests run in Chromium, so if something looks off elsewhere, [tell us](https://github.com/sahilxkhadka/wander-chats/issues).

## License

MIT, by [Sahil Khadka](https://www.sahilkhadka.com.np) and everyone who dressed the snowman.
