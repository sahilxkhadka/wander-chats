import { jokes } from '../talk.js';

let before = -1;

export default {
  name: 'joke',
  title: 'Hear one from the snowman',
  group: 'Chat',
  icon: 'smile',
  words: ['jokes', 'tell me a joke', 'make me laugh', 'something funny', 'laugh', 'pun'],
  async run(reply, { args, send, remember }) {
    // Opening an old chat tells the same joke again.
    let nr = args === '' ? -1 : Number(args);
    while (!jokes[nr] || (args === '' && nr === before)) nr = Math.floor(Math.random() * jokes.length);
    before = nr;
    remember(String(nr));
    await reply.think('Clearing the snow from my throat');
    await reply.say(jokes[nr]);
    reply.chips([['Another one', '/joke'], ['Make a snowman laugh', '/snowman'], ['Enough, let’s play', '/toss']], send);
  },
};
