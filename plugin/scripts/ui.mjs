// Terminal styling: colors, spinner, animated banner. Plain text when piped, in CI or with NO_COLOR.
const tty = process.stdout.isTTY && !process.env.NO_COLOR && !process.env.CI;
const wrap = (code) => (s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : String(s));

export const c = {
  bold: wrap('1'), dim: wrap('2'), amber: wrap('38;5;214'), gold: wrap('38;5;220'), orange: wrap('38;5;208'),
  green: wrap('38;5;42'), red: wrap('38;5;203'), blue: wrap('38;5;75'), violet: wrap('38;5;141'),
  cyan: wrap('38;5;80'), pink: wrap('38;5;211'), gray: wrap('38;5;245'),
};

export const TYPE_COLOR = {
  decision: c.violet, bugfix: c.red, feature: c.green, refactor: c.blue, discovery: c.cyan, change: c.gold,
};
export const typeTag = (t) => (TYPE_COLOR[t] || c.gray)(`● ${t}`);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GRADIENT = [214, 215, 220, 221, 222, 215, 209, 208];

const LOGO = [
  '  ╭─╮ ┏━┓┏━╸┏━╸┏━┓╻  ╻  ',
  '  │↺│ ┣┳┛┣╸ ┃  ┣━┫┃  ┃  ',
  '  ╰─╯ ╹┗╸┗━╸┗━╸╹ ╹┗━╸┗━╸',
];

// Banner sweeps in left to right with an amber gradient; prints instantly when not a TTY.
export async function banner(subtitle = '') {
  if (!tty) { console.log(`recall ${subtitle}`.trim()); return; }
  const width = Math.max(...LOGO.map((l) => [...l].length));
  process.stdout.write('\x1b[?25l');
  try {
    for (let col = 0; col <= width; col += 2) {
      const frame = LOGO.map((l) => [...l].slice(0, col).map((ch, i) =>
        `\x1b[38;5;${GRADIENT[(i + col) % GRADIENT.length]}m${ch}`).join('') + '\x1b[0m');
      process.stdout.write(frame.join('\n') + '\n');
      await sleep(12);
      process.stdout.write(`\x1b[${LOGO.length}A`);
    }
    process.stdout.write(LOGO.map((l) => [...l].map((ch, i) =>
      `\x1b[38;5;${GRADIENT[i % GRADIENT.length]}m${ch}`).join('') + '\x1b[0m').join('\n') + '\n');
  } finally {
    process.stdout.write('\x1b[?25h');
  }
  if (subtitle) console.log(c.gray('  ' + subtitle));
}

const FRAMES = ['◜', '◠', '◝', '◞', '◡', '◟'];

// Spinner for long sync work. The work runs in a child-free sync call, so we tick around awaited promises.
export function spinner(label) {
  if (!tty) { process.stderr.write(label + '…\n'); return { update() {}, stop(msg) { if (msg) console.log(msg); } }; }
  let i = 0, text = label;
  const id = setInterval(() => process.stdout.write(`\r\x1b[2K${c.amber(FRAMES[i++ % FRAMES.length])} ${text}`), 80);
  return {
    update(t) { text = t; },
    stop(msg) { clearInterval(id); process.stdout.write('\r\x1b[2K'); if (msg) console.log(msg); },
  };
}

export const ok = (s) => console.log(`${c.green('✔')} ${s}`);
export const warn = (s) => console.log(`${c.gold('▲')} ${s}`);
export const fail = (s) => console.error(`${c.red('✖')} ${s}`);
export const kv = (k, v) => console.log(`  ${c.gray(k.padEnd(14))} ${v}`);
