import { ago, copy, el, save, store } from '../dom.js';
import { icon } from '../icons.js';
import { markdown } from '../markdown.js';

export const fresh = {
  name: 'new',
  title: 'Start a new chat',
  group: 'Chat',
  icon: 'plus',
  words: ['new chat', 'start over', 'clear the chat', 'reset', 'home'],
  // The chat itself takes care of this one.
  async run() {},
};

export const frozen = {
  name: 'frozen',
  title: 'Look at the answers you froze',
  group: 'Chat',
  icon: 'flake',
  words: ['freeze', 'saved', 'pinned', 'favorites', 'bookmarks', 'kept'],
  async run(reply, { chat, send }) {
    await reply.think('Opening the ice box');
    const kept = chat.frozen;
    if (!kept.length) {
      await reply.say('Nothing in here yet. Press **Freeze** under an answer and it stays, also when you delete the chat it came from.');
      reply.chips([['Get an answer worth keeping', '/snow']], send);
      return;
    }
    await reply.say(`${kept.length === 1 ? 'One answer' : `${kept.length} answers`}, still fresh.`);
    const box = el('div', { class: 'icebox' }, kept.map((item, i) => el('details', { class: 'frost', open: i === 0 },
      el('summary', {}, icon('flake'), el('b', {}, item.title), el('time', {}, ago(item.when))),
      el('div', { class: 'words' }, markdown(item.text, chat.links)),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'button', onclick: () => chat.visit(item) }, icon('out'), 'Go to the chat'),
        el('button', { type: 'button', class: 'button', onclick: () => copy(item.text) }, icon('copy'), 'Copy'),
        el('button', {
          type: 'button', class: 'button', onclick: e => {
            chat.frozen = chat.frozen.filter(f => f !== item);
            store.set('frozen', chat.frozen);
            e.currentTarget.closest('details').remove();
          },
        }, icon('drop'), 'Thaw')))));
    reply.show(box, kept.map(k => `- ${k.title}`).join('\n'));
  },
};

/** A chat as Markdown. */
export const asMarkdown = ({ title, messages }, name) => `# ${title}\n\n${messages.map(m => `**${m.role === 'user' ? 'You' : name}**\n\n${m.text}`).join('\n\n---\n\n')}\n`;

export const exportChat = {
  name: 'export',
  title: 'Take this chat with you as Markdown',
  group: 'Chat',
  icon: 'save',
  words: ['download', 'markdown', 'save chat', 'backup'],
  async run(reply, { chat, site, send }) {
    await reply.think('Wrapping it up');
    const { open } = chat;
    // Leave out the request for this export itself.
    const messages = open.messages.slice(0, open.messages.findLastIndex(m => m.role === 'user'));
    if (!messages.length) {
      await reply.say('There is nothing to export yet. Say something first, then come back.');
      reply.chips([['Build a snowman', '/snowman'], ['Get the snow', '/snow']], send);
      return;
    }
    const text = asMarkdown({ ...open, messages }, site.name);
    await reply.say(`${messages.length} messages, ready to go.`);
    reply.show(el('div', { class: 'row' },
      el('button', { type: 'button', class: 'button strong', onclick: () => save('wander-chat.md', new Blob([text], { type: 'text/markdown' })) }, icon('save'), 'Save'),
      el('button', { type: 'button', class: 'button', onclick: () => copy(text) }, icon('copy'), 'Copy')));
  },
};
