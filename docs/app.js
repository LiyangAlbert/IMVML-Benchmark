'use strict';

const byId = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const seeds = document.querySelectorAll('[data-seed]');
const modes = document.querySelectorAll('[data-mode]');

function size(bytes) {
  return bytes < 1048576 ? Math.round(bytes / 1024) + ' KiB'
    : (bytes / 1048576).toFixed(1) + ' MiB';
}

function mount({datasets, base_url}) {
  const initial = params.get('seed');
  let seed = [...seeds].some(b => b.dataset.seed === initial) ? initial : 'all';
  const rows = datasets.map(d => {
    const row = document.createElement('tr');
    row.dataset.id = d.id;
    if (params.get('dataset') === d.id) row.className = 'selected';
    row.innerHTML = `
      <th scope="row">${d.name}</th>
      <td data-unit="samples">${d.samples.toLocaleString('en-US')}</td>
      <td data-unit="views">${d.views}</td>
      <td data-unit="labels">${d.labels}</td>
      <td class="files"><a class="feature" href="${base_url + d.data.file}"
        aria-label="Download ${d.name} features"><span>Features</span>${size(d.data.bytes)}${icon('down')}</a></td>
      <td class="files"><a class="index"></a></td>
      <td class="python"><button class="command" aria-label="Copy ${d.name} command"><code></code>${icon('copy')}</button></td>`;
    byId('rows').append(row);
    const command = row.querySelector('button');
    command.onclick = () => copyCommand(command);
    return {dataset:d, index:row.querySelector('.index'), code:row.querySelector('code')};
  });

  function update() {
    const all = seed === 'all';
    seeds.forEach(b => b.setAttribute('aria-pressed', b.dataset.seed === seed));
    byId('index-heading').textContent = all ? 'Index (.zip)' : 'Index (.mat)';
    for (const {dataset:d, index, code} of rows) {
      const file = all ? d.index_zip : d.splits.find(s => String(s.seed) === seed);
      index.href = base_url + file.file;
      index.setAttribute('aria-label', 'Download ' + d.name + ' index, ' +
        (all ? 'all seeds, ZIP' : 'seed ' + seed + ', MAT'));
      index.innerHTML = '<span>Index</span>' + size(file.bytes) + icon('down');
      code.textContent = 'python download.py --dataset ' + d.id + (all ? '' : ' --seed ' + seed);
    }
  }

  seeds.forEach(b => b.onclick = () => {
    seed = b.dataset.seed;
    if (seed === 'all') params.delete('seed');
    else params.set('seed', seed);
    history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : ''));
    update();
  });
  modes.forEach(b => b.onclick = () => {
    byId('catalog').classList.toggle('script', b.dataset.mode === 'python');
    modes.forEach(opt => opt.setAttribute('aria-pressed', opt === b));
  });
  update();
  byId('catalog').hidden = false;
  byId('fallback').hidden = true;
}

async function copyCommand(button) {
  const code = button.querySelector('code');
  const use = button.querySelector('use');
  try {
    await navigator.clipboard.writeText(code.textContent);
    use.setAttribute('href', '#done');
    byId('status').textContent = 'Copied';
    setTimeout(() => {
      use.setAttribute('href', '#copy');
      byId('status').textContent = '';
    }, 1300);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    byId('status').textContent = 'Command selected';
  }
}

fetch('datasets.json')
  .then(r => r.json())
  .then(mount)
  .catch(() => { byId('fallback').hidden = false; });
