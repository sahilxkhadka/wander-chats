// Small pieces of this app to take apart. Each one is a whole page of its own that runs in the reply.

const PAGE = `<!doctype html>
<meta name="viewport" content="width=device-width">
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-content: center; gap: 16px;
    background: #111a42; color: #f1f3ff; font: 16px/1.5 system-ui, sans-serif }`;

export const SNIPPETS = [
  {
    id: 'button', label: 'A button with snow on it', height: 230,
    about: 'Snow collects on the button. Press it and the snow flies off.',
    code: `${PAGE}
  button { font: inherit; padding: 14px 34px; border: 0; border-radius: 12px;
    background: #d92f5f; color: #fff; cursor: pointer }
</style>

<button>Press me</button>

<script src="https://cdn.jsdelivr.net/npm/wander-snow"></script>
<script>
  const button = document.querySelector('button');
  const weather = WanderSnow.snow(button, { amount: 1, depth: 10, start: 30, flakes: 'behind' });

  button.addEventListener('click', () => {
    weather.shake();
    weather.storm(3);
  });
</script>`,
  },
  {
    id: 'stream', label: 'Text that arrives like a reply', height: 230,
    about: 'Words come in one after the other with a soft edge, the way chat replies do. It waits a little longer after a full stop.',
    code: `${PAGE}
  p { width: min(400px, 84vw); min-height: 6em; margin: 0; font: 18px/1.6 system-ui, sans-serif }
  span { animation: in .4s both }
  @keyframes in { from { opacity: 0; filter: blur(3px) } }
  button { justify-self: start; font: inherit; padding: 6px 14px; border: 1px solid #ffffff4d;
    border-radius: 9px; background: none; color: inherit; cursor: pointer }
</style>

<p></p>
<button>Again</button>

<script>
  const text = 'It snowed all night in the hills. By morning the trail was gone. ' +
    'So we made a new one, and it was better.';
  const p = document.querySelector('p');
  let run = 0;

  async function write() {
    const mine = ++run;
    p.textContent = '';
    for (const word of text.split(' ')) {
      if (mine !== run) return;
      const span = document.createElement('span');
      span.textContent = word;
      p.append(span, ' ');
      await new Promise(done => setTimeout(done, /[.]$/.test(word) ? 320 : 55));
    }
  }

  document.querySelector('button').onclick = write;
  write();
</script>`,
  },
  {
    id: 'slash', label: 'A “/” menu in forty lines', height: 300,
    about: 'Type a slash, then use the arrow keys and Enter. Add your own commands to the list at the top.',
    code: `${PAGE}
  div { width: min(380px, 84vw) }
  input { box-sizing: border-box; width: 100%; font: inherit; padding: 12px 16px; border: 1px solid #ffffff38;
    border-radius: 14px; background: #1d2859; color: inherit; outline: 0 }
  ul { min-height: 124px; margin: 8px 0 0; padding: 4px; list-style: none }
  li { padding: 8px 12px; border-radius: 9px } li.on { background: #ffffff17 } b { color: #ff8ba6 }
</style>

<div><input placeholder="Type /" aria-label="Command"><ul></ul></div>

<script>
  const commands = {
    tea: () => 'The kettle is on.',
    snow: () => 'Look outside.',
    trek: () => 'Boots by the door at six.',
  };
  const box = document.querySelector('input'), list = document.querySelector('ul');
  let found = [], at = 0;

  function show() {
    const typed = box.value.match(/^\\/(\\w*)$/)?.[1];
    found = typed === undefined ? [] : Object.keys(commands).filter(name => name.startsWith(typed));
    list.replaceChildren(...found.map((name, i) => {
      const item = document.createElement('li');
      item.className = i === at ? 'on' : '';
      item.innerHTML = '<b>/</b>' + name;
      item.onclick = () => run(name);
      return item;
    }));
  }

  function run(name) {
    box.value = '';
    box.placeholder = commands[name]();
    show();
  }

  box.oninput = () => { at = 0; show(); };
  box.onkeydown = event => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && found.length) { at = (at + step + found.length) % found.length; show(); event.preventDefault(); }
    if (event.key === 'Enter' && found.length) run(found[at]);
  };
</script>`,
  },
  {
    id: 'friend', label: 'A snowman who watches the pointer', height: 300,
    about: 'One function draws him on any canvas. Use it for a profile picture, an empty page or a 404.',
    code: `${PAGE}
  canvas { width: 240px; height: 240px }
</style>

<canvas width="480" height="480"></canvas>

<script src="https://cdn.jsdelivr.net/npm/wander-snow"></script>
<script>
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  function draw(lookX = 0, lookY = 0, wave = 0) {
    ctx.clearRect(0, 0, 240, 240);
    WanderSnow.drawSnowman(ctx, { x: 120, y: 230, size: 172, outfit: 'topi', scale: 2, lookX, lookY, wave });
  }

  addEventListener('pointermove', event => {
    const box = canvas.getBoundingClientRect();
    const side = value => Math.max(-1, Math.min(1, value / 160));
    draw(side(event.clientX - box.x - 120), side(event.clientY - box.y - 90), event.buttons);
  });
  draw(0.4);
</script>`,
  },
];

export default {
  name: 'code',
  title: 'Take pieces of this app apart',
  group: 'Make',
  icon: 'spark',
  args: '[piece]',
  words: ['snippet', 'snippets', 'code examples', 'show me some code', 'component'],
  options: () => SNIPPETS.map(s => ({ value: s.id, label: s.label })),
  async run(reply, { args, send, site, remember }) {
    const piece = SNIPPETS.find(s => s.id === args.toLowerCase()) ?? SNIPPETS[0];
    remember(piece.id);
    await reply.think('Unscrewing something');
    await reply.say(`**${piece.label}.** ${piece.about} You can change the code right here, then run it again.`);
    const card = await reply.code([{ name: `${piece.id}.html`, lang: 'html', code: piece.code }], { run: true, edit: true, height: piece.height });
    if (!reply.instant) card.start();
    if (piece.code.includes('npm/wander-snow') && !site.published) await reply.say('This one uses `wander-snow`, which is not on npm yet. It runs here, and anywhere else once the package is out.');
    reply.chips(SNIPPETS.filter(s => s !== piece).map(s => [s.label, `/code ${s.id}`]), send);
  },
};
