// The conversation: what was said, how it is shown, and who answers.

import { $, ago, calm, copy, el, store, toast } from './dom.js';
import { icon, mark } from './icons.js';
import { Reply, Stopped } from './reply.js';
import { parse, similar } from './slash.js';
import { answerTo, understand } from './talk.js';

const KEEP = 40;

export class Chat {
  /** @param {{ commands: () => any[], weather: import('./weather.js').Weather, site: any }} parts */
  constructor({ commands, weather, site }) {
    Object.assign(this, { commands, weather, site });
    this.chats = store.get('chats', []);
    this.frozen = store.get('frozen', []);
    this.open = null;
    this.running = null;
    this.secret = false;
    this.scroller = $('log');
    this.list = $('messages');
    this.pinned = true;
    this.scroller.addEventListener('scroll', () => {
      const { scrollTop, scrollHeight, clientHeight } = this.scroller;
      this.pinned = scrollHeight - scrollTop - clientHeight < 60;
      $('to-end').hidden = this.pinned;
    }, { passive: true });
    $('to-end').addEventListener('click', () => this.toEnd(true));
    this.send = this.send.bind(this);
    this.links = {
      isCommand: text => Boolean(this.find(parse(text)?.name)),
      onCommand: this.send,
    };
  }

  find(name) {
    return this.commands().find(c => c.name === name);
  }

  // ---------------------------------------------------------------- moving around

  home() {
    this.stop();
    this.open = null;
    this.glide(() => {
      document.body.className = 'home';
      this.list.replaceChildren();
    });
    $('title').textContent = this.secret ? 'Off the record' : '';
    this.composer.placeholder(false);
    this.settle();
  }

  show(chat) {
    this.stop();
    this.open = chat;
    this.glide(() => {
      document.body.className = 'talk';
      this.list.replaceChildren(...chat.messages.map((message, i) => this.view(message, i)));
    });
    $('title').textContent = chat.title;
    this.composer.placeholder(true);
    this.settle();
    this.toEnd();
  }

  /** Moves the message box to its new place in one smooth motion, snow and all. */
  glide(change) {
    const box = $('composer');
    const from = box.getBoundingClientRect();
    change();
    const to = box.getBoundingClientRect();
    const dx = from.left - to.left, dy = from.top - to.top;
    if (!from.width || calm() || Math.abs(dy) < 4) return;
    const start = performance.now();
    const step = now => {
      const left = (1 - Math.min(1, Math.max(0, now - start) / 560)) ** 4;
      box.style.transform = left ? `translate(${dx * left}px, ${dy * left}px)` : '';
      this.weather.snow?.follow();
      if (left) requestAnimationFrame(step);
    };
    step(start);
  }

  toEnd(smooth = false) {
    this.pinned = true;
    this.scroller.scrollTo({ top: this.scroller.scrollHeight, behavior: smooth && !calm() ? 'smooth' : 'instant' });
  }

  grew() {
    if (this.pinned) this.scroller.scrollTop = this.scroller.scrollHeight;
  }

  /** Snow lies on the project cards at home, on the newest messages in a chat, and along the bottom of the window. */
  settle() {
    const places = this.open
      ? [...this.list.querySelectorAll('.said, .frosted')].slice(-7).map(e => [e, 7])
      : [...document.querySelectorAll('#projects .card')].map(e => [e, 9]);
    this.weather.settleOn(places);
    this.weather.groundIn(this.open ? 22 : innerHeight - $('links').getBoundingClientRect().bottom);
  }

  // ---------------------------------------------------------------- sending and answering

  send(text) {
    if (this.running) this.stop();
    if (this.editing !== undefined && this.open) {
      this.open.messages.length = this.editing;
      [...this.list.children].slice(this.editing).forEach(node => node.remove());
    }
    this.editing = undefined;
    const { command, args } = this.meaning(text);
    if (command?.name === 'new') {
      this.home();
      return;
    }
    if (!this.open) this.show({ id: Date.now().toString(36), title: (command && !args ? command.title : text).slice(0, 60), at: Date.now(), messages: [], secret: this.secret });
    const message = { role: 'user', text };
    this.open.messages.push(message);
    this.list.append(this.view(message, this.open.messages.length - 1));
    this.settle();
    this.answer();
  }

