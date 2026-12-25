// Finding commands: what the "/" menu shows while someone types, and which command plain words
// ask for. Nothing in here touches the page.

/** Splits "/storm 12" into its name and the rest. Returns null when it is not a command. */
export function parse(text) {
  const m = text.trim().match(/^\/([a-z][\w-]*)(?:\s+([\s\S]*))?$/i);
  return m ? { name: m[1].toLowerCase(), args: (m[2] ?? '').trim() } : null;
}

/** How well a command fits what was typed so far. 0 means not at all. */
function score(command, typed) {
  if (!typed) return 1;
  if (command.name === typed) return 100;
  if (command.name.startsWith(typed)) return 60 - command.name.length * 0.1;
  if ((command.words ?? []).some(w => w.startsWith(typed))) return 30;
  if (typed.length > 1 && command.name.includes(typed)) return 20;
  if (typed.length > 2 && command.title.toLowerCase().includes(typed)) return 10;
  return 0;
}

/**
 * What the menu should offer for the text in the box.
 * @returns {{ kind: 'commands', items: any[] } | { kind: 'options', command: any, items: { value: string, label: string }[] } | null}
 */
export function suggest(text, commands) {
  const start = text.match(/^\/([\w-]*)$/);
  if (start) {
    const typed = start[1].toLowerCase();
    const items = commands
      .map((command, order) => ({ command, order, fit: score(command, typed) }))
      .filter(x => x.fit > 0)
      .sort((a, b) => (typed ? b.fit - a.fit : 0) || a.order - b.order)
      .map(x => x.command);
    return items.length ? { kind: 'commands', items } : null;
  }
  const more = text.match(/^\/([\w-]+)\s+(\S*)$/);
  if (!more) return null;
  const command = commands.find(c => c.name === more[1].toLowerCase());
  const options = command?.options?.() ?? [];
  const typed = more[2].toLowerCase();
  const items = options.filter(o => o.value.startsWith(typed) || o.label.toLowerCase().split(' ').some(word => word.startsWith(typed)));
  if (!items.length || (items.length === 1 && items[0].value === typed)) return null;
  return { kind: 'options', command, items };
}

/** Text in small letters, without marks and with a space around every word, which makes words easy to find: "What’s up?" is " whats up ". */
export const plain = text => ` ${text.toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').replace(/(\p{L})\1{2,}/gu, '$1').trim()} `;

/**
 * The command that plain words ask for, for example "build me a snowman".
 * @returns {{ command: any, args: string, sure: boolean } | null} `sure` when the words can hardly mean anything else
 */
export function guess(text, commands) {
  const said = plain(text);
  const many = said.trim().split(' ').length > 7;
  let best = null, most = 0;
  for (const command of commands) {
    let fit = 0;
    for (const word of [command.name, ...(command.words ?? [])]) {
      const there = said.includes(` ${word} `);
      if (there && (word.includes(' ') || said === ` ${word} `)) fit += 6;
      else if (there && word === command.name && word.length > 4) fit += 5;
      // In a long message, one ordinary word says little about what someone wants.
      else if (there && !many) fit += 2;
      else if (word.length > 4 && !many && said.includes(word)) fit += 1;
    }
    if (fit > most) [best, most] = [command, fit];
  }
  if (!best) return null;
  const option = best.options?.().find(o => said.includes(` ${o.value} `) || said.includes(` ${o.label.toLowerCase()} `));
  return { command: best, args: option?.value ?? '', sure: most > 4 };
}

/** Names that are close to a mistyped one. */
export function similar(name, commands) {
  const far = (a, b) => {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let corner = row[0];
      row[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const next = Math.min(row[j] + 1, row[j - 1] + 1, corner + (a[i - 1] === b[j - 1] ? 0 : 1));
        corner = row[j];
        row[j] = next;
      }
    }
    return row[b.length];
  };
  return commands.map(c => [far(name, c.name), c]).filter(([d, c]) => d <= Math.max(2, c.name.length * 0.4))
    .sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, c]) => c);
}
