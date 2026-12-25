// The message box: typing, the "/" menu and the send button.

import { $, el, store } from './dom.js';
import { icon } from './icons.js';
import { suggest } from './slash.js';

const TOUCH = matchMedia('(pointer: coarse)');

export class Composer {
  /** @param {{ commands: () => any[], weather: import('./weather.js').Weather, onSend: Function, onStop: () => void }} options */
  constructor({ commands, weather, onSend, onStop }) {
    Object.assign(this, { commands, weather, onSend, onStop });
    this.form = $('composer');
    this.box = $('message');
    this.menu = $('slash');
    this.offer = null;
    this.chosen = 0;
    this.busy = false;
    this.history = -1;
    this.sent = store.get('sent', []);

    this.box.addEventListener('input', () => {
      this.history = -1;
      this.changed();
      this.dust();
    });
    this.box.addEventListener('keydown', e => this.key(e));
    this.box.addEventListener('blur', () => setTimeout(() => {
      if (!this.form.contains(document.activeElement)) this.close();
    }, 120));
    addEventListener('resize', () => this.offer && this.paint());
    this.form.addEventListener('submit', e => {
      e.preventDefault();
      if (this.busy) this.onStop();
      else this.send();
    });
    this.form.addEventListener('click', e => {
      if (e.target === this.form) this.box.focus();
    });
    $('open-commands').addEventListener('click', () => {
      if (this.offer) {
        this.close();
        return;
      }
      if (!this.box.value.startsWith('/')) this.box.value = '/';
      this.box.focus();
      this.changed();
    });
    this.box.value = store.get('draft', '');
    this.changed({ quiet: true });
  }

  placeholder(inChat) {
    const say = inChat ? 'Say “start a storm”' : 'Say “build a snowman”';
    this.box.placeholder = innerWidth < 480 ? `${say} or type /` : `${say}, or type / for commands`;
  }

  setBusy(busy) {
    this.busy = busy;
    this.changed({ quiet: true });
  }

  set value(text) {
    this.box.value = text;
    this.changed({ quiet: true });
  }

  focus() {
    if (!TOUCH.matches) this.box.focus({ preventScroll: true });
  }

  changed({ quiet = false } = {}) {
    const { box } = this;
    box.style.height = 'auto';
    box.style.height = `${Math.min(box.scrollHeight, innerHeight * 0.36)}px`;
    const send = $('send');
    const state = this.busy ? 'stop' : 'up';
    if (send.dataset.state !== state) {
      send.dataset.state = state;
      send.replaceChildren(icon(state));
      send.setAttribute('aria-label', this.busy ? 'Stop' : 'Send');
    }
    send.disabled = !this.busy && !box.value.trim();
    store.set('draft', box.value);
    if (!quiet) this.look();
  }

  /** Typing shakes a little snow loose above the caret. */
  dust() {
    const { box, weather } = this;
    if (!weather.snow) return;
    const line = box.value.slice(0, box.selectionStart).split('\n').pop();
    const style = getComputedStyle(box);
    const pen = (this.pen ??= document.createElement('canvas').getContext('2d'));
    pen.font = `${style.fontSize} ${style.fontFamily}`;
    const rect = box.getBoundingClientRect();
    const inside = rect.width - parseFloat(style.paddingLeft) * 2;
    weather.snow.nudge(rect.left + parseFloat(style.paddingLeft) + (pen.measureText(line).width % inside), rect.top);
  }

  // ---------------------------------------------------------------- the "/" menu

  look() {
    const offer = suggest(this.box.value, this.commands());
    if (!offer) {
      this.close();
      return;
    }
    this.offer = offer;
    this.chosen = 0;
    this.paint();
  }

