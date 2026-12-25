// Small talk: what the page says when a message is not a command. There is no AI in here. People wrote
// every line, and yours are welcome. A topic needs little more than the words it listens to and a few
// answers, one of which is picked. docs/commands.md shows how to add one.

import { guess, plain } from './slash.js';

/**
 * @typedef {object} Topic
 * @property {string[]} [only] the whole message has to be one of these
 * @property {string[]} [has] one of these somewhere in the message is enough
 * @property {string[] | ((about: { text: string, site: any, now: Date }) => string[])} say Markdown. One is picked, and never the same one twice in a row
 * @property {string | null} [think] what it shows before it answers. `null` answers at once
 * @property {[label: string, message: string][]} [chips] what to offer next
 */

const SNOWMAN = ['Build a snowman', '/snowman'];
const GAME = ['Play a round', '/toss'];
const CARD = ['Make a postcard', '/postcard'];
const JOKE = ['Tell me a joke', '/joke'];
const STORM = ['Start a storm', '/storm'];

/** How people say hello, and how it is written. Is yours missing? */
const HELLOS = {
  hi: 'Hi', hello: 'Hello', hey: 'Hey', heya: 'Hey', hiya: 'Hi', howdy: 'Howdy', yo: 'Yo', greetings: 'Greetings',
  'good morning': 'Good morning', 'good afternoon': 'Good afternoon', 'good evening': 'Good evening',
  namaste: 'Namaste', 'नमस्ते': 'नमस्ते', namaskar: 'Namaskar', 'नमस्कार': 'नमस्कार', 'tashi delek': 'Tashi delek', jojolopa: 'Jojolopa',
  salaam: 'Salaam', salam: 'Salaam', marhaba: 'Marhaba', 'مرحبا': 'مرحبا', shalom: 'Shalom', merhaba: 'Merhaba',
  hola: 'Hola', ola: 'Olá', 'olá': 'Olá', bonjour: 'Bonjour', salut: 'Salut', ciao: 'Ciao', hallo: 'Hallo', 'guten tag': 'Guten Tag',
  hej: 'Hej', hei: 'Hei', ahoj: 'Ahoj', 'привет': 'Привет', privet: 'Привет', 'привіт': 'Привіт',
  konnichiwa: 'こんにちは', 'こんにちは': 'こんにちは', 'ni hao': '你好', nihao: '你好', '你好': '你好', annyeong: '안녕', '안녕': '안녕',
  'xin chao': 'Xin chào', 'xin chào': 'Xin chào', sawasdee: 'Sawasdee', kumusta: 'Kumusta', jambo: 'Jambo', aloha: 'Aloha', 'kia ora': 'Kia ora',
};

export const jokes = [
  'The sun and I don’t talk. It always ends with me in tears.',
  'How can you tell that a snowman slept in your bed? It’s wet, and there is a carrot in it.',
  'I told the doctor that I had a fever. He brought a bucket.',
  'A snowman walks into a tea shop. A puddle asks for the bill.',
  'What was the snowman doing at the vegetable stall? Picking his nose.',
  'What do you call a snowman in Chitwan? A puddle with a hat.',
  'My favorite exercise is standing. I have never missed a day.',
  'I tried yoga once. I got as far as the ball.',
  'People say I’m cold. I say I’m consistent.',
  'I asked my carrot for advice. It was very pointed.',
  'How do snowmen get to work? By icicle.',
  'I dropped my phone in the snow. Now the screen is frozen.',
  'My neighbor is two days old, and his hat is already better than mine.',
  'I wanted to be a momo, but then I heard about the steam.',
  'Three balls and I’m somebody. Four and I’m a hill. Nobody warned me.',
  'What falls all winter and never gets hurt? Snow.',
];

const POEMS = [
  '> Snow on the text box.\n> A finger rolls up the white.\n> No one is typing.',
  '> Fourth ball on my head.\n> I was tall for a moment.\n> Now I am a hill.',
  '> The kettle whistles.\n> All the snow outside leans in\n> to hear what it says.',
];

