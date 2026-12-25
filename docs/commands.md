# Write a command

A command is one file in `packages/chats/src/commands/`. This is a whole one:

```js
export default {
  name: 'dice',
  title: 'Roll two dice',
  group: 'Community',
  icon: 'spark',
  words: ['roll', 'random number'],
  async run(reply, { send }) {
    await reply.think('Shaking the cup');
    const [a, b] = [1, 2].map(() => 1 + Math.floor(Math.random() * 6));
    await reply.say(`You rolled **${a}** and **${b}**.`);
    reply.chips([['Again', '/dice']], send);
  },
};
```

Add it to the list in [commands/index.js](../packages/chats/src/commands/index.js), run `npm run dev`, and type `/dice`.

You can also type `/command` in the chat. It makes a simple command from a form, keeps it in your browser, and gives you the file.

## What describes it

| | |
| --- | --- |
| `name` | what people type. Small letters and dashes |
| `title` | one line for the menu, up to 60 characters |
| `group` | the heading it is listed under in `/help` |
| `icon` | a name from [icons.js](../packages/chats/src/icons.js) |
| `words` | other words for it. They find it in the menu, and in plain sentences such as “roll the dice” |
| `args` | a hint for what can follow, such as `[seconds]` |
| `options` | a function that returns `{ value, label }` choices. The menu offers them after the name |

## The reply

`run` gets the reply as its first argument. The steps appear one after the other, so `await` the ones that take time.

| | |
| --- | --- |
| `await reply.think('Packing the snow')` | shows a line that says what is going on, until something is said |
| `await reply.say('Some **Markdown**')` | writes text a few words at a time. A command in backticks becomes a button |
| `await reply.code([{ name, lang, code }], { run, edit })` | writes a code card. Several files become tabs. `run` adds a Run button for HTML, and `edit` lets people change the code |
| `reply.show(element, 'as text')` | puts in anything you built yourself. The text is what gets copied and exported |
| `reply.chips([['Label', '/command']], send)` | suggests what to do next |
| `await reply.pause(500)` | waits, unless someone pressed stop |

Build elements with `el` from [dom.js](../packages/chats/src/dom.js). It treats text as text, so nothing from outside can sneak in as HTML.

## Everything else

The second argument has:

| | |
| --- | --- |
| `args` | what came after the name |
| `send` | sends a message, as if the person typed it |
| `weather` | the snow. `weather.build()` puts up a snowman, and `weather.here` is the running [wander-snow](../packages/snow#methods) |
| `replay` | `true` when an old chat is opened again. Show the same answer, but do not throw another storm |
| `remember` | keeps new `args` with the message, for example what someone changed with a slider |
| `commands`, `chat`, `site` | the list of commands, the conversation, and `site.js` |

## Small talk

When a message is not a command, the snowman says something himself. There is no AI in that: [talk.js](../packages/chats/src/talk.js) is a list of topics, and people wrote every line. A whole topic looks like this:

```js
{
  only: ['tea', 'chiya'],
  has: ['like tea', 'cup of tea'],
  say: ['Tea, always. But let it cool down first, for my sake.', 'With milk and a lot of steam. I watch from outside.'],
  chips: [['Tell me a joke', '/joke']],
},
```

| | |
| --- | --- |
| `only` | the whole message is one of these |
| `has` | one of these is somewhere in the message |
| `say` | what he answers, in Markdown. He picks one, and never the same one twice in a row. It can also be a function that gets `{ text, site, now }` |
| `think` | what the page shows before he answers. `null` answers at once |
| `chips` | what to offer next, as label and message |

Write the words in small letters and without punctuation. Two or three answers are enough, short ones are better, and he is a snowman: kind, a little cold, and never at anyone's expense. `npm test` checks that every topic can be reached.

## Before you send it in

- It answers without an account and without the internet.
- It works with a finger on a narrow phone, and with only a keyboard.
- It does something. A command that only links somewhere is better off as a link.
- `npm test` and `npm run test:pages` pass. They go through every command in the list, so yours is tested without extra work.
