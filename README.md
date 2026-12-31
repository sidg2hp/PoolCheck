# PoolCheck

[Open the public pilot](https://sidg2hp.github.io/PoolCheck/) · [Download v0.5.0](https://github.com/sidg2hp/PoolCheck/releases/tag/v0.5.0) · [Pilot evidence](https://sidg2hp.github.io/PoolCheck/evidence.html)

For full checks use Node 24, Python 3 and CHROME_PATH pointing to Chrome. Run `npm ci --ignore-scripts`, `node node_modules/playwright-core/cli.js install firefox webkit` (add `--with-deps` on Linux), then `npm run verify`. See [release and rollback instructions](RELEASING.md).

Independent, offline tool for preparing a LuckyPool RandomX payout and a Tari Universe desktop receipt. Open **index.html** in an extracted copy of this repository. No server, account, internet connection or wallet required.

The walkthrough uses fictional records. Choose **Enter records privately** to compare one paid mainnet XTM payment with one to ten completed incoming L1 receipts. Enter the exact amount with a decimal point, YYYY-MM-DD, 24-hour HH:mm and the offset at the time of each record (for example Z or +05:30). Check both histories for other entries of the same amount before selecting **Compare records**.

A possible match requires exact net equality within 24 hours on either side of the payout, including the endpoints. Repeated amounts can make the result ambiguous. The window cannot establish a payout deadline, sender or finality.

Try a synthetic payout of 12.345678 XTM at 12:00 Z on 2027-01-05 and a receipt of the same amount at 17:35 +05:30 that day. Choose **No other entries** and compare. Receipt 1 should show +5 min. Changing the receipt to 17:25 gives −5 min. A negative difference means the displayed receipt time precedes the pool time. Check the offsets before interpreting it.

Use **Add receipt** to include another entry. Removing a row preserves the other records and renumbers the display. Invalid fields appear in a linked summary. Edits clear the previous result until you compare again. Ambiguous candidates appear in entry order with time differences and buttons to revisit each row.

**Ask support** previews a fixed question based on the outcome. **Copy question** writes only that text after you click. If the browser blocks copying, copy the selected text manually. No message is sent. The app never reads the clipboard. A copied question can remain on the device after resetting.

The app holds records in page memory. Changing to an unsupported route, losing readiness, clearing, leaving or reloading discards them. No submission, account, analytics or wallet details are needed. Use synthetic values until the live field checks in the [field guide](guide.md) are complete.

Run `node --test` from this directory with Node 22 or newer. MIT licensed.

With Python 3 and the browser test environment below, run `python scripts/package.py`. The build produces a static site, PoolCheck.zip and SHA256SUMS in dist. It tests a separate extraction offline and rejects unexpected output files. The archive contains only the runtime assets, field guide and MIT license. Extract the whole ZIP before opening index.html.

**Check another payment** clears everything except your route. Print a blank worksheet or download a generic calendar event from the private entry page. Importing the event may sync it with your calendar provider. The [optional visit survey](feedback.html) prepares a reply for manual sharing with your pilot contact.

**Hide and clear** or Escape removes your records and hides the comparison. Resuming starts empty. Simply switching tabs preserves your work. Check the UTC preview for date changes before comparing. On touch devices without a native date picker, enter eight digits in YYYYMMDD order.

The release gate runs a synthetic ten-receipt scenario from the extracted ZIP, covering midnight, duplicate amounts, removal, renumbering and reset. History checks use Chromium, Firefox and WebKit. Tab duplication is simulated with a second tab and restored controls.

## Contest edition v0.5.0

Try [one receipt](https://sidg2hp.github.io/PoolCheck/#sample), [two receipts](https://sidg2hp.github.io/PoolCheck/#duplicate) and [a syncing wallet](https://sidg2hp.github.io/PoolCheck/#unsynced). See the [guide](guide.md) and [release checks](https://sidg2hp.github.io/PoolCheck/release.html). The evidence cutoff is 31 December 2026 UTC. No qualifying pilot reports were available.

Extract the download next to the ZIP and SHA256SUMS. The first checksum covers the ZIP and the remaining entries cover every extracted file. On systems with GNU coreutils run `sha256sum -c SHA256SUMS` in that directory.

## Try the pilot

See the [offline reporting instructions](pilot.md#offline-reporting) for voluntary feedback. The website has no ledger access. The published summary contains reviewed aggregates only.

Follow the [trial protocol](pilot.md) with the sample records. Switch to two receipts, then use the checklist to distinguish earned rewards from dispatched payments. Keep real records out of this sample build.

For the optional offline browser check, install `playwright-core` as a development tool, set `CHROME_PATH` to a local Chromium executable and run `node qa/walkthrough.cjs`. It checks keyboard interaction, both sample outcomes, all three guidance branches and horizontal overflow at 320 and 1100 pixels.

Run `node qa/entry.cjs` in the same environment to exercise the readiness checks, record validation, clearing, history navigation and storage with synthetic records.

Run `node qa/workflow.cjs` to check receipt management, ambiguity, error links, demo isolation and support previews. Clipboard writes use a test double for success, denial, late completion and missing browser support.
