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
  for (const field of [year, topic]) {
    field.classList.toggle('active', !!field.value);
    if (!CSS.supports('field-sizing', 'content')) {
      const measure = document.createElement('span');
      measure.textContent = field.selectedOptions[0].text;
      field.parentNode.append(measure);
      field.style.width = Math.ceil(measure.getBoundingClientRect().width + 21) + 'px';
      measure.remove();
    }
  }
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