  /** What a message asks for: a command, a mistyped one, or a little chat. */
  meaning(text) {
    const typed = parse(text);
    if (!typed) return understand(text, this.commands());
    const command = this.find(typed.name);
    return command ? { command, args: typed.args } : { unknown: typed.name };
  }

  async answer() {
    const chat = this.open;
    const question = chat.messages[chat.messages.length - 1];
    const stop = new AbortController();
    this.running = stop;
    this.composer.setBusy(true);
    const reply = new Reply({ signal: stop.signal, grew: () => this.open === chat && this.grew(), links: this.links });
    const holder = el('article', { class: 'answer' }, mark(), reply.node);
    this.list.append(holder);
    this.toEnd(true);

    const { command, args = '', unknown, topic } = this.meaning(question.text);
    const message = { role: 'assistant', text: '' };
    try {
      if (command) {
        Object.assign(message, { command: command.name, args });
        await this.run(command, message, reply);
      } else if (unknown) {
        await this.unknown(unknown, reply);
      } else {
        await this.talk(question.text, topic, reply);
      }
    } catch (error) {
      if (error instanceof Stopped || stop.signal.aborted) {
        message.stopped = true;
      } else {
        message.error = error.message;
        console.error(error);
      }
    }
    reply.quiet();
    message.text = reply.text;
    chat.messages.push(message);
    chat.at = Date.now();
    this.save(chat);
    if (this.running === stop) {
      this.running = null;
      this.composer.setBusy(false);
    }
    if (this.open === chat) {
      this.finish(holder, message, chat.messages.length - 1);
      this.settle();
      this.grew();
    }
  }

  run(command, message, reply, { replay = false } = {}) {
    const chat = this.open;
    return command.run(reply, {
      args: message.args ?? '',
      replay,
      weather: this.weather,
      chat: this,
      site: this.site,
      commands: this.commands(),
      send: this.send,
      // What a command wants to get back as `args` when this chat is opened again.
      remember: args => {
        message.args = args;
        if (chat.messages.includes(message)) this.save(chat);
      },
    });
  }

  async talk(text, topic, reply) {
    const { think, say, chips } = answerTo(text, topic, this.site);
    if (think) await reply.think(think);
    await reply.say(say);
    if (chips.length) reply.chips(chips, this.send);
  }

  async unknown(name, reply) {
    const near = similar(name, this.commands());
    await reply.say(`There is no \`/${name}\` yet.${near.length ? ` Did you mean ${near.length > 1 ? 'one of these' : 'this one'}?` : ''} You can also make it yourself with \`/command\`.`);
    reply.chips(near.length ? near.map(c => `/${c.name}`) : ['/help', '/command'], this.send);
  }

  stop() {
    this.running?.abort();
    this.running = null;
    this.composer?.setBusy(false);
  }

  save(chat) {
    if (chat.secret) return;
    this.chats = [chat, ...this.chats.filter(c => c !== chat)].slice(0, KEEP);
    store.set('chats', this.chats);
  }

  remove(chat) {
    this.chats = this.chats.filter(c => c !== chat);
    store.set('chats', this.chats);
    if (this.open === chat) this.home();
  }

  // ---------------------------------------------------------------- showing messages

  view(message, i) {
    if (message.role === 'user') {
      return el('div', { class: 'question' },
        el('div', { class: 'said' }, message.text),
        el('div', { class: 'acts' },
          this.act('pencil', 'Edit', () => this.edit(i)),
          this.act('copy', 'Copy', () => copy(message.text))));
    }
    const reply = new Reply({ instant: true, links: this.links, grew: () => this.grew() });
    const holder = el('article', { class: 'answer' }, mark(), reply.node);
    const command = message.command && this.find(message.command);
    const done = () => {
      this.finish(holder, message, i);
      this.grew();
      this.settle();
    };
    if (command) this.run(command, message, reply, { replay: true }).then(done, done);
    else {
      reply.write(message.text);
      done();
    }
    return holder;
  }

