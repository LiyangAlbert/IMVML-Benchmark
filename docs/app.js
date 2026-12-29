'use strict';

const byId = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seed = params.get('seed');

// Shared links from the earlier release may refer to a single MAT split.
for (const row of document.querySelectorAll('#rows tr')) {
  if (row.dataset.id === params.get('dataset')) row.classList.add('selected');
  if (!['1', '2', '3'].includes(seed)) continue;
  const link = row.querySelector('.index');
  const single = link.dataset['seed' + seed];
  link.classList.add('legacy');
  byId('index-heading').textContent = 'Index';
  if (!single) {
    link.querySelector('span').textContent = 'Full ZIP';
    continue;
  }
  const [url, amount, unit] = single.split(' ');
  link.href = url;
  link.querySelector('b').textContent = amount + ' ' + unit;
  link.querySelector('span').textContent = 'Seed ' + seed;
  link.title = 'Download ' + row.querySelector('th').textContent + ' index MAT, seed ' + seed + ', 50% missing labels and views';
  link.setAttribute('aria-label', link.title);
  if (row.dataset.id === 'corel5k') {
    byId('run-seed').textContent = seed;
    document.querySelectorAll('#run .option').forEach(el => { el.textContent = '--seed ' + seed; });
  }
}
const toggle = byId('toggle');
const commands = byId('commands');
const copyButton = byId('copy-run');

toggle.hidden = false;
toggle.onclick = () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  commands.toggleAttribute('inert', !open);
  if (!open) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) commands.scrollIntoView({block: 'nearest'});
};

commands.addEventListener('transitionend', event => {
  if (event.target === commands && !commands.hasAttribute('inert') &&
      toggle.getBoundingClientRect().bottom > 0 && commands.getBoundingClientRect().bottom > innerHeight) {
    commands.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }
});

let timer;
copyButton.onclick = async () => {
  const code = byId('run');
  let copied = false;
  try {
    await navigator.clipboard.writeText(code.textContent);
    copied = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) selection.removeAllRanges();
  }
  const feedback = copied ? 'Copied' : 'Selected';
  clearTimeout(timer);
  copyButton.classList.toggle('copied', copied);
  copyButton.querySelector('use').setAttribute('href', copied ? '#done' : '#copy');
  copyButton.querySelector('span').textContent = feedback;
  byId('status').textContent = feedback;
  timer = setTimeout(() => {
    copyButton.classList.remove('copied');
    copyButton.querySelector('use').setAttribute('href', '#copy');
    copyButton.querySelector('span').textContent = 'Copy';
    byId('status').textContent = '';
  }, 1600);
};

// Keep the papers in the document, including without JavaScript.
const methods = byId('methods');
const tools = methods.querySelector('.tools');
const q = byId('q');
const year = byId('year');
const topic = byId('topic');
const withCode = byId('with-code');
const normalize = text => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '');
const entries = Array.from(byId('papers').children, li => ({
  li, topic: li.dataset.topic, year: li.dataset.year,
  code: !!li.querySelector('.source'),
  text: normalize(li.querySelector('.meta').textContent + ' ' + li.querySelector('.citation').textContent)
}));

