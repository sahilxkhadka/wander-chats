<img src="docs/pictures/logo.svg" width="96" alt="">

# Wander Chats

Snow that settles on your page, and that people can play with. Sweep it aside with the mouse. Drag along it to roll a ball. Put a second ball on top and it gets a face, a third one and he is dressed. Put a fourth one on top and you have a heap.

There is no AI in here and no account. It is free, it is open source, and it is for fun.

**[Try it at wander-chats.vercel.app](https://wander-chats.vercel.app)**

<img src="docs/pictures/play.webp" width="960" alt="Someone sweeps the snow on a chat box with the mouse, rolls it into three balls and stacks them into a snowman with a hat and a camera, throws a snowball at the greeting, and puts a fourth ball on him, so that he falls into a heap">

This repository holds two things:

- **[wander-snow](packages/snow)** is the snow, as a small package for any website. It has no dependencies and weighs 22 KB gzipped.
- **[wander-chats](packages/chats)** is a chat page built around it. Its `/` commands answer with things you can use: running code, a game, a postcard, an outfit you draw yourself.

## Put the snow on your site

One line, no build step:

```html
<script src="https://cdn.jsdelivr.net/npm/wander-snow" data-on="#my-box"></script>
```

Or from npm:

```sh
npm install wander-snow
```

```js
import { snow } from 'wander-snow';

const weather = snow('#my-box', { amount: 0.6, start: 30 });
weather.storm(8);
```

React, custom elements, every option and every event are in the [guide to wander-snow](packages/snow#readme). The [examples](examples) are small pages you can copy.

## Try the chat

```sh
npx wander-chats
```

Everything works right away. The page needs no server and talks to nobody: the snowman answers small talk with lines that people wrote.

| Type | and you get |
| --- | --- |
| `/snowman` | one built for you, dressed as you like |
| `/toss` | thirty seconds to bring down kites with snowballs |
| `/snow` | sliders that change the snow and write the code for your site |
| `/code` | small programs that run, and that you can edit, right in the chat |
| `/postcard` | a winter picture with your words on it, to save and send |
| `/outfit` | a drawing board for the snowman's next hat |
| `/command` | a command of your own, without leaving the page |

Type `/` for the rest, or just say hello.

## Dress the snowman

<img src="docs/pictures/wardrobe.png" width="1240" alt="Six snowmen: Dhaka topi, bobble hat, gaming headset, sun hat with camera, marigold garland and top hat">

He owns six outfits, and most of the world is missing. **What do people wear in winter where you live?** An outfit is one small file with a few shapes in it. Yours ships with the package, your name stays on it, and snowmen on other people's sites start wearing it.

You can draw one without installing anything: type `/outfit` in the chat, change the shapes, and he tries them on as you type. The [outfit guide](docs/outfits.md) takes you from there to a pull request.

Not a hat person? You can also [teach the chat a trick](docs/commands.md), [give the snowman something new to say](docs/commands.md#small-talk) or pick something from the [roadmap](ROADMAP.md).

## Work on it

```sh
git clone https://github.com/sahilxkhadka/wander-chats
cd wander-chats
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | shows the chat at localhost:5173 and rebuilds while you work |
| `npm run examples` | shows the example pages at localhost:5174 |
| `npm start` | builds the chat and opens it, the way `npx wander-chats` does |
| `npm run card` | draws the picture for link previews again |
| `npm test` | tests the code |
| `npm run test:pages` | tests both packages in a real browser |
| `npm run types` | checks the type definitions |

[CONTRIBUTING.md](CONTRIBUTING.md) has the details, and [how it works](docs/how-it-works.md) explains what happens under the snow.

## License

[MIT](LICENSE). Use it for anything, commercial sites included. The chat page comes with two fonts, [Baloo 2](https://github.com/EkType/Baloo2) and [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans), under the SIL Open Font License.

Made in Nepal by [Sahil Khadka](https://www.sahilkhadka.com.np).