  act(name, label, run) {
    return el('button', { type: 'button', class: 'act', title: label, 'aria-label': label, onclick: run }, icon(name));
  }

  finish(holder, message, i) {
    const last = i === this.open?.messages.length - 1;
    if (message.stopped) holder.append(el('p', { class: 'note' }, 'Stopped.'));
    if (message.error) holder.append(el('p', { class: 'note bad' }, message.error));
    const { open } = this;
    const isFrozen = () => this.frozen.some(f => f.chat === open?.id && f.at === i);
    const freeze = el('button', { type: 'button', class: 'act freeze', 'aria-pressed': 'false' }, icon('flake'), el('span', {}));
    const paint = () => {
      const on = isFrozen();
      freeze.setAttribute('aria-pressed', String(on));
      freeze.lastChild.textContent = on ? 'Frozen' : 'Freeze';
      freeze.title = on ? 'Thaw this answer' : 'Keep this answer, find it with /frozen';
      holder.classList.toggle('frosted', on);
    };
    freeze.addEventListener('click', () => {
      this.freeze(message, i, !isFrozen());
      paint();
      this.settle();
    });
    paint();
    holder.append(el('div', { class: 'acts' },
      message.text ? this.act('copy', 'Copy', () => copy(message.text)) : null,
      last ? this.act('retry', 'Try again', () => this.again()) : null,
      message.text ? freeze : null));
    if (last) [...this.list.querySelectorAll('.act[title="Try again"]')].slice(0, -1).forEach(b => b.remove());
  }

  again() {
    const { open } = this;
    if (!open || this.running) return;
    while (open.messages.length && open.messages[open.messages.length - 1].role === 'assistant') {
      open.messages.pop();
      this.list.lastElementChild.remove();
    }
    this.answer();
  }

  /** Puts a question back into the box. Sending it replaces everything from there on. */
  edit(i) {
    this.stop();
    this.composer.value = this.open.messages[i].text;
    this.editing = i;
    $('message').focus();
    toast('Change it and send. The chat goes on from there.');
  }

  freeze(message, i, on) {
    const { open } = this;
    this.frozen = this.frozen.filter(f => !(f.chat === open.id && f.at === i));
    if (on) {
      this.frozen.unshift({ chat: open.id, at: i, title: open.title, text: message.text, when: Date.now() });
      this.frozen.length = Math.min(this.frozen.length, 60);
    }
    store.set('frozen', this.frozen);
  }

  /** Opens the chat a frozen answer came from. */
  visit(kept) {
    const chat = this.chats.find(c => c.id === kept.chat);
    if (!chat) {
      toast('That chat was deleted. The frozen answer is still in /frozen.');
      return;
    }
    if (this.open !== chat) this.show(chat);
    requestAnimationFrame(() => this.list.children[kept.at]?.scrollIntoView({ block: 'center', behavior: calm() ? 'instant' : 'smooth' }));
  }

  // ---------------------------------------------------------------- the sidebar

  sidebar(close) {
    const row = (chat, text, name, go) => el('button', { type: 'button', class: 'side-row', onclick: () => {
      go();
      close();
    } }, name && icon(name), el('span', {}, text), chat && el('time', {}, ago(chat.at)));
    $('side-frozen').replaceChildren(...(this.frozen.length ? [
      el('h2', {}, 'Frozen'),
      ...this.frozen.slice(0, 6).map(f => row(null, f.text.replace(/[#*`>|]/g, '').replace(/\s+/g, ' ').slice(0, 60), 'flake', () => this.visit(f))),
    ] : []));
    $('side-chats').replaceChildren(el('h2', {}, 'Chats'), ...(this.chats.length
      ? this.chats.map(chat => el('div', { class: chat === this.open ? 'side-item open' : 'side-item' },
        row(chat, chat.title, '', () => this.show(chat)),
        el('button', { type: 'button', class: 'side-delete', 'aria-label': `Delete ${chat.title}`, onclick: () => {
          this.remove(chat);
          this.sidebar(close);
        } }, icon('trash'))))
      : [el('p', {}, 'Your chats will show up here. They stay in this browser.')]));
  }
}
