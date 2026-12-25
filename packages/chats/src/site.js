// Everything that is about a person rather than about the app. Forking? Start here.

export default {
  name: 'Wander Chats',
  by: 'Sahil Khadka',
  from: 'Nepal',

  // The address of the repository. The app only shows links to it once this is set.
  source: 'https://github.com/sahilxkhadka/wander-chats',

  // Set this to true once wander-snow and wander-chats are on npm. Until then the app says that
  // the code it hands out has to wait for that.
  published: true,

  // Shown on the home screen and by /projects. Pictures live in assets/, at about 800 by 420 pixels.
  projects: [
    {
      name: 'Wander Picks',
      about: 'Gaming gear and tech reviews, with prices in Nepal',
      url: 'https://picks.wanderpx.com',
      picture: 'assets/wander-picks.jpg',
    },
    {
      name: 'Wander Pixels',
      about: 'Real photos of cafes, food and trails, plus link-in-bio pages',
      url: 'https://wanderpx.com',
      picture: 'assets/wander-pixels.jpg',
    },
  ],

  // Shown at the bottom of the home screen and by /links. Icons are named in icons.js.
  links: [
    { name: 'Website', icon: 'globe', url: 'https://www.sahilkhadka.com.np', label: 'sahilkhadka.com.np' },
    { name: 'GitHub', icon: 'github', url: 'https://github.com/sahilxkhadka', label: 'sahilxkhadka' },
    { name: 'TikTok', icon: 'tiktok', url: 'https://www.tiktok.com/@sahilxkhadka', label: '@sahilxkhadka' },
    { name: 'LinkedIn', icon: 'linkedin', url: 'https://www.linkedin.com/in/sahil-khadka', label: 'sahil-khadka' },
    { name: 'X', icon: 'x', url: 'https://x.com/sahilkhadka15', label: '@sahilkhadka15' },
    { name: 'Wander Pixels', icon: 'peaks', url: 'https://wanderpx.com/@sahilxkhadka', label: '@sahilxkhadka' },
    { name: 'Goodreads', icon: 'goodreads', url: 'https://www.goodreads.com/user/show/184758693-sahil-khadka', label: 'Sahil Khadka' },
    { name: 'Buy me momo', icon: 'momo', url: 'https://buymemomo.com/sahilixkhadka', label: 'sahilixkhadka' },
  ],

  // Greetings for the home screen. One is picked for the time of day, or when a snowman just fell apart.
  greetings: {
    night: ['Still up? So is the moon', 'Quiet snow, big ideas', 'Kettle on, lights low'],
    morning: ['Good morning, wanderer', 'Fresh snow, fresh start', 'Tea first, then questions'],
    day: ['Where shall we wander?', 'Namaste, what’s on the trail?', 'Snow’s falling. Ideas too?'],
    evening: ['Good evening, wanderer', 'Long day? Pull up a chair', 'Long shadows, hot momo'],
    fallen: ['One ball too many', 'He had a good run', 'Well, that’s a heap'],
  },
};
