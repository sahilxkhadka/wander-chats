# Draw an outfit

An outfit is one small file with a few shapes in it. This guide takes you from an idea to a pull request. You need no design tool, and no installation either if you use the chat.

## Try it out first

1. Open the chat and type `/outfit`.
2. Change the shapes. The snowman tries everything on as you type.
3. Press **Copy as a file**.

## The canvas

<img src="pictures/outfit-grid.svg" width="780" alt="The snowman's head is a circle with a radius of 100 around 0,0. The top is at y -100, the lower edge of a hat at about y -45, and hats can use the space from -170 to 170 and from -236 to 124.">

The middle of his head is `0,0` and its radius is `100`. `y` points down, so the top of his head is at `-100`.

| Part | Where it goes | Space |
| --- | --- | --- |
| `hat` | over the head. Keep it above `y -28`, or it covers his eyes | -170 to 170 across, -236 to 124 down |
| `neck` | around the neck, under the scarf | -130 to 130 across, 20 to 200 down |
| `chest` | on the ball below the head, which has its own `0,0` and radius `100` | -120 to 120 both ways |
| `scarf` | is drawn for you, from a list of colors and a pattern | |
| `mittens` | are drawn for you, in one color | |

Leave out what you do not need.

## A hat in three layers

```js
export default {
  id: 'party',
  name: 'Party hat',
  from: 'Birthdays',
  by: 'your-github-name',
  about: 'For when the snowman turns one.',
  hat: [
    { d: 'M-66 -72L0 -232L66 -72Q0 -44 -66 -72Z', fill: '#e8457a' },
    { d: 'M-52 -106L38 -140L48 -116L-60 -86Z', fill: '#ffd166' },
    { d: 'M0 -254a18 18 0 1 0 .1 0z', fill: '#ffd166' },
  ],
  scarf: { colors: ['#e8457a', '#ffd166'], pattern: 'stripes' },
  mittens: '#ffd166',
};
```

Every layer is an SVG path in `d`, with a `fill`, or with a `stroke` and a `width`, or with both. They are drawn in order, so the last one is on top. `opacity` makes a layer see-through, and `inside` cuts it off along another path, which is handy for patterns on cloth.

Do you prefer a drawing app? Make the drawing 340 by 360 with the head in the right place, export it as SVG, and copy the `d` of every path.

**A few things that help**

- Use flat colors. Light and shadow are added for you.
- He is often only 90 pixels tall. Big shapes and strong colors survive that, fine lines do not.
- Try him on a dark page and on a light one.
- Scarf patterns are `plain`, `stripes`, `blocks` and `diamonds`, with up to four colors.
- For cloth with a repeating pattern, look at [topi.js](../packages/snow/src/outfits/topi.js). It bends a flat pattern around the head with a helper from [shapes.js](../packages/snow/src/outfits/shapes.js).

## Send it in

1. Put your file in `packages/snow/src/outfits/`, and name it after its `id`.
2. Add it to the list in [outfits/index.js](../packages/snow/src/outfits/index.js).
3. Run `npm test`, which checks that nothing is missing.
4. Open a pull request with a picture of him wearing it. **Save** under a `/postcard` makes a good one.

You can do all of this on github.com, without installing anything. If pull requests are new to you, [open an outfit issue](https://github.com/sahilxkhadka/wander-chats/issues/new?template=outfit.yml) and paste your file there. Someone will help you with the rest, and it is still your name on it.

## What we look for

- **You drew it.** Please no copies of other people's artwork, and no logos or characters that belong to someone.
- **It is worn with respect.** Everyday clothes and festive ones are welcome. If something is sacred, or worn only by certain people, leave it out.
- **You know it.** `from` says where it comes from. The best outfits come from people who have worn them.
- **It fits in** 14,000 characters. Most need less than 2,000.

By sending it in you agree that it is shared under the [MIT license](../LICENSE), like everything else here.
