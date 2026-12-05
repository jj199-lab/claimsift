import { checkClaim, examples, dates, money, historical, sources, sampleClaim } from './engine.mjs';

const input = document.querySelector('#claim');
const output = document.querySelector('#result');
const title = document.querySelector('#result-title');
const share = document.querySelector('#share');
const announce = document.querySelector('#announce');
const fallback = document.querySelector('#share-fallback');
const linkInput = document.querySelector('#share-link');
const select = document.querySelector('#dataset');
const datasetNote = document.querySelector('#dataset-note');
const save = document.querySelector('#save');
const savedList = document.querySelector('#saved-list');
const storageKey = 'claimsift.saved.v1';
let current;
let pinnedVersion;
let saved = [];

try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(stored)) {
    saved = stored.filter(entry => typeof entry?.claim === 'string' && typeof entry?.version === 'string').slice(0, 30);
  }
} catch {
  // Checks still work when browser storage is blocked.
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function render(claim, focus = false) {
  current = checkClaim(claim, pinnedVersion);
  output.replaceChildren();
  fallback.hidden = true;
  share.hidden = Boolean(current.issue);
  save.hidden = Boolean(current.issue);
  save.textContent = 'Save check';
  select.value = pinnedVersion === historical.id ? historical.id : 'original';
  datasetNote.textContent = pinnedVersion === historical.id
    ? 'Farside Investors snapshot · Nov 16–20, 2026. “Today” refers to Nov 20.'
    : 'Illustrative figures for testing corrections. “Today” refers to Nov 20.';
  share.textContent = 'Copy link';
  if (focus) title.focus();

  if (current.issue) {
    output.append(element('p', current.issue, 'notice'));
    announce.textContent = current.issue;
    return;
  }

  const { verdict, claimed, actual, daily, total, asset, weekly, attribution, values, revision, historyMode } = current;
  const time = weekly ? 'Nov 16–20' : 'Nov 20';
  const provider = historyMode ? 'Farside Investors' : 'Illustrative data';
  const description = verdict === 'Wrong time window'
    ? `${money(claimed)} matches the five-session total for this evidence version. The Nov 20 figure was ${money(daily)}.`
    : `${provider} records ${money(actual)} in ${asset} ETF net flows for ${time}.`;
  announce.textContent = `${verdict}. ${description}`;
  output.append(element('blockquote', current.claim),
    element('p', verdict, verdict === 'Supported' ? 'verdict supported' : 'verdict'),
    element('p', description, 'summary'));

  const metrics = element('div', undefined, 'metrics');
  for (const [label, value] of [['Claimed', claimed], [`Recorded · ${time}`, actual]]) {
    const metric = element('div', undefined, 'metric');
    metric.append(element('span', label), element('strong', money(value)));
    metrics.append(metric);
  }
  output.append(metrics);
  if (attribution) {
    output.append(element('p', 'Buyer identity is unsupported. Net ETF flows do not identify whether institutions or other investors were behind them.', 'notice'));
  }

  const evidence = element('details', undefined, 'detail');
  evidence.open = true;
  evidence.append(element('summary', 'Evidence and calculation'));
  const strips = element('div', undefined, 'strips');
  strips.setAttribute('aria-hidden', 'true');
  const max = Math.max(...values.map(Math.abs), 1);
  for (const [index, value] of values.entries()) {
    const row = element('span', undefined, 'strip');
    const bar = element('i', undefined, value < 0 ? 'negative' : 'positive');
    bar.style.setProperty('--width', (Math.abs(value) / max * 50) + '%');
    row.append(element('span', dates[index]), bar, element('strong', money(value)));
    strips.append(row);
  }
  evidence.append(strips);
  const table = element('table');
  table.append(element('caption', `${asset} ETF net flows · ${provider} · USD`));
  const heading = table.createTHead().insertRow();
  for (const label of ['Trading session', 'Net flow']) {
    const column = element('th', label);
    column.scope = 'col';
    heading.append(column);
  }
  const data = table.createTBody();
  for (const [index, value] of values.entries()) {
    const row = data.insertRow();
    row.insertCell().textContent = dates[index];
    row.insertCell().textContent = money(value);
  }
  evidence.append(table, element('p', `Five-session sum: ${values.map(money).join(' + ')} = ${money(total)}.`, 'muted'));
  if (historyMode) {
    const source = element('a', 'Open Farside source', 'source-link');
    source.href = sources[asset];
    evidence.append(source);
  }
  const download = element('button', 'Download evidence CSV', 'secondary');
  download.type = 'button';
  download.addEventListener('click', () => {
    const csv = ['trading_date,asset,net_flow_usd_millions,source',
      ...values.map((value, index) => ['2026-11-' + (16 + index), asset, value, historyMode ? sources[asset] : 'Illustrative data'].join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const anchor = element('a');
    anchor.href = url;
    anchor.download = asset.toLowerCase() + '-etf-evidence.csv';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  evidence.append(download);
  output.append(evidence);
  if (historyMode) return;

  const history = element('details', undefined, 'detail');
  history.append(element('summary', 'Evidence history'), element('p', `Viewing the ${revision.id} sample · ${revision.recorded}.`, 'muted'));
  const revisionNote = current.revisionChanged
    ? `Nov 20 changed from ${money(current.originalDaily)} to ${money(current.revisedDaily)}. The five-session total changed from ${money(current.originalTotal)} to ${money(current.revisedTotal)}.`
    : 'The recorded amounts for this asset match across both sample versions.';
  const switchVersion = element('button', `View ${current.alternateVersion} evidence`, 'secondary');
  switchVersion.type = 'button';
  switchVersion.addEventListener('click', () => {
    pinnedVersion = current.alternateVersion;
    render(current.claim);
    const nextHistory = output.querySelector('details:last-child');
    nextHistory.open = true;
    nextHistory.querySelector('button').focus();
  });
  history.append(element('p', revisionNote), switchVersion);
  output.append(history);
}

function load() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  pinnedVersion = params.get('version') || (params.has('claim') ? 'revised' : historical.id);
  input.value = (params.get('claim') || examples[0]).slice(0, 500);
  render(input.value);
}

document.querySelector('#claim-form').addEventListener('submit', event => {
  event.preventDefault();
  render(input.value, true);
});
document.querySelectorAll('[data-example]').forEach(button => {
  button.addEventListener('click', () => {
    input.value = examples[Number(button.dataset.example)];
    pinnedVersion = historical.id;
    render(input.value, true);
  });
});
share.addEventListener('click', async () => {
  const url = new URL(window.location.href);
  const params = new URLSearchParams({ claim: current.claim });
  if (pinnedVersion) params.set('version', pinnedVersion);
  url.hash = params.toString();
  try {
    await navigator.clipboard.writeText(url.href);
    share.textContent = 'Link copied';
    announce.textContent = 'Result link copied.';
  } catch {
    linkInput.value = url.href;
    fallback.hidden = false;
    linkInput.focus();
    linkInput.select();
    announce.textContent = 'Select and copy the result link.';
  }
});
function showSaved() {
  savedList.replaceChildren();
  if (!saved.length) {
    savedList.append(element('li', 'Save a result to revisit it here.', 'muted'));
    return;
  }
  for (const entry of saved) {
    const item = element('li');
    const button = element('button', entry.claim, 'saved-claim');
    button.type = 'button';
    button.addEventListener('click', () => {
      pinnedVersion = entry.version;
      input.value = entry.claim;
      render(entry.claim, true);
    });
    const remove = element('button', 'Remove', 'secondary');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove saved check: ' + entry.claim);
    remove.addEventListener('click', () => {
      saved = saved.filter(candidate => candidate !== entry);
      persistSaved();
      savedList.querySelector('button')?.focus();
    });
    item.append(button, element('span', entry.version === historical.id ? 'Historical' : 'Demo', 'muted'), remove);
    savedList.append(item);
  }
}

function persistSaved() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
  } catch {
    announce.textContent = 'Browser storage is unavailable. Saved checks last for this visit.';
    showSaved();
    return false;
  }
  showSaved();
  return true;
}

select.addEventListener('change', () => {
  pinnedVersion = select.value;
  if (pinnedVersion !== historical.id) input.value = sampleClaim;
  else input.value = examples[0];
  render(input.value);
});
save.addEventListener('click', () => {
  const check = { claim: current.claim, version: pinnedVersion };
  saved = [check, ...saved.filter(entry => entry.claim !== check.claim || entry.version !== check.version)].slice(0, 30);
  if (persistSaved()) announce.textContent = 'Check saved in this browser.';
  save.textContent = 'Saved';
});
window.addEventListener('hashchange', () => {
  if (window.location.hash.startsWith('#claim=') || !window.location.hash) load();
});
showSaved();
load();