// Single-choice menus use the same values as the shareable search URL.
function makePicker(field) {
  const trigger = byId(field.id + '-button');
  const panel = byId(field.id + '-menu');
  const group = trigger.parentElement;
  const isYear = field === year;
  const options = Array.from(field.options, (option, index) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.tabIndex = -1;
    item.setAttribute('role', 'menuitemradio');
    item.textContent = option.text;
    if (!isYear || !index) item.append(tools.querySelector('.check svg').cloneNode(true));
    item.onclick = () => {
      field.selectedIndex = index;
      close(true);
      apply();
    };
    panel.append(item);
    return item;
  });
  const sync = () => {
    const selected = field.selectedOptions[0];
    trigger.querySelector('span').textContent = selected.text;
    trigger.setAttribute('aria-label', field.getAttribute('aria-label') + ', ' + selected.text);
    trigger.classList.toggle('active', !!field.value);
    options.forEach((item, i) => item.setAttribute('aria-checked', String(i === field.selectedIndex)));
  };

  function place() {
    if (panel.hidden) return;
    const rect = trigger.getBoundingClientRect();
    const below = innerHeight - rect.bottom - 16;
    const above = rect.top - 16;
    const flip = below < panel.scrollHeight + 2 && above > below;
    panel.classList.toggle('above', flip);
    panel.style.maxHeight = Math.max(80, flip ? above : below) + 'px';
    const left = isYear ? rect.right - panel.offsetWidth : rect.left;
    const safeLeft = Math.max(10, Math.min(left, innerWidth - panel.offsetWidth - 10));
    panel.style.left = Math.round(safeLeft - group.getBoundingClientRect().left) + 'px';
  }
  function focusOption(index) {
    const target = options[index];
    target.focus({preventScroll:true});
    const top = target.offsetTop;
    if (top < panel.scrollTop) panel.scrollTop = top - 6;
    else if (top + target.offsetHeight > panel.scrollTop + panel.clientHeight)
      panel.scrollTop = top + target.offsetHeight - panel.clientHeight + 6;
  }
  function close(returnFocus = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place);
    if (returnFocus) trigger.focus({preventScroll:true});
  }
  function open(index) {
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, {passive:true});
    focusOption(index);
  }

  trigger.onclick = () => panel.hidden ? open(field.selectedIndex) : close(true);
  trigger.onkeydown = e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    open(e.key === 'ArrowUp' ? options.length - 1 : field.selectedIndex);
  };
  let prefix = '', lastTyped = 0;
  panel.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
      return;
    }
    const i = options.indexOf(e.target);
    const end = options.length - 1;
    const step = isYear ? 4 : 1;
    const moves = {
      Home: 0, End: end,
      ArrowRight: i === end ? 0 : i + 1,
      ArrowLeft: i ? i - 1 : end,
      ArrowDown: !i ? 1 : i + step > end ? 0 : i + step,
      ArrowUp: !i ? end : Math.max(0, i - step)
    };
    if (Object.hasOwn(moves, e.key)) {
      e.preventDefault();
      focusOption(moves[e.key]);
    } else if (/^[0-9a-z]$/i.test(e.key)) {
      const now = performance.now();
      prefix = (now - lastTyped > 750 ? '' : prefix) + e.key.toLowerCase();
      lastTyped = now;
      const next = options.findIndex(item => item.textContent.toLowerCase().startsWith(prefix));
      if (next !== -1) focusOption(next);
    }
  };
  for (const type of ['pointerdown', 'focusin']) {
    document.addEventListener(type, e => { if (!group.contains(e.target)) close(); });
  }
  window.addEventListener('blur', () => close());
  window.addEventListener('popstate', () => close());
  return sync;
}
const syncFilters = [makePicker(topic), makePicker(year)];

function restore() {
  const url = new URL(location.href);
  q.value = url.searchParams.get('q') || '';
  for (const field of [year, topic]) {
    field.value = url.searchParams.get(field.id) || '';
    if (field.selectedIndex < 0) field.selectedIndex = 0;
  }
  withCode.checked = url.searchParams.get('code') === '1';
}
function apply(updateURL = true) {
  const words = q.value.trim().split(/\s+/).map(normalize).filter(Boolean);
  let count = 0;
  for (const entry of entries) {
    const visible = (!year.value || year.value === entry.year)
      && (!topic.value || topic.value === entry.topic)
      && (!withCode.checked || entry.code)
      && words.every(word => entry.text.includes(word));
    if (entry.li.hidden === visible) entry.li.hidden = !visible;
    if (visible) count++;
  }
  const active = !!(q.value || year.value || topic.value || withCode.checked);
  byId('count').textContent = count;
  byId('matches').textContent = count + ' of ' + entries.length + ' papers';
  byId('results').textContent = count === 1 ? 'One matching paper' : count + ' matching papers';
  methods.querySelector('.filtered').hidden = !active;
  methods.querySelector('.empty').hidden = count > 0;
  for (const sync of syncFilters) sync();
  if (updateURL) {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries({q:q.value.trim(), year:year.value, topic:topic.value, code:withCode.checked ? '1' : ''})) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    url.hash = 'methods';
    try { history.replaceState(null, '', url); } catch {}
    if (methods.getBoundingClientRect().top < -1) methods.scrollIntoView({behavior:'instant'});
  }
}
restore();
apply(false);
tools.hidden = false;
q.addEventListener('input', () => apply());
for (const input of [topic, year, withCode]) input.addEventListener('change', () => apply());
byId('reset').onclick = () => {
  q.value = year.value = topic.value = '';
  withCode.checked = false;
  apply();
  q.focus({preventScroll: true});
};
window.addEventListener('pageshow', () => { restore(); apply(false); });
window.addEventListener('popstate', () => { restore(); apply(false); });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '/' && !e.target.closest('input,select,textarea,[contenteditable]')) {
    e.preventDefault();
    methods.scrollIntoView({behavior: 'instant'});
    q.focus({preventScroll: true});
    q.select();
  }
  if (e.key === 'Escape' && e.target === q) {
    e.preventDefault();
    if (q.value) { q.value = ''; apply(); } else q.blur();
  }
});

