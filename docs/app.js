import { STYLES, badgeUrl, toHtml, toMarkdown } from './badge.js';

const PAGE = 90;
const NEARBY = 60; // brands shown on each side of the colour you pick
const $ = (id) => document.getElementById(id);
const [strip, hue, q, group, style, format] = ['strip', 'hue', 'q', 'group', 'style', 'format'].map($);

let badges = [];
let byColour = [];
let colourAt = null;
let matches = [];
let shown = 0;
const picked = new Set();

// Saturated brands by hue, then greys from dark to light.
function colourKey(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d < 0.12) return 1000 + max;
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
}

function drawStrip() {
  const ratio = devicePixelRatio || 1;
  const w = (strip.width = Math.round(strip.clientWidth * ratio));
  const h = (strip.height = Math.round(strip.clientHeight * ratio));
  const ctx = strip.getContext('2d');
  for (let x = 0; x < w; x++) {
    ctx.fillStyle = '#' + byColour[Math.floor((x / w) * byColour.length)].hex;
    ctx.fillRect(x, 0, 1, h);
  }
}

const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function rank(b, term) {
  if (b.key === term || b.slug === term) return 0;
  if (b.key.startsWith(term)) return 1;
  if (b.key.includes(' ' + term)) return 2;
  return b.key.includes(term) || b.slug.includes(term) ? 3 : -1;
}

function output(b) {
  if (format.value === 'url') return badgeUrl(b, style.value);
  return (format.value === 'html' ? toHtml : toMarkdown)(b, style.value);
}

let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 1800);
}

async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    prompt('Your browser blocked copying. Copy it from here:', text);
  }
}

function image(b, lazy) {
  const img = new Image();
  if (lazy) img.loading = 'lazy';
  img.alt = b.title;
  img.className = style.value === 'for-the-badge' ? '' : 'short';
  img.src = badgeUrl(b, style.value);
  return img;
}

function item(b) {
  const li = document.createElement('li');
  const main = document.createElement('button');
  main.type = 'button';
  main.className = 'copy';
  main.title = `Copy ${b.title}`;
  main.append(image(b, true));
  main.onclick = () => copy(output(b), `Copied ${b.title}`);

  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'add';
  const sync = () => {
    const on = picked.has(b);
    add.textContent = on ? '✓' : '+';
    add.setAttribute('aria-pressed', on);
    add.setAttribute('aria-label', `${b.title} in your set`);
    add.title = on ? 'Remove from your set' : 'Add to your set';
  };
  add.onclick = () => {
    if (!picked.delete(b)) picked.add(b);
    sync();
    drawTray();
  };
  sync();
  li.append(main, add);
  return li;
}

function showMore() {
  $('list').append(...matches.slice(shown, shown + PAGE).map(item));
  shown = Math.min(shown + PAGE, matches.length);
  $('more').hidden = shown >= matches.length;
}

function render() {
  const term = fold(q.value.trim());
  const pool =
    colourAt === null
      ? badges
      : byColour.slice(Math.max(0, colourAt - NEARBY), colourAt + NEARBY + 1);
  matches = pool.filter((b) => group.value === '' || b.group === +group.value);
  if (term) {
    matches = matches
      .map((b) => [rank(b, term), b])
      .filter(([r]) => r >= 0)
      .sort((a, b) => a[0] - b[0])
      .map(([, b]) => b);
  }
  // With no filters, lead with the badges people use most.
  if (!term && group.value === '' && colourAt === null) {
    matches = [...matches.filter((b) => b.group >= 0), ...matches.filter((b) => b.group < 0)];
  }
  const n = matches.length;
  $('count').textContent = n
    ? `${n.toLocaleString('en-US')} ${n === 1 ? 'badge' : 'badges'}${colourAt === null ? '' : ' near this colour'}`
    : 'No badges match. Try a shorter name, or clear the filters.';
  $('reset').hidden = !term && group.value === '' && colourAt === null;
  $('list').replaceChildren();
  shown = 0;
  showMore();
}

function drawTray() {
  $('tray').hidden = picked.size === 0;
  $('picked').replaceChildren(...[...picked].map((b) => image(b)));
  $('copyset').textContent = `Copy ${picked.size} ${picked.size === 1 ? 'badge' : 'badges'}`;
}

$('tools').onsubmit = (e) => e.preventDefault();
q.oninput = group.onchange = render;
style.onchange = () => (render(), drawTray());
$('more').onclick = showMore;
hue.oninput = () => {
  colourAt = +hue.value;
  render();
};
$('reset').onclick = () => {
  q.value = group.value = '';
  colourAt = null;
  hue.value = 0;
  render();
  q.focus();
};
$('copyset').onclick = () =>
  copy([...picked].map(output).join('\n'), `Copied ${$('copyset').textContent.slice(5)}`);
$('clearset').onclick = () => {
  picked.clear();
  drawTray();
  render();
};

try {
  const res = await fetch('badges.json');
  if (!res.ok) throw new Error(res.status);
  const data = await res.json();
  badges = data.badges.map(([title, slug, hex, g]) => ({ title, slug, hex, group: g, key: fold(title) }));
  byColour = badges
    .map((b) => [colourKey(b.hex), b])
    .sort((a, b) => a[0] - b[0])
    .map(([, b]) => b);
  hue.max = byColour.length - 1;
  style.append(...STYLES.map((s) => new Option(s, s)));
  group.append(...data.groups.map((name, i) => new Option(name, i)));
  new ResizeObserver(drawStrip).observe(strip);
  render();
} catch {
  $('count').textContent = 'The badge list did not load. Check your connection and reload the page.';
}
