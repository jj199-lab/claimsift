import { checkClaim, examples, dates, money } from './engine.mjs';

const input = document.querySelector('#claim');
const output = document.querySelector('#result');
const title = document.querySelector('#result-title');
const share = document.querySelector('#share');
const announce = document.querySelector('#announce');
const fallback = document.querySelector('#share-fallback');
const linkInput = document.querySelector('#share-link');
let current;
let pinnedVersion;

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
  share.textContent = 'Copy link';
  if (focus) title.focus();

  if (current.issue) {
    output.append(element('p', current.issue, 'notice'));
    announce.textContent = current.issue;
    return;
  }

  const { verdict, claimed, actual, daily, total, asset, weekly, attribution, values, revision } = current;
  const time = weekly ? 'Nov 16–20' : 'Nov 20';
  const description = verdict === 'Wrong time window'
    ? `${money(claimed)} matches the five-session total for this evidence version. The Nov 20 figure was ${money(daily)}.`
    : `The sample records ${money(actual)} in ${asset} ETF net flows for ${time}.`;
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
  evidence.append(element('summary', 'Evidence and calculation'));
  const table = element('table');
  table.append(element('caption', `${asset} ETF net flows · illustrative USD figures`));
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
  output.append(evidence);

  const history = element('details', undefined, 'detail');
  history.append(element('summary', 'Evidence history'), element('p', `Viewing the ${revision.id} sample · ${revision.recorded}.`, 'muted'));
  const revisionNote = current.revisionChanged
    ? `Nov 20 changed from ${money(current.originalDaily)} to ${money(current.revisedDaily)}. The five-session total changed from ${money(current.originalTotal)} to ${money(current.revisedTotal)}.`
    : 'The recorded amounts for this asset match across both sample versions.';
  const switchVersion = element('button', `View ${current.alternateVersion} evidence`, 'secondary');
  switchVersion.type = 'button';
  switchVersion.addEventListener('click', () => {
    pinnedVersion = current.alternateVersion === 'revised' ? undefined : current.alternateVersion;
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
  pinnedVersion = params.get('version') || undefined;
  input.value = (params.get('claim') || examples[0]).slice(0, 500);
  render(input.value);
}

document.querySelector('#claim-form').addEventListener('submit', event => {
  event.preventDefault();
  pinnedVersion = undefined;
  render(input.value, true);
});
document.querySelectorAll('[data-example]').forEach(button => {
  button.addEventListener('click', () => {
    input.value = examples[Number(button.dataset.example)];
    pinnedVersion = undefined;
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
window.addEventListener('hashchange', load);
load();
