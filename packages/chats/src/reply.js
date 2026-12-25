// A reply that is being written: a line that says what is going on, then words that arrive a few at
// a time, then things to use.

import { codeCard } from './code.js';
import { calm, el, wait } from './dom.js';
import { markdown } from './markdown.js';

/** Thrown inside a reply when the person presses stop. */
export class Stopped extends Error {
  constructor() {
    super('Stopped');
    this.name = 'Stopped';
  }
}

export class Reply {
  /**
   * @param {{ signal?: AbortSignal, instant?: boolean, grew?: () => void, links?: object }} [options]
   *   `instant` shows everything at once, for old chats that are opened again
   */
  constructor({ signal, instant = false, grew = () => {}, links = {} } = {}) {
    this.signal = signal;
    this.instant = instant || calm();
    this.grew = grew;
    this.links = links;
    this.node = el('div', { class: 'reply' });
    this.said = [];
    this.waiting = null;
  }

  /** Everything said so far as Markdown, for copying and exporting. */
  get text() {
    return this.said.join('\n\n');
  }

  go() {
    if (this.signal?.aborted) throw new Stopped();
  }

  async pause(ms) {
    if (!this.instant) await wait(ms, this.signal);
    this.go();
  }

  /** Shows a line such as "Packing the snow" until something is said. */
  async think(label, ms = 650) {
    if (this.instant) return;
    this.quiet();
    this.waiting = el('div', { class: 'thinking' }, el('span', { class: 'balls', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')), el('span', {}, label));
    this.node.append(this.waiting);
    this.grew();
    await this.pause(ms);
  }

  quiet() {
    this.waiting?.remove();
    this.waiting = null;
  }

  /** Writes Markdown, a few words at a time. */
  async say(text) {
    this.quiet();
    const block = el('div', { class: 'words' });
    this.node.append(block);
    this.said.push(text);
    if (!this.instant) {
      const words = text.match(/\s*\S+/g) ?? [];
      let shown = '';
      for (let i = 0; i < words.length;) {
        const several = 1 + Math.floor(Math.random() * 3);
        shown += words.slice(i, i + several).join('');
        i += several;
        block.replaceChildren(...markdown(shown, this.links));
        this.grew();
        await this.pause(18 + Math.random() * 34 + (/[.!?]$/.test(shown) ? 60 : 0));
      }
    }
    block.replaceChildren(...markdown(text, this.links));
    this.grew();
    return block;
  }

  /** Shows words from an earlier visit, all at once. */
  write(text) {
    if (!text) return;
    this.said.push(text);
    this.node.append(el('div', { class: 'words' }, markdown(text, this.links)));
  }

  /** Writes a code card line by line. Takes the same options as `codeCard`. */
  async code(files, options) {
    this.quiet();
    const whole = files.map(f => f.code);
    this.said.push(files.map(f => `\`\`\`${f.lang ?? ''}\n${f.code}\n\`\`\``).join('\n\n'));
    const card = codeCard(files, options);
    if (!this.instant) card.set(0, '');
    this.node.append(card.node);
    if (!this.instant) {
      const lines = whole[0].split('\n');
      const step = Math.max(1, Math.round(lines.length / 26));
      for (let i = step; i < lines.length + step; i += step) {
        card.set(0, lines.slice(0, i).join('\n'));
        this.grew();
        await this.pause(24);
      }
    }
    card.set(0, whole[0]);
    this.grew();
    return card;
  }

  /** Puts something of your own into the reply: controls, a picture, a game. */
  show(node, asText = '') {
    this.quiet();
    node.classList.add('rise');
    this.node.append(node);
    if (asText) this.said.push(asText);
    this.grew();
    return node;
  }

  /** Suggestions for what to do next. */
  chips(items, send) {
    this.node.append(el('div', { class: 'chips rise' }, items.map(item => {
      const [label, text] = Array.isArray(item) ? item : [item, item];
      return el('button', { type: 'button', class: 'chip', onclick: () => send(text) }, label);
    })));
    this.grew();
  }
}
