# PoolCheck

Independent, offline walkthrough of a LuckyPool RandomX payout and a Tari Universe desktop receipt. Open **index.html** in an extracted copy of this repository. No server, account, internet connection or wallet required.

Only fictional records are shown. This version cannot check your own payments. See the [field guide](guide.md) for what to look for privately.

Run `node --test` from this directory with Node 22 or newer. MIT licensed.

## Try the pilot

Follow the [trial protocol](pilot.md) with the sample records. Switch to two receipts, then use the checklist to distinguish earned rewards from dispatched payments. Keep real records out of this sample build.

For the optional offline browser check, install `playwright-core` as a development tool, set `CHROME_PATH` to a local Chromium executable and run `node qa/walkthrough.cjs`. It checks keyboard interaction, both sample outcomes, all three guidance branches and horizontal overflow at 320 and 1100 pixels.