const STORIES = [
  'One night it snowed so quietly that nobody woke up. In the morning the village had no paths, so everyone visited whoever they could reach. Some of them are still friends.',
  'A yak once borrowed a snowman’s scarf. She never gave it back, but it looked so good on her that he said: keep it.',
  'In October somebody cut a golden kite loose over Kathmandu. It came down high up in the hills, and in December it snowed on it. That’s how it got into the game.',
];

/** Some people type things here that they would tell nobody else. That is no moment for a joke. */
const CARE = {
  has: ['suicide', 'suicidal', 'kill myself', 'killing myself', 'end my life', 'ending my life', 'want to die', 'wanna die', 'dont want to live', 'dont want to be alive', 'hurt myself', 'hurting myself', 'self harm', 'cut myself', 'cutting myself'],
  think: null,
  say: ['I’m only a snowman with a few lines, so I can’t give you what you deserve right now. A person can. **[Find A Helpline](https://findahelpline.com)** lists free helplines in over 175 countries that you can call, text or chat with. In Nepal, call **1166**. If you are in danger, call your emergency number.'],
};

/** @type {Topic[]} */
export const topics = [
  {
    only: Object.keys(HELLOS),
    say({ text }) {
      const hello = HELLOS[bare(text)];
      return [`${hello}! The snow is fresh. What shall we do with it?`, `${hello}! Come in and leave the door open, I like the draft.`, `${hello}! You brought the good weather. I mean the cold one.`];
    },
    chips: [SNOWMAN, GAME, JOKE],
  },
  {
    has: ['how are you', 'how r u', 'how are u', 'hows it going', 'how is it going', 'whats up', 'wassup', 'how do you feel', 'how do you do', 'kasto cha', 'k cha', 'sanchai', 'sanchai cha', 'are you ok', 'are you okay'],
    say: ['Cold and round, so all is well. And you?', 'A little flaky today. You?', 'I’m smiling, as always. It’s coal, it doesn’t move. How are you?'],
  },
  {
    only: ['good', 'fine', 'im good', 'im fine', 'great', 'im great', 'im ok', 'im okay', 'not bad', 'very good', 'all good', 'good you', 'fine thanks', 'good thanks', 'happy', 'im happy', 'i am happy', 'sanchai chu', 'thik cha'],
    say: ['Good. Then let’s do something with all this snow.', 'That’s what I like to hear. My ears are under the hat, but still.'],
    chips: [SNOWMAN, GAME, CARD],
  },
  {
    only: ['sad', 'bad', 'not good', 'awful', 'terrible'],
    has: ['im sad', 'i am sad', 'feel sad', 'feeling sad', 'feel bad', 'feeling down', 'im down', 'lonely', 'bad day', 'im tired', 'i am tired', 'stressed', 'depressed', 'anxious', 'heartbroken', 'im not ok', 'im not okay', 'not so good', 'i miss'],
    say: ['That sounds heavy. Sit here for a while, the snow is quiet. And if it stays heavy, tell someone who can put an arm around you. Mine are twigs.'],
    chips: [['Something light', '/joke'], ['Throw some snowballs', '/toss']],
  },
  {
    has: ['are you an ai', 'are you ai', 'are you a bot', 'are you a robot', 'are you real', 'are you human', 'are you a human', 'are you a person', 'are you alive', 'are you a machine', 'is this ai', 'is this an ai', 'which model', 'what model', 'which ai', 'what ai', 'language model', 'llm', 'chatgpt', 'chatbot', 'artificial intelligence'],
    say: ['No AI in here. My head is packed snow, and people wrote every line I say.', 'Nothing that clever. There is a list of lines, a carrot, and some weather.'],
    chips: [['What can you do then?', '/help'], JOKE],
  },
  {
    has: ['who are you', 'what are you', 'your name', 'who is this', 'introduce yourself', 'about yourself'],
    say: ['I’m the snowman behind this page. I know some tricks, a few jokes, and nothing about politics.', 'A snowman. The page is my garden, and you are standing in it. Welcome.'],
    chips: [['Show me the tricks', '/help'], JOKE],
  },
  {
    has: ['what is this', 'whats this', 'what does this do', 'what is wander', 'open source', 'source code', 'is this free', 'is it free', 'how much does it cost'],
    say: ({ site }) => [`${site.name} is a chat page with real snow on it and no AI in it. It’s free, it’s open source, and it’s for fun.`],
    chips: [['What can I do here?', '/help'], ['Put the snow on my site', '/snow'], ['Who made it?', '/links']],
  },
  {
    has: ['privacy', 'my data', 'is this safe', 'do you save', 'where do my chats go', 'who can read this', 'do you track', 'cookies'],
    say: ['Your chats stay in this browser. Nothing is sent anywhere, because there is nobody here to send it to. The button with the footprints starts a chat that isn’t kept at all.'],
  },
  {
    has: ['where are you', 'where do you live', 'where am i'],
    say: ['On a message box, below some mountains, a little to the left of nowhere.'],
    chips: [['What’s that mountain?', 'What is that mountain?']],
  },
  {
    has: ['thanks', 'thank you', 'thank u', 'thx', 'ty', 'dhanyabad', 'dhanyabaad', 'धन्यवाद', 'gracias', 'merci', 'danke', 'grazie', 'obrigado', 'arigato'],
    say: ['Any time. I’m not going anywhere until March.', 'You’re welcome. Mind the ice on your way out.', 'My pleasure. Really, I have nowhere else to be.'],
  },
  {
    only: ['bye', 'goodbye', 'bye bye', 'good night', 'goodnight', 'see you', 'see ya', 'see you later', 'cya', 'gotta go', 'i have to go', 'later', 'ciao ciao', 'tschüss', 'au revoir', 'adios'],
    say: ['Take a scarf. The snow will still be here.', 'Bye! I’ll keep an eye on the message box. Two, even.'],
  },
  {
    has: ['merry christmas', 'happy christmas', 'merry xmas', 'happy holidays', 'happy new year', 'happy dashain', 'happy tihar', 'happy losar', 'seasons greetings', 'happy winter', 'happy diwali', 'happy hanukkah', 'happy eid', 'happy easter'],
    say: ['And to you, and to everyone at your table! Send them some snow, if you like.'],
    chips: [CARD, SNOWMAN],
  },
  {
    has: ['happy birthday', 'its my birthday', 'my birthday', 'how old are you', 'your birthday', 'your age'],
    say: ['I’m as old as the last snowfall, so every storm is my birthday. If it’s yours: many more, and big slices!'],
    chips: [STORM, CARD],
  },
  {
    has: ['i love you', 'love you', 'marry me', 'youre cute', 'you are cute', 'so cute', 'be my friend', 'hug'],
    say: ['Careful, I melt.', 'You’re warm. I like you, but not too close.'],
    chips: [['Build me a friend', '/snowman']],
  },
  {
    has: ['i love this', 'love it', 'love the snow', 'love this snow', 'like the snow', 'so cool', 'this is cool', 'very cool', 'awesome', 'amazing', 'beautiful', 'so pretty', 'very nice', 'nice work', 'good job', 'well done', 'wow', 'impressive', 'ramro'],
    say: ['Thank you! It’s all packed by hand. You can have it for your own site too.', 'That’s kind. I’d blush, but red means melting.'],
    chips: [['Put it on my site', '/snow'], ['Who made it?', '/links']],
  },
  {
    has: ['fuck', 'shit', 'stupid', 'idiot', 'dumb', 'you suck', 'this sucks', 'hate you', 'shut up', 'useless', 'boring page'],
    say: ['That’s cold. I like cold.', 'I’ve heard worse, mostly from dogs.', 'Throw it at a kite instead. It helps.'],
    chips: [GAME, ['Shake the page', '/shake']],
  },
  {
    only: ['lol', 'haha', 'hahaha', 'hehe', 'lmao', 'rofl', 'funny', 'very funny', 'good one', 'not funny', 'youre funny', 'you are funny'],
    say: ['I’d laugh along, but my mouth is coal.', 'I have more of those. That’s a promise and a warning.'],
    chips: [['Another one', '/joke']],
  },
  {
    only: ['ok', 'okay', 'k', 'yes', 'yeah', 'yep', 'yup', 'sure', 'cool', 'nice', 'alright', 'please', 'go on', 'lets go', 'huncha', 'hunchha'],
    say: ['Good. Which one?', 'Then let’s go. Pick something:'],
    chips: [SNOWMAN, GAME, STORM, CARD],
  },
  {
    only: ['no', 'nope', 'nah', 'no thanks', 'nothing', 'never mind', 'nevermind', 'idk', 'i dont know', 'dunno'],
    say: ['Fair enough. The snow doesn’t mind waiting.', 'Then we just watch it fall for a bit.'],
  },
  {
    only: ['test', 'testing', 'asdf', 'hello world', 'ping'],
    say: ['Loud and clear. The snow says hi.', 'It works. So do the snowballs.'],
    chips: [GAME, SNOWMAN],
  },
  {
    only: ['why', 'what', 'huh', 'really', 'hm', 'hmm', 'wait', 'wait what', 'i dont understand', 'i dont get it', 'what do you mean', 'this is weird', 'say something'],
    say: ['Snow does that to people.', 'Never mind me, I only talk. The fun is in the snow.'],
    chips: [SNOWMAN, GAME, JOKE],
  },
  {
    has: ['sorry', 'my bad'],
    say: ['No harm done. Snow forgives everything, usually by April.'],
  },
  {
    has: ['turn off the snow', 'turn the snow off', 'stop the snow', 'make it stop', 'no snow', 'too much snow', 'less snow', 'stop snowing', 'remove the snow', 'turn it off'],
    say: ['The snowflake button at the top turns the snow off, and lets you have less of it. Or we skip to spring.'],
    chips: [['Bring on spring', '/melt']],
  },
  {
    has: ['yeti', 'bigfoot'],
    say: ['A cousin of mine. Big feet, never writes.', 'You saw one? He says the same about you.'],
  },
  {
    has: ['santa', 'reindeer'],
    say: ['He came through last night. The reindeer looked at my nose for a very long time.'],
    chips: [CARD],
  },
  {
    has: ['weather', 'forecast', 'temperature', 'how cold', 'is it cold', 'is it snowing', 'will it snow'],
    say: ['In here: snow, with a chance of more snow. For out there, a window works better than I do.'],
    chips: [['More snow', '/storm'], ['Less snow', '/melt']],
  },
  {
    has: ['what time', 'the time', 'whats the date', 'what date', 'todays date', 'what day', 'which day'],
    say: ({ now }) => [`It is ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} on ${now.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}. I got that from your clock, I don’t have a wrist.`],
  },
  {
    has: ['mountain', 'mountains', 'machhapuchhre', 'machapuchare', 'machhapuchchhre', 'fishtail', 'fish tail', 'annapurna', 'himalaya', 'himalayas', 'everest', 'sagarmatha'],
    say: ['The one with two tips is Machhapuchhre, the Fishtail: 6,993 meters, sacred, and closed to climbers. The rest of the range back there is made up, so don’t pack your boots yet.'],
    chips: [['Put it on a postcard', '/postcard']],
  },
  {
    has: ['nepal', 'nepali', 'kathmandu', 'pokhara', 'dhaka topi'],
    say: ({ site }) => [`${site.from} is where this page was made. The cap with the woven pattern is a Dhaka topi, which people there wear on ordinary days and on the big ones.`],
    chips: [['Show me the topi', '/snowman topi'], ['Who made this?', '/links']],
  },
  {
    has: ['momo', 'momos', 'jhol'],
    say: ['Ten pieces, jhol on the side. I only get to look at them, because of the steam.'],
    chips: [['Buy the maker some', '/links']],
  },
  {
    has: ['chiya', 'tea', 'chai', 'coffee', 'hot chocolate', 'dal bhat', 'hungry', 'thirsty'],
    say: ['Milk tea with ginger, please. Put it outside until it has ice on it.', 'You go ahead. I’ll wait out here, where it’s nice and cold.'],
  },
  {
    has: ['what is snow', 'whats snow', 'why is snow white', 'snow white', 'how is snow made', 'what color is snow', 'what colour is snow'],
    say: ['A flake is as clear as ice. But it has so many edges that light bounces around between them until every color comes back out at once, and all colors together look white.'],
    chips: [['See it up close', '/storm']],
  },
  {
    has: ['bored', 'boring', 'entertain me', 'what should i do', 'what shall we do', 'what now', 'something fun', 'surprise me'],
    say: ['Kites. Thirty seconds, and all the snowballs you want.', 'Roll three balls and stack them. Then try a fourth, and see what happens to him.'],
    chips: [GAME, SNOWMAN, ['Shake the page', '/shake']],
  },
  {
    has: ['poem', 'haiku', 'poetry', 'a rhyme'],
    think: 'Counting syllables',
    say: POEMS,
    chips: [['Put it on a postcard', '/postcard'], JOKE],
  },
  {
    has: ['story', 'tell me something', 'once upon a time'],
    think: 'Moving closer to the fire. Not that close',
    say: STORIES,
    chips: [['Another one', 'Tell me a story'], JOKE],
  },
  {
    has: ['sing', 'song'],
    say: ['I would, but every time I hold a note, it freezes.'],
    chips: [['A poem then', 'Tell me a poem']],
  },
  {
    has: ['flip a coin', 'toss a coin', 'heads or tails'],
    think: 'Flipping a coin',
    say: () => [Math.random() < 0.5 ? '**Heads.** It landed in the snow, but I saw it.' : '**Tails.** It landed in the snow, but I saw it.'],
    chips: [['Again', 'Flip a coin']],
  },
  {
    has: ['roll a die', 'roll a dice', 'roll the dice', 'throw a dice', 'throw the dice', 'random number', 'pick a number'],
    think: 'Shaking the cup',
    say: () => [`**${1 + Math.floor(Math.random() * 6)}.** I rolled it myself, and rolling is what I’m good at.`],
    chips: [['Again', 'Roll a die']],
  },
  {
    has: ['meaning of life', 'sense of life'],
    say: ['Stay cool, roll with it, and don’t let anyone put a fourth ball on you.'],
  },
  {
    has: ['carrot', 'nose'],
    say: ['Hands off the carrot.', 'It’s a carrot, yes. No, you can’t have a bite.'],
  },
  {
    has: ['essay', 'homework', 'translate', 'summarize', 'summarise', 'write a letter', 'write an email', 'write an article', 'recipe', 'explain'],
    say: ['I could try, but it would be about snow. All of it.', 'That needs a head that isn’t packed snow. What I can offer:'],
    chips: [['A poem', 'Tell me a poem'], ['Code for the snow', '/snow'], CARD],
  },
];

