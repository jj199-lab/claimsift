# ClaimSift

ClaimSift checks supported U.S. spot BTC and ETH ETF flow statements against a
dated Farside Investors snapshot. The workspace shows the daily values, links
to the source, exports a CSV, and saves checks in the current browser.

The historical snapshot covers November 16–20, 2026. A separate illustrative
data set demonstrates how evidence revisions can change a result. The app uses
a bounded text parser and identifies when a claim falls outside its coverage.

Serve `dist/` over HTTP with any static hosting provider. Use `dist` as the
publish directory with no build command. Result links keep the claim and
evidence version in the URL fragment. Share links only for claims you intend
others to read.

For live data, the next integration requires a server-side SoSoValue adapter
that reads `SOSO_API_KEY` from a runtime secret and retains source snapshots
when their values change.
