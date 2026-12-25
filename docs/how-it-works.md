# How it works

A tour of `packages/snow/src`, for people who want to change something in there. No file needs more than ten minutes to read.

```
stage.js      the page: canvas, clock, pointer, elements that move
  world.js      what happens: flakes, powder, balls, weather
    ledge.js      the snow on one element
  painter.js    what it looks like, once per frame
    snow.js       the snow on a ledge, and a ball
    snowman.js    faces, arms and clothes
      outfits/      the wardrobe
```

`world.js` and `ledge.js` know nothing about pages or pictures. They run in Node, which is how most of the tests work.

## Snow on a ledge

A ledge is the top edge of an element. The snow on it is a row of posts, four pixels apart, and each post knows how deep the snow is there. Everything you see comes from three things:

- **add**: a flake or a bit of powder lands and raises the posts around it.
- **take**: a ball rolls by and carries away what was in its path.
- **settle**: where a slope is too steep, some of it slides to the next post, or over the end.

Snow is never made up on the way. What a ball picks up is taken from the posts, what breaks off flies as powder, and powder that lands is added again. `ledge.test.js` checks this to the last grain.

## Balls

A ball has an area, and its radius follows from that, so it grows exactly by what it picked up. Moving is ordinary physics in small steps, 120 times a second: gravity, friction in the snow, balls that push each other.

A few things are there because hands are not physics:

- **A held ball stays down.** Nobody follows a ledge exactly with a mouse, so close to the snow the ball keeps rolling until you clearly lift it.
- **A ball let go above another one sits down on it.** The dotted ring shows where.
- **A stack sways.** Each ball leans on the one below like a pole on a palm. Push too hard and it topples.
- **There is one snowman.** Two balls make a face, and the third one brings the clothes. If you build another, the first one comes down.
- **Three balls are enough.** Under a fourth one the whole stack gives way, from the bottom up. Its balls move from `balls` to `slumps`, and whatever reaches the ledge is added there as a heap, higher than snow piles up by itself. Hat, scarf, carrot and arms fly off and land on top. After that it is ordinary snow: you can roll new balls out of it, and it sinks a little every minute.

## A hand that passes by

You do not have to press anything. When the mouse passes through the snow faster than a stroll, `sweep` takes what was in its way: a little flies up, and the rest becomes a ball that rolls ahead of the hand. A slow hand moves nothing, because it is probably about to pick something up.

The ground, the snow along the bottom of the window, is a ledge too. It is hilly, it has no ends, and it is deeper, so there the snow is pushed into a ridge instead.

## Looks

It is meant to be light, so it is drawn with plain shapes: no pictures, no textures, no pixel work. `snow.js` has two of them.

- **A ball** is a circle that is slightly uneven, in the color of snow, with a crescent of shade at the lower right. The unevenness turns with the ball and the shade does not. That is why you can see it roll.
- **A drift** is one smooth line through the posts. It is filled with shade first. Then the same shape is filled with snow, moved a little to the upper left. What is left over are the slopes that face away from the light.

Only clothes are kept as pictures, because they do not change.

## The page

`stage.js` puts one canvas over the window. The canvas ignores the pointer, so the page under it works as always. Instead, the stage listens on the window before anyone else, asks the world what is under the pointer, and only takes over when the answer is snow.

Elements are measured in every frame. When one moves, its snow and the balls on it move along. When nothing is going on and nobody is looking, the stage slows down to a few frames a second, and in a hidden tab it stops.

## The chat

`packages/chats/src` is plain JavaScript without a framework. `app.js` puts the parts together, `chat.js` holds the conversation, `reply.js` writes answers, and every command is a file in `commands/`.

When a message is not a command, `talk.js` finds a topic that fits, and picks one of its lines. What people type goes in as text and never as HTML. Code that you run in the chat runs in `runner.html`, inside a sandboxed frame that can reach neither the page nor your chats.

`server.js` is what `npx wander-chats` starts. It hands out a fixed list of files, and listens on your own computer only. The page never talks to anyone else.
