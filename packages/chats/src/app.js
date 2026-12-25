// Puts the pieces together: the page, the snow, the message box and the conversation.

import { Chat } from './chat.js';
import { allCommands } from './commands/index.js';
import { projectCard } from './commands/about.js';
import { Composer } from './composer.js';
import { $, calm, el } from './dom.js';
import { icon, mark } from './icons.js';
import site from './site.js';
import { Weather } from './weather.js';

const STARTERS = [['snowman', 'Build a snowman', '/snowman'], ['code', 'Get this snow', '/snow'], ['target', 'Play a round', '/toss'], ['card', 'Make a postcard', '/postcard']];

// ---------------------------------------------------------------- the page

for (const [id, name] of [['open-side', 'sidebar'], ['close-side', 'sidebar'], ['secret', 'tracks'], ['open-commands', 'slash'], ['send', 'up'], ['to-end', 'down']]) $(id).append(icon(name));
const [first, ...others] = site.name.split(' ');
$('brand').append(mark('', { small: true }), el('span', { class: 'wordmark' }, first, el('i', {}, others.join(''))));
$('brand').setAttribute('aria-label', site.name);
$('new-chat').append(icon('plus'), el('span', {}, 'New chat'));
document.querySelector('#projects .cards').append(...site.projects.map(projectCard));
$('links').append(
  el('nav', { 'aria-label': 'Social links' }, site.links.map(link => el('a', { href: link.url, target: '_blank', rel: 'noopener', 'aria-label': link.name, title: link.name }, icon(link.icon)))),
  el('p', {}, el('span', {}, `Made by ${site.by} in ${site.from}.`),
    site.source && [' ', el('a', { href: site.source, target: '_blank', rel: 'noopener' }, 'Open source'), '.']),
);

let greeting = '';
const timeOfDay = (hour = new Date().getHours()) => (hour < 5 || hour > 21 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'day' : 'evening');
function greet(time = timeOfDay()) {
  const fresh = site.greetings[time].filter(g => g !== greeting);
  greeting = fresh[Math.floor(Math.random() * fresh.length)];
  $('hello').replaceChildren(mark(), el('span', {}, greeting));
}
greet();

// ---------------------------------------------------------------- the parts

const weather = new Weather();
const chat = new Chat({ commands: allCommands, weather, site });
const composer = new Composer({ commands: allCommands, weather, onSend: text => chat.send(text), onStop: () => chat.stop() });
chat.composer = composer;
composer.placeholder(false);
chat.settle();
weather.begin();

$('starters').append(...STARTERS.map(([name, label, text]) => el('button', { type: 'button', class: 'chip', onclick: () => chat.send(text) }, icon(name), label)));

// A snowball on the greeting gets you another one. A snowman who falls apart gets a few kind words.
weather.watch((type, { element, replaced } = {}) => {
  if (type === 'collapse' && !replaced) greet('fallen');
  if (type !== 'hit' || element !== $('hello')) return;
  greet();
  if (!calm()) $('hello').animate([{ transform: 'rotate(0)' }, { transform: 'translateY(4px) rotate(-1.6deg)' }, { transform: 'rotate(.9deg)' }, { transform: 'none' }], { duration: 420 });
});

// ---------------------------------------------------------------- small windows

let openWindow = null;
/** Opens a small window under or over a button. Opening another one, clicking outside or Escape closes it. */
function windowFor(button, build) {
  button.addEventListener('click', () => {
    const mine = openWindow?.button === button;
    closeWindow();
    if (mine) return;
    const node = build(closeWindow);
    node.classList.add('window');
    document.body.append(node);
    const from = button.getBoundingClientRect();
    const { width, height } = node.getBoundingClientRect();
    node.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, from.right - width))}px`;
    const under = from.bottom + 8, over = from.top - height - 8;
    node.style.top = `${under + height + 8 <= innerHeight ? under : over >= 8 ? over : Math.max(8, innerHeight - height - 8)}px`;
    button.setAttribute('aria-expanded', 'true');
    openWindow = { node, button };
  });
}
function closeWindow() {
  if (!openWindow) return;
  openWindow.node.remove();
  openWindow.button.setAttribute('aria-expanded', 'false');
  openWindow = null;
}
addEventListener('pointerdown', e => {
  if (openWindow && !openWindow.node.contains(e.target) && !openWindow.button.contains(e.target)) closeWindow();
});

windowFor($('snow-button'), close => {
  const panel = weather.panel(text => {
    close();
    chat.send(text);
  });
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Snow');
  return panel;
});

// ---------------------------------------------------------------- the sidebar

const side = $('side');
const showSide = open => {
  if (open) chat.sidebar(() => showSide(false));
  side.classList.toggle('open', open);
  side.inert = !open;
  $('scrim').hidden = !open;
  $('open-side').setAttribute('aria-expanded', String(open));
  (open ? $('close-side') : $('open-side')).focus({ preventScroll: true });
};
$('open-side').addEventListener('click', () => showSide(true));
$('close-side').addEventListener('click', () => showSide(false));
$('scrim').addEventListener('click', () => showSide(false));

const startOver = () => {
  chat.home();
  greet();
  composer.focus();
};
$('brand').addEventListener('click', startOver);
$('new-chat').addEventListener('click', () => {
  showSide(false);
  startOver();
});
$('secret').addEventListener('click', () => {
  chat.secret = !chat.secret;
  $('secret').setAttribute('aria-pressed', String(chat.secret));
  document.documentElement.classList.toggle('secret', chat.secret);
  chat.home();
});

// ---------------------------------------------------------------- keys

addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (openWindow) closeWindow();
    else if (side.classList.contains('open')) showSide(false);
    else if (chat.running) chat.stop();
    return;
  }
  // Start typing anywhere and it lands in the message box.
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  if (typing || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || e.key === ' ' || side.classList.contains('open')) return;
  $('message').focus();
});

// In a window of another size, or once the pictures are there, there is room for more or less snow.
addEventListener('resize', () => chat.settle());
new ResizeObserver(() => chat.settle()).observe($('projects'));

// The chat keeps clear of the message box, however tall it grows.
new ResizeObserver(() => document.documentElement.style.setProperty('--box-height', `${$('composer').offsetHeight}px`)).observe($('composer'));

// Inside another page, the box waits for a click instead of taking the keyboard away.
if (self === top) composer.focus();