// Keep links reached with Shift+Tab clear of the pinned search controls.
methods.addEventListener('focusin', event => {
  if (tools.contains(event.target) || !event.target.matches(':focus-visible')) return;
  const obscured = tools.getBoundingClientRect().bottom + 9 - event.target.getBoundingClientRect().top;
  if (obscured > 0 && event.target.closest('#papers, .filtered')) {
    window.scrollBy({top: -obscured, behavior: 'instant'});
  }
});
const selected = document.querySelector('#rows .selected');
if (!location.hash && (q.value || year.value || topic.value || withCode.checked)) {
  if (!window.scrollY) methods.scrollIntoView({behavior: 'instant'});
} else if (selected && !location.hash) {
  document.fonts.ready.then(() => {
    if (window.scrollY !== 0 || location.hash) return;
    if (selected.getBoundingClientRect().bottom > innerHeight - 12) {
      selected.scrollIntoView({block:'center', behavior:'instant'});
    }
  });
}

// One hit area covers the whole field, including the gaps between tiles.
function setupField(field, grid) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const cols = grid[0].children.length;
  const tiles = Array.from(field.querySelectorAll('rect'), (node, i) => ({
    node, x: i % cols, y: Math.floor(i / cols), tint: 0, trail: 0
  }));
  const radius = 2.8;
  const fadeMs = 310;
  let pointer = null, previous = null, frame = 0;

  function intensity(dx, dy) {
    const weight = Math.max(0, 1 - (dx * dx + dy * dy) / (radius * radius));
    return weight * weight;
  }

  function reset() {
    pointer = previous = null;
    cancelAnimationFrame(frame);
    frame = 0;
    field.removeAttribute('data-tracking');
    for (const tile of tiles) {
      tile.trail = 0;
      if (!tile.tint) continue;
      tile.node.style.removeProperty('--tint');
      tile.tint = 0;
    }
  }

  // The ambient scene owns --signal and --trace. Pointer input only writes --tint.
  function paint(now) {
    frame = 0;
    const box = field.getBoundingClientRect();
    if (!box.width || !box.height || !pointer || !motion.matches) return reset();
    const x = (pointer.x - box.left) / box.width;
    const y = (pointer.y - box.top) / box.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return reset();

    const cx = x * cols - .5, cy = y * grid.length - .5;
    const elapsed = previous ? now - previous.time : 0;
    const vx = previous ? cx - previous.x : 0;
    const vy = previous ? cy - previous.y : 0;
    const distance2 = vx * vx + vy * vy;
    // A scroll or resize can reposition the field without a pointer sweep.
    const sweep = distance2 > 0 && previous.pointer !== pointer;
    previous = {x: cx, y: cy, time: now, pointer};
    let fading = false;

    if (!field.hasAttribute('data-tracking')) field.setAttribute('data-tracking', '');
    for (const tile of tiles) {
      const dx = cx - tile.x, dy = cy - tile.y;
      const spot = Math.round(820 * intensity(dx, dy));

      // Sample the segment between frames so quick sweeps leave a continuous trace.
      const along = sweep ? Math.min(1, Math.max(0, (dx * vx + dy * vy) / distance2)) : 0;
      const passed = intensity(dx - along * vx, dy - along * vy);
      tile.trail = Math.max(passed, tile.trail - elapsed / fadeMs);
      // A narrower, dimmer wake never delays or adds brightness to the current spot.
      const trail = Math.round(340 * tile.trail * tile.trail);
      if (trail > spot) fading = true;
      const tint = Math.max(spot, trail);
      if (tile.tint === tint) continue;
      if (tint) tile.node.style.setProperty('--tint', tint / 10 + '%');
      else tile.node.style.removeProperty('--tint');
      tile.tint = tint;
    }
    if (fading) schedule();
  }

  function schedule() {
    if (pointer && !frame) frame = requestAnimationFrame(paint);
  }
  function track(event) {
    if (event.pointerType === 'touch' || !motion.matches) return;
    pointer = {x: event.clientX, y: event.clientY};
    schedule();
  }

  field.addEventListener('pointerenter', track, {passive: true});
  field.addEventListener('pointermove', track, {passive: true});
  field.addEventListener('pointerleave', reset);
  field.addEventListener('pointercancel', reset);
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  motion.addEventListener('change', reset);
}

