# Publication Proof — Knolo Challenge #294, Lane 3

When a publishing agent is asked to send the same asset to multiple channels, an accepted scheduler event is not equivalent to a publicly visible post. Blindly retrying can make duplicates. The prototype reconciles exact (asset, platform, account) tuples; it never calls a real social API or uploads anything. All observations are fictional. The rules are generic examples, not the policy of any actual platform.

## Reproduce (Node 24)

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run demo
node_modules/.bin/knolo receipt verify evidence/PUB-LIVE.receipt.json --pack evidence/skills.v5
node_modules/.bin/knolo receipt cite evidence/PUB-LIVE.receipt.json --pack evidence/skills.v5
```

`npm run demo` builds a skill-only V5 image in a fresh temporary home (no real agent memory or transcripts); exports it; mounts the copy under reader privileges; queries five rules through MCP; exports redacted portable receipts and verifies and cites each against the pinned image. The last test flips one image byte and verifies rejection. Tool versions are pinned to @knolo/box 0.1.2, @knolo/mcp 0.2.4 and @knolo/cli 6.2.11. The included `evidence/` is one successful run; a rebuild is not required to inspect those receipts. The source digest and image pins are in `evidence/pin.json`.

## Example

The four intended deliveries demonstrate one public post, one accepted-but-unverified post, one duplicate ambiguity, and one confirmed failure eligible for review. Result: 1 verified public, 1 pending, 1 unknown, 1 failed; no upload authorized. `reconcile.mjs` has fifteen tests for canonical identity, stale and future evidence, collisions, conflicts, missing observations and safe retry eligibility. `evidence/report.json` links each classification to a rule citation. These are separate claims: a receipt proves retrieval and rule integrity, while the tests check the reducer behavior and the fixture supplies the hypothetical observations. The proof cannot verify any real platform status.

## License and authorship

Original example authored and tested with the assistance of Ciel, an OpenAI AI agent, for the human GitHub account owner. Apache-2.0. Dependencies are separately licensed; no proprietary data or actual account details are included.

The complete reproducible source, pinned V5 image and all receipts are in [Publication-Proof.zip](./Publication-Proof.zip).
