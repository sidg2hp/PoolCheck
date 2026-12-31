# Where to find a direct XTM payout

This pilot covers LuckyPool RandomX paying mainnet XTM directly to Tari Universe desktop. It cannot identify exchange deposits, swaps, bridged assets or Ootle TARI.

## Trace one payment privately

1. In your usual [LuckyPool CPU dashboard](https://luckypool.io/tarirx), find payments for your own miner. A balance or a pending reward is not a dispatched payment. Choose one completed payout and check whether it shows the **net XTM sent** and **date, time and time zone**. Stop if a fee or rounding hides the exact net amount.
2. In your synced Universe desktop wallet open L1 transaction history. Look for completed incoming entries labelled **Received**. Open details to inspect direction, status, XTM amount and date. Confirm the year and UTC offset in effect on that date. Never infer a time zone from the pool's location.
3. Compare exact amounts and convert times to UTC. A wallet entry at 17:35 India time is 12:05 UTC. If the pool paid at 12:00 UTC on the same date, the difference is five minutes. Look for other payments and receipts of the same amount. Even one plausible receipt cannot prove its sender or settlement.

Keep your screen private. No one needs your address, seed, wallet files, transaction IDs or screenshots for this trial. When a field is missing, report the field name only.

## Source review · 30 December 2026

| Source | What it establishes | Still to check with a volunteer |
|---|---|---|
| [LuckyPool RandomX](https://luckypool.io/tarirx) | The dashboard lists payments. | Live screen labels, amount precision, net fees and timestamp zone. |
| [Universe transaction fields, edaf65e](https://github.com/tari-project/universe/blob/edaf65ef637f21451de631b67bb5fda721d2c732/src/components/transactions/history/transactionDetails/getTransactionListEntries.tsx) | Status, direction, amount and date fields exist in source. | Installed desktop version and displayed precision. |
| [Universe issue 3688](https://github.com/tari-project/universe/issues/3688) | Payouts may appear as ordinary receipts. | Whether the user's version already labels pool payments. |

No live wallet or miner has been tested. Before supporting this route, record the client version, review date and whether both screens provide exact amounts and unambiguous timestamps. Do not collect payment data.

## Compatibility record · 31 December 2026

No installed Universe desktop versions or private LuckyPool dashboards have been tested. Only fictional records have passed the comparison tests. The route is conditional.

- **LuckyPool RandomX**. The [public listing](https://luckypool.io/tarirx) identifies the CPU pool. Live payment labels, net fees, decimals and timestamp zone remain unverified. Require a paid record with an exact net amount.
- **Universe desktop v1.6.24**. Source review only. English [wallet labels](https://github.com/tari-project/universe/blob/v1.6.24/public/locales/en/wallet.json) include Status, Direction, Amount and Date. The [details view](https://github.com/tari-project/universe/blob/v1.6.24/src/components/transactions/history/transactionDetails/getTransactionListEntries.tsx) selects a [formatter](https://github.com/tari-project/universe/blob/v1.6.24/src/utils/formatters.ts) that can round amounts. The [date helper](https://github.com/tari-project/universe/blob/v1.6.24/src/components/transactions/history/helpers.ts) requests month, day, hour and minute without year or zone. Stop unless full precision, year and historical offset can be confirmed independently.
- **PoolCheck inputs**. Net amount and Received amount accept positive XTM with up to six decimals. Use YYYY-MM-DD, HH:mm and Z or a signed UTC offset for that day. Never pad a rounded display to infer exact digits.
- **Unsupported**. Other pools, exchange credit, swaps, bridges, mobile wallets and L2 transfers. No other desktop release has been verified.
