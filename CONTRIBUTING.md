# Taking part

Snow is better with company. You do not need to be an expert, and you do not have to ask before you start on something small.

## Pick something

| You want to | Start here | Takes about |
| --- | --- | --- |
| dress the snowman | [Draw an outfit](docs/outfits.md) | an evening |
| teach the chat a trick | [Write a command](docs/commands.md) | an evening |
| fix something that is broken | [open issues](https://github.com/sahilxkhadka/wander-chats/issues) | it depends |
| change the snow itself | [How it works](docs/how-it-works.md) | a weekend |
| help without code | try it on your phone, your old laptop or with a screen reader, and [tell us](https://github.com/sahilxkhadka/wander-chats/issues/new/choose) | a cup of tea |

The [roadmap](ROADMAP.md) has ideas that are waiting for someone. For anything big, open an issue first, so that nobody does the same work twice.

## Set up

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
git clone https://github.com/sahilxkhadka/wander-chats
cd wander-chats
npm install
npm run dev
```

The chat is now at `http://localhost:5173`. Change a file in `packages/`, then reload.

## Test

```sh
npm test                          # the code, in a second
npm run types                     # the type definitions
npx playwright install chromium   # once, for the next one
npm run test:pages                # both packages in a real browser
```

The page tests press every button and run every command, so a new one is covered as soon as it is in the list.

## Send it

1. Make a branch and a pull request. Small ones get merged faster.
2. If it changes how something looks, put a picture or a short video in it.
3. Say what you tried it on: which browser, mouse or finger.

You keep the credit. Outfits carry your GitHub name in `by`, and everyone who helps is named in the release notes.

## How we write here

- **Plain JavaScript.** No framework, and no dependencies in `wander-snow`. Every kilobyte is loaded by somebody's visitors.
- **Plain words.** In the app, in the docs and in comments: short sentences that a tired person understands.
- **Comments say why.** What the code does should be clear from the code.
- **Everyone can use it.** Buttons have names, everything works with a keyboard and with a finger, and nothing moves for people who asked for less motion.
- **The page comes first.** Snow must never get in the way of what the page is for.

Did an AI help you write it? That is fine, and it is how much of this project was made. You are still the one who has read it, tried it and stands behind it.

## Be kind

Our [code of conduct](CODE_OF_CONDUCT.md) is short. By sending something in, you agree that it is shared under the [MIT license](LICENSE).