/** Works out sums such as "what is 12 * (3 + 4)?". Returns null for anything that is not one. */
export function sum(text) {
  const written = text.toLowerCase().replace(/^\s*(whats|what’s|what's|what is|how much is|how many is|calculate|solve)\b/, '').replace(/[=?\s]+$/, '')
    .replace(/,(?=\d{3}\b)/g, '').replace(/%\s*of\b/g, '/100*').replace(/(?<=[\d)]\s*)[x×](?=\s*[\d(])/g, '*').replace(/÷/g, '/').trim();
  if (written.length > 80 || !/\d\s*[-+*/^]\s*[-(\d]/.test(written) || !/^[-+*/^().\d\s]+$/.test(written)) return null;
  const parts = written.match(/\d+(?:\.\d+)?|[-+*/^().]/g);
  let at = 0;
  const one = () => {
    const part = parts[at++];
    if (part === '-') return -one();
    if (part !== '(') return Number(part);
    const inside = add();
    return parts[at++] === ')' ? inside : NaN;
  };
  const power = () => {
    const base = one();
    if (parts[at] !== '^') return base;
    at++;
    return base ** power();
  };
  const times = () => {
    let value = power();
    while (parts[at] === '*' || parts[at] === '/') value = parts[at++] === '*' ? value * power() : value / power();
    return value;
  };
  const add = () => {
    let value = times();
    while (parts[at] === '+' || parts[at] === '-') value = parts[at++] === '+' ? value + times() : value - times();
    return value;
  };
  const value = add();
  return at < parts.length || Number.isNaN(value) ? null : value;
}

const COUNTING = {
  think: 'Counting on twigs',
  say({ text }) {
    const value = sum(text);
    if (!Number.isFinite(value)) return ['That one goes over the edge of the page and never comes back.'];
    const written = Number(value.toPrecision(12)).toLocaleString('en', { maximumFractionDigits: 8 });
    return [`**${written}.** Counted on twigs, so check it if there’s money in it.`, `That makes **${written}**. I ran out of fingers, but I’m fairly sure.`];
  },
};

/** For everything else. A shrug, with something to do. */
const SHRUG = {
  say: ({ text }) => [
    ...(/\p{L}/u.test(text) ? [] : ['My eyes are coal, so I don’t see much. Try it in words?']),
    ...(/\?\s*$|^\s*(who|what|when|where|why|how|which|can|could|is|are|do|does|did|should|will)\b/i.test(text)
      ? ['Good question for a library. I only know snow.', 'I’d have to ask the mountain, and it answers very slowly.', 'No idea. My whole education was one winter.', 'I could guess, but I’d rather throw a snowball.']
      : ['That one went over my hat.', 'I nodded, but I didn’t get that. Packed snow, you know.', 'Noted. In snow, so not for long.', 'My ears are under the scarf. Say it another way?']),
  ].map(line => `${line} Type \`/\` to see what I can do, or take one of these.`),
  chips: [SNOWMAN, GAME, STORM, CARD, JOKE, ['Get this snow', '/snow'], ['Shake the page', '/shake'], ['See his clothes', '/wardrobe']],
  some: 3,
};

const THINKING = ['Straightening the carrot', 'Shaking off some snow', 'Listening through the scarf'];

/** A message without the words that people hang on both ends, such as "hey there" and "ok snowman". */
const bare = text => plain(text).trim().replace(/^(oh|well|and|ok) (?=.)/, '').replace(/ (there|snowman|friend|buddy|mate|bro|dai|bhai|didi|everyone|all|again|to you|too|then|man)$/, '');

/**
 * What a message without a slash is about: a command, or something to chat about.
 * @returns {{ command: any, args: string } | { topic: Topic }}
 */
export function understand(text, commands) {
  const said = plain(text);
  const about = topic => topic.has?.some(words => said.includes(` ${words} `));
  if (about(CARE)) return { topic: CARE };
  const whole = topics.find(t => t.only?.includes(bare(text)));
  if (whole) return { topic: whole };
  if (sum(text) !== null) return { topic: COUNTING };
  const meant = guess(text, commands);
  if (meant?.sure) return meant;
  const topic = topics.find(about);
  return topic ? { topic } : meant ?? { topic: SHRUG };
}

const last = new Map();
/** Picks one of a few things, but not the one from last time. */
function pick(list, from) {
  const others = list.length > 1 ? list.filter(item => item !== last.get(from)) : list;
  const one = others[Math.floor(Math.random() * others.length)];
  last.set(from, one);
  return one;
}

/** The answer to a message about a topic. */
export function answerTo(text, topic, site) {
  const { say, think = pick(THINKING, THINKING), chips = [], some } = topic;
  const lines = typeof say === 'function' ? say({ text, site, now: new Date() }) : say;
  return { think, say: pick(lines, topic), chips: some ? [...chips].sort(() => Math.random() - 0.5).slice(0, some) : chips };
}