  paint() {
    const { offer, menu, box } = this;
    const rows = [];
    let group = '';
    offer.items.forEach((item, i) => {
      if (offer.kind === 'commands' && this.box.value === '/' && item.group !== group) {
        group = item.group;
        rows.push(el('div', { class: 'slash-group', role: 'presentation' }, group));
      }
      const chosen = i === this.chosen;
      const row = el('div', {
        class: 'slash-row', role: 'option', id: `slash-${i}`, 'aria-selected': String(chosen),
        onpointermove: () => i !== this.chosen && this.choose(i),
        // Keep the focus in the box, so that typing can go on.
        onpointerdown: e => e.preventDefault(),
        onclick: () => this.take(i),
      }, offer.kind === 'commands'
        ? [icon(item.icon ?? 'spark'), el('b', {}, `/${item.name}`), el('span', {}, item.title), item.args && el('em', {}, item.args)]
        : [icon(offer.command.icon ?? 'spark'), el('b', {}, item.value), el('span', {}, item.label)]);
      rows.push(row);
    });
    menu.replaceChildren(...rows);
    menu.hidden = false;
    // Open towards the side with more room.
    const rect = this.form.getBoundingClientRect();
    const above = rect.top - 8, below = innerHeight - rect.bottom - 8;
    const up = above > below;
    Object.assign(menu.style, {
      left: `${rect.left}px`, width: `${rect.width}px`,
      top: up ? '' : `${rect.bottom + 8}px`, bottom: up ? `${innerHeight - rect.top + 8}px` : '',
      maxHeight: `${Math.max(150, Math.min(400, (up ? above : below) - 10))}px`,
    });
    box.setAttribute('aria-expanded', 'true');
    this.choose(this.chosen);
  }

  choose(i) {
    this.chosen = i;
    this.menu.querySelectorAll('[role=option]').forEach((row, at) => {
      const on = at === i;
      row.setAttribute('aria-selected', String(on));
      if (on) row.scrollIntoView({ block: 'nearest' });
    });
    this.box.setAttribute('aria-activedescendant', `slash-${i}`);
  }

  /** Runs the chosen command, or fills it in when it needs more words. */
  take(i, { run = true } = {}) {
    const { offer } = this;
    const item = offer.items[i];
    if (offer.kind === 'options') {
      this.box.value = `/${offer.command.name} ${item.value}`;
    } else if (!run || item.needs) {
      this.box.value = `/${item.name} `;
      this.box.focus();
      this.changed();
      return;
    } else {
      this.box.value = `/${item.name}`;
    }
    this.close();
    if (run) this.send();
    else this.changed({ quiet: true });
  }

  close() {
    if (!this.offer) return;
    this.offer = null;
    this.menu.hidden = true;
    this.box.setAttribute('aria-expanded', 'false');
    this.box.removeAttribute('aria-activedescendant');
  }

  key(e) {
    if (e.isComposing) return;
    if (this.offer) {
      const count = this.offer.items.length;
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step) {
        e.preventDefault();
        this.choose((this.chosen + step + count) % count);
        return;
      }
      if (e.key === 'Tab' && !e.shiftKey) {
        e.preventDefault();
        this.take(this.chosen, { run: false });
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.close();
        if (this.box.value === '/') this.value = '';
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (!this.busy) this.take(this.chosen);
        return;
      }
    }
    if (e.key === 'Enter' && !e.shiftKey && !(TOUCH.matches && innerWidth < 700)) {
      e.preventDefault();
      if (!this.busy) this.send();
      return;
    }
    // The arrow keys go back through what was sent, as in a terminal.
    if ((e.key === 'ArrowUp' && (!this.box.value || this.history >= 0)) || (e.key === 'ArrowDown' && this.history >= 0)) {
      const next = this.history + (e.key === 'ArrowUp' ? 1 : -1);
      if (next >= this.sent.length) return;
      e.preventDefault();
      this.history = next;
      this.value = next < 0 ? '' : this.sent[next];
      this.box.setSelectionRange(this.box.value.length, this.box.value.length);
    }
  }

  // ---------------------------------------------------------------- sending

  send(text = this.box.value.trim()) {
    if (this.busy || !text) return;
    this.sent = [text, ...this.sent.filter(t => t !== text)].slice(0, 30);
    store.set('sent', this.sent);
    this.history = -1;
    this.box.value = '';
    this.close();
    this.changed({ quiet: true });
    this.onSend(text);
  }
}
