// A few helpers for building the page. Text always goes in as text, never as HTML.

export const $ = id => document.getElementById(id);

/**
 * Makes an element: `el('button', { class: 'chip', onclick: go }, 'Go')`.
 * Children can be elements or plain text. Empty ones are skipped.
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'style') Object.assign(node.style, value);
    else if (key === 'data') Object.assign(node.dataset, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node && !key.startsWith('aria')) node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
  return node;
}

/** Remembers things in this browser. Works without storage too, it just forgets. */
export const store = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(`wander-${key}`)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`wander-${key}`, JSON.stringify(value));
    } catch {
      // Private windows and full disks: carry on without.
    }
  },
};

let toastTimer;
export function toast(text) {
  const box = $('toast');
  box.textContent = text;
  box.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('on'), 3200);
}

/** Copies text and says so. */
export async function copy(text, done = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
    return true;
  } catch {
    toast('This browser did not allow copying');
    return false;
  }
}

/** Hands someone a file. */
export function save(filename, blob) {
  const url = URL.createObjectURL(blob);
  el('a', { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Waits, unless the person has asked for less motion or pressed stop. */
export const wait = (ms, signal) => new Promise(resolve => {
  if (ms <= 0 || signal?.aborted) {
    resolve();
    return;
  }
  const timer = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => {
    clearTimeout(timer);
    resolve();
  }, { once: true });
});

/** "8 min ago", "yesterday", "3 days ago". */
export function ago(time, now = Date.now()) {
  const minutes = Math.round((now - time) / 60000);
  if (minutes < 1) return 'just now';
  const words = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' });
  if (minutes < 60) return words.format(-minutes, 'minute');
  if (minutes < 1440) return words.format(-Math.round(minutes / 60), 'hour');
  return words.format(-Math.round(minutes / 1440), 'day');
}
