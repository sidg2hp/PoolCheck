# Five-miner trial

## Rehearsal now

Use only the built-in fictional example. Open index.html offline, convert 17:35 IST to 12:05 UTC and compare with 12:00 UTC. Ask why the result is uncertain. Add the second receipt. Both equal amounts must remain plausible. Choose accrued rewards in the checklist and confirm the next step is to wait for a payment record.

## Private pilot after commit 15

Only proceed after checking offline isolation, reset, precision and the supported route. Recruit five volunteers who use LuckyPool RandomX and receive XTM directly in Tari Universe desktop. Confirm contest fit with the organizer separately. Obtain consent before recording any outcome. Participation is voluntary. Anyone can stop or request deletion.

**Prompt** — “Using a completed payout, find a possible receipt or explain why you can’t identify one. Keep the screens and all financial details private. Tell me when you have an answer, even if the answer is uncertain.”

1. Verify the pool offers the net amount and timezone and the wallet shows adequate precision. Record software version and field availability only. If unsupported, document the blocker and stop.
2. Alternate methods. Volunteers 1, 3 and 5 check by eye first. Volunteers 2 and 4 try the local checker first. Repeat with the same records using the other method. Flag the potential learning effect.
3. Time each attempt from seeing the task to stating the outcome. Record assistance and abandonment. Leave uncompleted timings blank. Do not ask anyone to share a screen, copy wallet records to chat or make a transaction.
4. Ask what action the result helped them take, where they hesitated and whether they would try again after another payout. Record negative results too.
5. Clear the session. Store a random tester code, consent, date, order, timings and outcomes outside the repo. Keep contact details separate. Obtain separate permission before quoting. Delete linkages after judging and honor withdrawals.

## Fictional scoring exercise

All rows below are invented. They count as zero real users.

| Code | First method | Eye seconds | Tool seconds | Finished unaided | Useful action | Would return |
|---|---|---:|---:|---|---|---|
| Demo A | Eye | 90 | 60 | Yes | Yes | Yes |
| Demo B | Tool | 65 | 75 | Yes | No | No |
| Demo C | Eye | 80 | 55 | Yes | Yes | Yes |
| Demo D | Tool | 70 | 100 | No | No | No |
| Demo E | Eye | 50 | | No | No | No |

Expected rehearsal tally is three unaided completions, two useful actions and two willing to return. Demo E abandoned the tool. Willingness is not a repeat visit.

## Offline reporting

Keep the CSV, review settings and all contact details outside this repository. Use Python 3.10 or newer. The reporting tool runs locally and does not contact a server. Only the synthetic fixture belongs in source control.

Use the exact header in [the fictional example](tests/fixtures/synthetic.csv). Keep the real file separate. Never relabel fictional data. Use one line per voluntary check and no free text.

- Use a random uppercase code with digits, underscores or hyphens, at most 32 characters. Reserve `ANON` for unlinked comments. Record UTC dates as YYYY-MM-DD and a lowercase source label. Reserve `synthetic` for exercises.
- Record consent as `yes` before collecting a row. Use `yes` or `no` for team or sample, own records, completed and assisted. Do not enroll bots. Use `first`, `new` or `follow-up` for the visit. Use `possible`, `ambiguous`, `none` or `uncertain` for a completed check and `abandoned` for an incomplete attempt.
- Mark the next step `yes`, `no` or `unknown`. Record both times in positive whole seconds, leaving missing times blank. Record the software tag as vX.Y.Z. A blank or negative quote permission grants no rights. Only enter an explicitly approved HTTPS reference without query or fragment. Review it manually for consent and identifying information. The report counts eligible references without exporting links or quotes.

Run `python scripts/ledger.py PATH_TO_CSV --settings PATH_TO_JSON`. An example private settings file is `{"merges":[["ALPHA","BETA"]],"withdrawn":["GAMMA"],"revoked":["DELTA"]}`. Use only codes present in the ledger. Omit settings when no decisions apply. Merge confirmed aliases only. Withdrawals remove the whole linked person from calculations. Revocations remove reference permission across aliases. Rebuild after each change, remove withdrawn private records and any obsolete settings, and replace affected public summaries. Handle deletion of unlinked comments directly in the private file.

Exact repeated coded rows count once. Dropouts count incomplete own-record attempts separately. A return needs a later UTC day with a completed follow-up or new payout. Return types and positive and negative experiences can overlap. Each person counts once per measure. For both medians use the earliest complete pair per person, breaking date ties in file order. Compare the reported paired denominator with total testers.

Add `--public` for restricted JSON or `--preview` for the dated HTML. Inspect consent, aliases, withdrawals, denominators, prior releases and any inference risk across reports. Counts below five and subgroup counts with fewer than five people outside the group are withheld. Paired medians require a publishable denominator. Only after review replace `--preview` with `--approve REVIEW_DIGEST` using the printed digest. Review the evidence page diff before release. This edits the local page only.

The A/B/C/D exercise is separate from the five-person timing rehearsal above. A returns, B receives help, C tries a sample and D stops. Expected fictional totals are two qualifying testers, one return and one dropout. These exercises provide no evidence of real adoption.

## Decision

Continue only with at least three unaided completions, two useful actions, two volunteers willing to return and at least one genuine supported comparison. If three find checking by eye faster without any added benefit, prioritize the first-payout guide. If fields are missing or rounded, keep that route guidance-only. A shortage of volunteers leaves demand unknown.