// A shallow wave of contrast reveals the words without moving any tiles.
function playField(field, grid) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const letters = {
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#'],
    V: ['#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
    L: ['#..', '#..', '#..', '#..', '#..', '###'],
    D: ['###.', '#..#', '#..#', '#..#', '#..#', '###.'],
    A: ['.##.', '#..#', '#..#', '####', '#..#', '#..#'],
    T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..'],
    C: ['.###', '#...', '#...', '#...', '#...', '.###'],
    O: ['.##.', '#..#', '#..#', '#..#', '#..#', '.##.'],
    E: ['####', '#...', '###.', '#...', '#...', '####']
  };
  const cat = [
    '.......................',
    '.......#.....#....+....',
    '.......##...##...+*+...',
    '.......#######....+....',
    '.......#######.........',
    '........#####..........',
    '.........###...........',
    '...tt...#####..........',
    '..#..t.#######.........',
    '..##...#######.........',
    '...##########..........',
    '.......................'
  ];
  // Each pair sets the time and intensity of a highlight within the scene.
  const catLight = {
    '#': [[.32, 94], [.49, 100], [.68, 94]],
    't': [[.29, 93], [.45, 43], [.63, 99], [.73, 76]],
    '+': [[.30, 88], [.47, 22], [.65, 100]],
    '*': [[.28, 100], [.45, 70], [.63, 100]]
  };
  const word = text => letters[text[0]].map((_, row) => [...text].map(key => letters[key][row]).join('.'));
  const scenes = [word('MVML'), cat, word('DATA'), word('CODE')];
  let index = 0, visible = false, timer, lights = [];

  function reveal() {
    lights = [];
    const scene = scenes[index];
    const left = Math.round((grid[0].children.length - scene[0].length) / 2);
    const top = Math.floor((grid.length - scene.length) / 2);
    const isCat = scene === cat;
    scene.forEach((line, y) => {
      [...line].forEach((pixel, x) => {
        if (pixel === '.') return;
        const tile = grid[top + y].children[left + x];
        const delay = isCat ? 65 * x + 48 * y : 100 * x + 90 * y + 95 * Math.sin(x / 3 - y / 2);
        const pulses = isCat ? catLight[pixel] : [[.36, 86], [.64, 86]];
        const frames = [[0, 0], ...pulses, [1, 0]].map(([offset, intensity]) => ({
          offset, '--signal': intensity + '%', easing: 'ease-in-out'
        }));
        if (isCat) {
          const color = pixel === '*' ? 'var(--star)' : pixel === '+' ? 'var(--glow)' : 'var(--coat)';
          for (const frame of frames) frame['--trace'] = color;
        }
        lights.push(tile.animate(frames, {duration: 7200, delay}));
      });
    });
    index = (index + 1) % scenes.length;
    timer = setTimeout(reveal, 10200);
  }
  function sync() {
    clearTimeout(timer);
    lights.forEach(light => light.cancel());
    lights = [];
    if (visible && !document.hidden && motion.matches) timer = setTimeout(reveal, 650);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(field);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
}

const field = document.querySelector('.figure');
if (field && 'registerProperty' in CSS && CSS.supports('fill', 'color-mix(in srgb, red, blue)')) {
  const grid = field.querySelectorAll('g');
  setupField(field, grid);
  if ('IntersectionObserver' in window && field.animate) playField(field, grid);
}
