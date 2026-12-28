# wander-chats

A chat page with real snow on the message box, and `/` commands that answer with things to play with.

**[Try it at wander-chats.vercel.app](https://wander-chats.vercel.app)**, or run it on your own computer:

```sh
npx wander-chats
```

It opens at `http://localhost:4200`. Use `--port 5000` for another port and `--no-open` to leave your browser alone. You need [Node.js](https://nodejs.org) 22 or newer.

All commands work right away. Type `/` to see them, or just say it: “build a snowman” does the same as `/snowman`.

It also answers small talk. There is no AI behind that: people wrote every line, and [yours are welcome](https://github.com/sahilxkhadka/wander-chats/blob/main/docs/commands.md#small-talk).

## Where things go

Nowhere. Your chats are kept in your browser, and the page sends nothing to anyone. The little server only listens on your own computer, and hands out the page.

## Put it online

`dist/` is a folder of plain files. Any static host can serve it, and everything works there. On Vercel, import your fork, choose `packages/chats` as the Root Directory and press Deploy. The other settings are in `vercel.json`.

## Make it yours

Fork the [project](https://github.com/sahilxkhadka/wander-chats), then change these:

| File | What is in it |
| --- | --- |
| `src/site.js` | the name, greetings, projects and links |
| `src/index.html` | the title, description and address for link previews |
| `src/style.css` | colors, fonts and the three skies, at the top |
| `src/icon.svg`, `mark` in `src/icons.js` | the logo, on the browser tab and on the page |
| `src/talk.js` | what the snowman says |
| `src/commands/` | the commands, [one file each](https://github.com/sahilxkhadka/wander-chats/blob/main/docs/commands.md) |

`npm run dev` shows your changes while you work, and `npm run build` writes them to `dist/`.

## License

MIT, by [Sahil Khadka](https://www.sahilkhadka.com.np) and contributors. The fonts, Baloo 2 and Plus Jakarta Sans, are under the SIL Open Font License, which is in `dist/assets/`.
