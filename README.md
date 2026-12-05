# ClaimSift

ClaimSift checks supported U.S. spot BTC and ETH ETF flow statements against
illustrative daily figures. It shows the source version, calculation, and
revision history. Buyer identity is outside the scope of aggregate flow data.

Serve `dist/` over HTTP with a static file server. There is no compilation
step or dependency installation. Result links keep the claim and optional
evidence version in the URL fragment. A link contains the claim text, so only
share links for claims you intend others to read.

This version uses fictional data and a bounded text parser. The next milestone
is a server-side SoSoValue adapter that reads `SOSO_API_KEY` from a runtime
secret and retains source snapshots when their values change.
