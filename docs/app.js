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
  const direct = d => seed && d.splits.find(s =>
    s.lmr === 0.5 && s.fmr === 0.5 && String(s.seed) === seed && s.raw_url);
  const legacy = datasets.some(direct);
  if (legacy) byId('index-heading').textContent = 'Index';
  if (datasets.some(d => d.id === 'corel5k' && direct(d)) && ['1', '2', '3'].includes(seed)) {
    byId('run-seed').textContent = seed;
    document.querySelectorAll('#run .option').forEach(el => { el.textContent = '--seed ' + seed; });
  }

  const fragment = document.createDocumentFragment();
  for (const d of datasets) {
    const single = direct(d);
    const index = single || d.index_zip;
    const label = single ? 'Seed ' + seed + ' MAT' : legacy ? 'Full ZIP' : 'Index ZIP';
    const details = single ? 'Index MAT, seed ' + seed + ', 50% missing labels and views'
      : 'Index ZIP, all ' + d.splits.length + ' splits';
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
    for (const [kind, text, asset, url, description] of [
      ['feature', 'Features', d.data, d.data.url, 'Features MAT'],
      ['index', label, index, single && single.raw_url, details]
    ]) {
      const link = document.createElement('a');
      link.className = kind;
      link.href = url || base_url + asset.file;
      link.title = 'Download ' + d.name + ' ' + description + ', ' + size(asset.bytes);
      link.setAttribute('aria-label', link.title);
      link.innerHTML = '<span></span>' + size(asset.bytes) + '<svg aria-hidden="true"><use href="#down"/></svg>';
      if (kind === 'index' && legacy) {
        link.firstChild.replaceWith(document.createTextNode(text + ' · '));
      } else {
        link.firstChild.textContent = text;
      }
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

fetch('datasets.json?v=5ceb47a99215')
  .then(r => {
    if (!r.ok) throw new Error('Catalog unavailable');
    return r.json();
  })
  .then(mount)
  .catch(() => {
    byId('catalog').hidden = true;
    byId('fallback').hidden = false;
  });
