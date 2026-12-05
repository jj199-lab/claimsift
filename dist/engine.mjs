export const revisions = [
  { id: 'original', recorded: '2026-11-20 22:30 UTC', totals: { BTC: [130, 62, 155, 66, 87], ETH: [18, -9, 27, 10, -12] } },
  { id: 'revised', recorded: '2026-11-21 15:00 UTC', totals: { BTC: [130, 62, 155, 66, 93], ETH: [18, -9, 27, 10, -12] } },
];
export const dates = ['Nov 16', 'Nov 17', 'Nov 18', 'Nov 19', 'Nov 20'];
export const sources = {
  BTC: 'https://farside.co.uk/bitcoin-etf-flow-all-data/',
  ETH: 'https://farside.co.uk/ethereum-etf-flow-all-data/',
};
export const historical = {
  id: 'historical-2026-11-20',
  recorded: 'Nov 16–20, 2026',
  totals: {
    BTC: [7.9, -239.9, -306.5, -582.3, -669.2],
    ETH: [-8.4, -29.1, -39.8, -131.2, -97.3],
  },
};
export const examples = [
  'U.S. Bitcoin ETFs saw $1.79 billion in net outflows on Nov 20. Institutions are selling.',
  'U.S. Ethereum ETFs saw $97.3 million in net outflows on Nov 20.',
  'U.S. Bitcoin ETFs recorded $1.79 billion in net outflows over the last five sessions.',
];
export const sampleClaim = 'U.S. Bitcoin ETFs took in $500 million today. Institutions are piling in.';
export const money = value => (value < 0 ? '−' : '') + '$' + new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(Math.abs(value)) + 'M';

export function checkClaim(input, version = 'revised') {
  const historyMode = version === historical.id;
  const revision = historyMode ? historical : revisions.find(item => item.id === version);
  if (!revision) return { issue: 'This evidence version is unavailable.' };
  const claim = input.trim().replace(/\s+/g, ' ');
  if (!claim || claim.length > 500) return { issue: 'Enter a claim between 1 and 500 characters.' };

  const attributionPattern = /\b(institutions?|institutional|retail|whales?|smart money|hedge funds?)\b/i;
  const attribution = attributionPattern.test(claim);
  const sessionsPattern = /\b(?:over|across|in|for) (?:the )?(?:past |last )?(?:five|5) (?:trading )?(?:days|sessions)\b/i;
  const dailyPattern = /\btoday\b|\b(?:nov(?:ember)?\.?\s+20)(?:,?\s+2026)?\b|\b2026-11-20\b/i;
  const periods = [sessionsPattern.test(claim), dailyPattern.test(claim)];
  const assetMatches = [/(?:\bbitcoin\b|\bBTC\b)/i.test(claim), /(?:\bethereum\b|\bETH\b)/i.test(claim)];
  const amounts = [...claim.matchAll(/\$\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(billion|million|bn|mn|[bm])\b/gi)];
  const inflow = /\b(?:net inflows?|took in|saw inflows?|recorded inflows?)\b/i.test(claim);
  const outflow = /\b(?:net outflows?|saw outflows?|recorded outflows?|lost)\b/i.test(claim);

  if (!/\betfs?\b/i.test(claim) || !/\b(?:U\.?S\.?|United States)\s/i.test(claim) ||
      assetMatches.filter(Boolean).length !== 1 || amounts.length !== 1 ||
      periods.filter(Boolean).length !== 1 || inflow === outflow ||
      /\b(?:futures?|canada|hong kong|global|total assets|aum|volume|yesterday|week to date|all.time|since inception|almost|nearly|around|about|roughly|approximately|at least|more than|less than|did(?:n’t|n't| not)|never|could|may|might|expect|forecast|projected|if)\b/i.test(claim) ||
      (claim.match(/\$/g) || []).length !== 1 ||
      /[,:;]\s*\b(?:and|but|while)\b/i.test(claim)) {
    return { issue: 'This claim is outside the selected evidence coverage. Use one exact U.S. spot BTC or ETH ETF net-flow amount, and specify today (Nov 20 in this demo) or the last five trading sessions.' };
  }

  const body = claim.replace(/\s*(?:[.!?;]|\s[–—]\s)\s*(?=[^.!?]*\b(?:institutions?|institutional|retail|whales?|smart money|hedge funds?)\b).*$/i, '');
  const known = body
    .replace(amounts[0][0], ' ')
    .replace(sessionsPattern, ' ')
    .replace(dailyPattern, ' ')
    .replace(/\b(?:U\.?S\.?|United States)\s/gi, ' ')
    .replace(/\b(?:bitcoin|BTC|ethereum|ETH|spot|ETFs?|collectively|took in|saw|recorded|reported|posted|registered|had|lost|of|in|on|the|net|inflows?|outflows?)\b/gi, ' ')
    .replace(/[\s.,!?]+/g, '');
  if (known) return { issue: 'The checker could not isolate a single net-flow statement. Try one of the examples or remove extra wording.' };

  const asset = assetMatches[0] ? 'BTC' : 'ETH';
  const values = revision.totals[asset];
  const total = Math.round(values.reduce((sum, val) => sum + val, 0) * 1000) / 1000;
  const daily = values.at(-1);
  const raw = Number(amounts[0][1].replaceAll(',', ''));
  const claimed = raw * (/^(b|bn|billion)$/i.test(amounts[0][2]) ? 1000 : 1) * (outflow ? -1 : 1);
  if (!Number.isFinite(claimed)) return { issue: 'The entered amount is outside the supported range.' };
  const match = (left, right) => Math.abs(left - right) < 0.000001;
  const weekly = periods[0];
  const actual = weekly ? total : daily;
  const verdict = match(claimed, actual) ? (attribution ? 'Partly supported' : 'Supported') :
    !weekly && match(claimed, total) ? 'Wrong time window' : 'Amount differs';
  const result = { claim, revision, asset, values, total, daily, claimed, weekly, actual, verdict, attribution, historyMode };
  if (historyMode) return result;

  const alternateVersion = version === 'revised' ? 'original' : 'revised';
  const otherValues = revisions.find(item => item.id === alternateVersion).totals[asset];
  const otherTotal = otherValues.reduce((sum, value) => sum + value, 0);

  return { ...result, alternateVersion,
    revisionChanged: daily !== otherValues.at(-1),
    originalDaily: version === 'original' ? daily : otherValues.at(-1),
    revisedDaily: version === 'revised' ? daily : otherValues.at(-1),
    originalTotal: version === 'original' ? total : otherTotal,
    revisedTotal: version === 'revised' ? total : otherTotal };
}
