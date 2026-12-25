// Turns Markdown into elements. Nothing here ever parses HTML: every piece of text goes in as text,
// wherever it comes from.

import { codeCard } from './code.js';
import { el } from './dom.js';

const INLINE = /`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(?<![\w*])\*([^*\s][^*]*)\*(?!\w)/g;
const LIST = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/;
const BREAKS = /^(\s*```|#{1,6}\s|\s*([-*•]|\d+[.)])\s+|>\s?|\s*\|.*\|\s*$|---+\s*$)/;

/**
 * @param {string} text
 * @param {{ onCommand?: (command: string) => void, isCommand?: (text: string) => boolean }} [options]
 */
export function inline(text, options = {}) {
  const out = [];
  let from = 0;
  for (const m of text.matchAll(INLINE)) {
    out.push(text.slice(from, m.index));
    if (m[1]) {
      // A command such as `/storm` in a reply is a button.
      out.push(options.isCommand?.(m[1])
        ? el('button', { type: 'button', class: 'command', onclick: () => options.onCommand(m[1]) }, m[1])
        : el('code', { class: m[1].length < 25 ? 'short' : '' }, m[1]));
    } else if (m[2]) out.push(el('strong', {}, inline(m[2], options)));
    else if (m[3]) out.push(el('a', { href: m[4], target: '_blank', rel: 'noopener' }, m[3]));
    else out.push(el('em', {}, m[5]));
    from = m.index + m[0].length;
  }
  out.push(text.slice(from));
  return out.filter(part => part !== '');
}

export function markdown(text, options = {}) {
  const lines = text.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const heading = line.match(/^(#{1,6})\s+(.*)/);
    if (/^\s*```/.test(line)) {
      const lang = line.trim().slice(3).trim().split(/\s/)[0];
      const code = [];
      while (++i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i]);
      const closed = i < lines.length;
      i++;
      out.push(codeCard([{ name: lang || 'text', lang, code: code.join('\n') }], { quiet: !closed }).node);
    } else if (heading) {
      out.push(el(heading[1].length < 3 ? 'h2' : 'h3', {}, inline(heading[2], options)));
      i++;
    } else if (/^---+\s*$/.test(line)) {
      out.push(el('hr'));
      i++;
    } else if (LIST.test(line)) {
      const [node, next] = list(lines, i, options);
      out.push(node);
      i = next;
    } else if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ''));
      out.push(el('blockquote', {}, markdown(quote.join('\n'), options)));
    } else if (/^\s*\|.*\|\s*$/.test(line) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? '')) {
      const cells = row => row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(line);
      const rows = [];
      i += 2;
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push(el('div', { class: 'table' }, el('table', {},
        el('thead', {}, el('tr', {}, head.map(c => el('th', {}, inline(c, options))))),
        el('tbody', {}, rows.map(r => el('tr', {}, r.map(c => el('td', {}, inline(c, options)))))))));
    } else if (!line.trim()) {
      i++;
    } else {
      const words = [];
      do words.push(lines[i++]); while (i < lines.length && lines[i].trim() && !BREAKS.test(lines[i]));
      out.push(el('p', {}, inline(words.join('\n'), options)));
    }
  }
  return out;
}

/** A list, with lists inside it when items are indented. */
function list(lines, i, options) {
  const [, indent, sign] = lines[i].match(LIST);
  const depth = indent.length;
  const numbered = /\d/.test(sign);
  const node = el(numbered ? 'ol' : 'ul', numbered ? { start: parseInt(sign, 10) } : {});
  while (i < lines.length) {
    const m = lines[i].match(LIST);
    if (!m) {
      if (!lines[i].trim() && LIST.test(lines[i + 1] ?? '')) {
        i++;
        continue;
      }
      break;
    }
    if (m[1].length < depth) break;
    if (m[1].length > depth + 1 && node.lastElementChild) {
      const [inner, next] = list(lines, i, options);
      node.lastElementChild.append(inner);
      i = next;
      continue;
    }
    if (/\d/.test(m[2]) !== numbered) break;
    node.append(el('li', {}, inline(m[3], options)));
    i++;
  }
  return [node, i];
}
