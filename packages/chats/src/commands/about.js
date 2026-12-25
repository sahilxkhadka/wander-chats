import { el } from '../dom.js';
import { icon } from '../icons.js';

/** A card for a project, on the home screen and in /projects. */
export const projectCard = project => el('a', { class: 'card', href: project.url, target: '_blank', rel: 'noopener' },
  el('img', { src: project.picture, alt: '', width: 800, height: 420, loading: 'lazy' }),
  el('div', {}, el('b', {}, project.name), el('span', {}, project.about)),
  icon('out'));

export const projects = {
  name: 'projects',
  title: 'See what else we are building',
  group: 'About',
  icon: 'folder',
  words: ['project', 'work', 'portfolio', 'wander picks', 'wander pixels', 'picks', 'pixels'],
  async run(reply, { site, send }) {
    await reply.think('Unrolling the map');
    await reply.say(`${site.by} makes things that wander. These two are live.`);
    reply.show(el('div', { class: 'cards' }, site.projects.map(projectCard)), site.projects.map(p => `- [${p.name}](${p.url}): ${p.about}`).join('\n'));
    reply.chips([['Where to find them', '/links'], ['Get this snow', '/snow']], send);
  },
};

export const links = {
  name: 'links',
  title: 'Find us elsewhere',
  group: 'About',
  icon: 'link',
  words: ['social', 'socials', 'contact', 'follow', 'github', 'tiktok', 'linkedin', 'twitter', 'who made this', 'who built this', 'about'],
  async run(reply, { site, send }) {
    await reply.think('Asking around');
    await reply.say(`${site.name} is made by **${site.by}** in ${site.from}. Say hello:`);
    reply.show(el('div', { class: 'people' }, site.links.map(link => el('a', { href: link.url, target: '_blank', rel: 'noopener' },
      icon(link.icon), el('b', {}, link.name), el('span', {}, link.label)))), site.links.map(l => `- [${l.name}](${l.url})`).join('\n'));
    reply.chips([['See the projects', '/projects']], send);
  },
};

export const help = {
  name: 'help',
  title: 'Everything you can type here',
  group: 'Chat',
  icon: 'help',
  words: ['commands', 'what can you do', 'what can i do', 'how does this work', 'menu', 'list'],
  async run(reply, { commands, send }) {
    await reply.think('Finding the list', 400);
    await reply.say('Pick one, or just say it in words, such as “build a snowman”. Small talk works too, as long as you like snow.');
    const groups = Object.entries(Object.groupBy?.(commands, c => c.group) ?? commands.reduce((all, c) => ({ ...all, [c.group]: [...(all[c.group] ?? []), c] }), {}));
    reply.show(el('div', { class: 'help' }, groups.map(([group, list]) => el('section', {}, el('h3', {}, group), list.map(c => el('button', { type: 'button', onclick: () => send(`/${c.name}`) },
      icon(c.icon ?? 'spark'), el('b', {}, `/${c.name}`), el('span', {}, c.title)))))), commands.map(c => `- \`/${c.name}\` ${c.title}`).join('\n'));
    await reply.say('**In the box:** `↑` brings back what you sent, `Tab` fills in a command, `Shift+Enter` starts a new line, `Esc` stops an answer.');
  },
};
