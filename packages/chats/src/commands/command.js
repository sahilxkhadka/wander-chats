// Make a command of your own. It is kept in this browser, and can be copied as a file for the project.

import { codeCard } from '../code.js';
import { copy, el, store, toast } from '../dom.js';
import { icon } from '../icons.js';

const DOES = {
  '': ['nothing to the snow', ''],
  snowman: ['build a snowman', 'weather.build();'],
  storm: ['start a storm', 'weather.here.storm(8);'],
  shake: ['shake the page', 'weather.here.shake();'],
  melt: ['melt everything', 'weather.here.melt();'],
};
const EXAMPLE = {
  name: 'chiya', title: 'Put the kettle on', think: 'Boiling the milk', does: 'snowman',
  says: 'Two spoons of tea, one of sugar, a little ginger. **Five minutes**, then come inside.',
  code: 'setTimeout(() => alert(\'Chiya is ready\'), 5 * 60 * 1000);',
};

/** Turns what someone filled in into a command that works like the built-in ones. */
export function fromData(data) {
  return {
    name: data.name,
    title: data.title || 'My own command',
    group: 'Yours',
    icon: 'plug',
    own: true,
    async run(reply, { weather, send, replay }) {
      await reply.think(data.think || 'One moment');
      if (!replay) {
        if (data.does === 'snowman') weather.build();
        else if (data.does) weather.here[data.does]();
      }
      if (data.says) await reply.say(data.says);
      if (data.code) await reply.code([{ name: 'code', lang: 'js', code: data.code }]);
      reply.chips([['Change this command', `/command ${data.name}`]], send);
    },
  };
}

const text = value => (/[\n`$\\]/.test(value) ? `\`${value.replace(/[`\\]|\$\{/g, m => `\\${m}`)}\`` : value.includes("'") ? JSON.stringify(value) : `'${value}'`);

/** The same command as a file for packages/chats/src/commands. */
export function asFile(data) {
  const steps = [
    `    await reply.think(${text(data.think || 'One moment')});`,
    DOES[data.does]?.[1] && `    if (!replay) ${DOES[data.does][1]}`,
    data.says && `    await reply.say(${text(data.says)});`,
    data.code && `    await reply.code([{ name: 'code', lang: 'js', code: ${text(data.code)} }]);`,
  ].filter(Boolean).join('\n');
  const needs = DOES[data.does]?.[1] ? '{ weather, replay }' : '';
  return `export default {
  name: '${data.name}',
  title: ${text(data.title || 'My own command')},
  group: 'Community',
  icon: 'spark',
  async run(reply${needs && `, ${needs}`}) {
${steps}
  },
};
`;
}

export const own = () => store.get('commands', []).map(fromData);

export default {
  name: 'command',
  title: 'Make a “/” command of your own',
  group: 'Make',
  icon: 'plug',
  args: '[name]',
  words: ['make a command', 'my own', 'own command', 'new command', 'extend', 'plugin'],
  async run(reply, { args, send, commands }) {
    const saved = store.get('commands', []);
    const data = { ...(saved.find(c => c.name === args.toLowerCase()) ?? EXAMPLE) };
    const known = saved.some(c => c.name === data.name);
    await reply.think('Clearing the workbench');
    await reply.say(known ? `This is \`/${data.name}\`. Change what you like.` : 'Fill this in and it works right away, in this browser. Here is one to start from.');

    const file = codeCard([{ name: `${data.name}.js`, lang: 'js', code: asFile(data) }]);
    const sync = () => file.set(0, asFile(data));
    const field = (label, name, { long = false, hint = '' } = {}) => {
      const input = el(long ? 'textarea' : 'input', {
        value: data[name] ?? '', placeholder: hint, spellcheck: name !== 'code' && name !== 'name', autocapitalize: name === 'name' || name === 'code' ? 'off' : 'sentences', ...(long ? { rows: 2 } : {}),
        class: name === 'code' ? 'mono' : '',
        oninput: () => {
          if (name === 'name') input.value = input.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20);
          data[name] = input.value;
          sync();
        },
      });
      return el('label', { class: 'field' }, el('span', {}, label), input);
    };
    const problem = el('p', { class: 'note bad', role: 'status' });
    const add = () => {
      const taken = commands.find(c => c.name === data.name && !c.own);
      problem.textContent = !/^[a-z][a-z0-9-]+$/.test(data.name) ? 'Give it a name of two letters or more.'
        : taken ? `/${data.name} is taken. Pick another name.` : '';
      if (problem.textContent) return;
      store.set('commands', [data, ...store.get('commands', []).filter(c => c.name !== data.name)].map(c => ({ ...c })));
      toast(`/${data.name} is ready. Type / to find it.`);
      send(`/${data.name}`);
    };
    reply.show(el('div', { class: 'workbench' },
      field('Name', 'name'),
      field('What it is for', 'title'),
      field('While it works', 'think'),
      el('label', { class: 'field' }, el('span', {}, 'And also'), el('select', {
        onchange: e => {
          data.does = e.target.value;
          sync();
        },
      }, Object.entries(DOES).map(([value, [label]]) => el('option', { value, selected: value === data.does }, label)))),
      field('What it says', 'says', { long: true }),
      field('Code it hands out', 'code', { long: true, hint: 'Leave this empty for none' }),
      problem,
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'button strong', onclick: add }, icon('check'), known ? 'Save it' : 'Add it'),
        el('button', { type: 'button', class: 'button', onclick: () => copy(asFile(data), 'Copied as a file') }, icon('copy'), 'Copy as a file'),
        known && el('button', {
          type: 'button', class: 'button', onclick: () => {
            store.set('commands', store.get('commands', []).filter(c => c.name !== data.name));
            toast(`/${data.name} is gone`);
          },
        }, icon('trash'), 'Remove it'))), 'A form for a new command');
    await reply.say('Is it good enough for everyone? This is the same command as a file for the project:');
    reply.show(file.node);
    reply.chips([['Draw an outfit instead', '/outfit'], ['See all commands', '/help']], send);
  },
};
