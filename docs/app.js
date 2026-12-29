'use strict';

const byId = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seed = params.get('seed');
const toggle = byId('toggle');
const commands = byId('commands');
const copyButton = byId('copy-run');

function size(bytes) {
  return bytes < 1048576 ? Math.round(bytes / 1024) + ' KiB'
    : (bytes / 1048576).toFixed(1) + ' MiB';
}

function mount({datasets, base_url}) {
  // Previously shared links may target one split. The main page serves the full ZIP.
  const single = datasets.every(d => d.splits.some(s => String(s.seed) === seed));
  const label = single ? 'Index · Seed ' + seed : 'Index';
  if (single) {
    byId('index-heading').textContent = label;
    byId('run-seed').textContent = seed;
    document.querySelectorAll('#run .option').forEach(el => { el.textContent = '--seed ' + seed; });
  }

  const fragment = document.createDocumentFragment();
  for (const d of datasets) {
    const split = single ? d.splits.find(s => String(s.seed) === seed) : d.index_zip;
    const row = document.createElement('tr');
    row.dataset.id = d.id;
    if (params.get('dataset') === d.id) row.classList.add('selected');
    const name = document.createElement('th');
    name.scope = 'row';
    name.textContent = d.name;
    row.append(name);
    for (const key of ['samples', 'views', 'labels']) {
      const cell = row.insertCell();
      cell.dataset.unit = key;
      cell.textContent = d[key].toLocaleString('en-US');
    }
    for (const [kind, text, asset] of [['feature', 'Features', d.data], ['index', label, split]]) {
      const link = document.createElement('a');
      link.className = kind;
      link.href = base_url + asset.file;
      link.setAttribute('aria-label', 'Download ' + d.name + ' ' + text + ', ' + size(asset.bytes));
      link.innerHTML = '<span></span>' + size(asset.bytes) + '<svg aria-hidden="true"><use href="#down"/></svg>';
      link.firstChild.textContent = text;
      const cell = row.insertCell();
      cell.className = 'files';
      cell.append(link);
    }
    fragment.append(row);
  }
  byId('rows').replaceChildren(fragment);
  byId('catalog').removeAttribute('aria-busy');
}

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

fetch('datasets.json')
  .then(r => r.json())
  .then(mount)
  .catch(() => {
    byId('catalog').hidden = true;
    byId('fallback').hidden = false;
  });
