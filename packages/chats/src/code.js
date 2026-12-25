// Code blocks: tabs for more than one file, copy, and a preview that runs the code in a frame
// of its own, where it cannot reach the page around it.

import { copy, el } from './dom.js';
import { icon } from './icons.js';

const WORDS = new Set(('as async await break case catch class const continue default delete do else export extends false finally '
  + 'for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var while yield '
  + 'def elif except lambda None True False pass print with fn pub use mut impl struct func package type interface echo cd npm npx node git').split(' '));

const PARTS = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|<!--[\s\S]*?(?:-->|$)|(?<=^|\n)\s*#(?![0-9a-fA-F]{3}|\w+\s*\{)[^\n]*)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(<[!/]?[A-Za-z][\w.:-]*|\/?>)|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$-]*)/g;

/** Colors code. Returns text and spans, good enough for snippets in any common language. */
export function highlight(code) {
  const out = [];
  let from = 0;
  for (const m of code.matchAll(PARTS)) {
    const kind = m[1] ? 'c' : m[2] ? 's' : m[3] ? 't' : m[4] ? 'n' : WORDS.has(m[5]) ? 'k' : '';
    if (!kind) continue;
    out.push(code.slice(from, m.index), el('span', { class: `h-${kind}` }, m[0]));
    from = m.index + m[0].length;
  }
  out.push(code.slice(from));
  return out;
}

let snow;
/** The script of the snow, as text. Previews are cut off from this page, so they cannot always load it themselves. */
const snowScript = () => (snow ??= fetch('wander-snow.min.js').then(answer => answer.text()));

/**
 * @param {{ name: string, lang?: string, code: string }[]} files one tab for each
 * @param {{ run?: boolean, edit?: boolean, quiet?: boolean, height?: number }} [options]
 *   `run` adds a preview for HTML, `edit` lets people change the code, `quiet` leaves the buttons out
 */
export function codeCard(files, { run = false, edit = false, quiet = false, height = 220 } = {}) {
  let open = 0;
  const pre = el('code', {});
  const area = edit ? el('textarea', {
    class: 'code-edit', spellcheck: false, autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Code, you can change it',
    oninput() {
      files[open].code = area.value;
      paint();
    },
    onkeydown(e) {
      if (e.key !== 'Tab' || e.shiftKey) return;
      e.preventDefault();
      area.setRangeText('  ', area.selectionStart, area.selectionEnd, 'end');
      files[open].code = area.value;
      paint();
    },
  }) : null;
  const preview = el('div', { class: 'preview', hidden: true });

  function paint() {
    pre.replaceChildren(...highlight(files[open].code), '\n');
    if (area && area.value !== files[open].code) area.value = files[open].code;
  }

  const tabs = files.length > 1
    ? el('div', { class: 'tabs', role: 'tablist' }, files.map((file, i) => el('button', {
      type: 'button', role: 'tab', 'aria-selected': String(i === 0), tabIndex: i ? -1 : 0,
      onclick: () => show(i),
      onkeydown(e) {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        const next = (i + step + files.length) % files.length;
        show(next);
        tabs.children[next].focus();
      },
    }, file.name)))
    : el('span', { class: 'code-name' }, files[0].name);

  function show(i) {
    open = i;
    [...tabs.children].forEach((tab, at) => {
      tab.setAttribute('aria-selected', String(at === i));
      tab.tabIndex = at === i ? 0 : -1;
    });
    paint();
  }

  const copyButton = el('button', {
    type: 'button', class: 'mini',
    async onclick() {
      if (!await copy(files[open].code)) return;
      copyButton.firstElementChild.replaceWith(icon('check'));
      setTimeout(() => copyButton.firstElementChild.replaceWith(icon('copy')), 1600);
    },
  }, icon('copy'), 'Copy');
  const runButton = run ? el('button', { type: 'button', class: 'mini run', onclick: () => start() }, icon('play'), 'Run') : null;

  function start() {
    const code = (files.find(f => /html/i.test(f.lang ?? f.name)) ?? files[open]).code;
    const frame = el('iframe', {
      src: 'runner.html', title: 'Preview', height, sandbox: 'allow-scripts',
      async onload() {
        const script = await snowScript();
        frame.contentWindow?.postMessage({ run: code, snow: script }, '*');
      },
    });
    preview.replaceChildren(frame);
    preview.hidden = false;
    runButton.lastChild.data = 'Run again';
  }

  const node = el('figure', { class: 'code' },
    el('figcaption', {}, tabs, el('span', { class: 'gap' }), quiet ? null : [runButton, copyButton]),
    el('div', { class: area ? 'code-body editable' : 'code-body', tabIndex: area ? -1 : 0 }, el('pre', {}, pre), area),
    preview);
  paint();
  return {
    node,
    start,
    /** Replaces the text of one tab, for example while a slider moves. */
    set(i, code) {
      files[i].code = code;
      if (i === open) paint();
    },
    get text() {
      return files[open].code;
    },
  };
}
