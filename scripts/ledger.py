"""Offline pilot reporting. Never emit submitted fields or parser exceptions."""
import argparse
import csv
from datetime import date
import json
import re
import sys
from hashlib import sha256
from pathlib import Path
from statistics import median
from urllib.parse import urlsplit

HEADER = "participant_code,date_utc,source_channel,consent_to_record,team_or_sample,own_records,completed,assisted,manual_seconds,tool_seconds,return_kind,outcome,helpful_next_step,consent_to_quote,approved_public_evidence_url,release_tag".split(",")
CODE = r"[A-Z0-9][A-Z0-9_-]{0,31}"


def require(condition):
    if not condition:
        raise ValueError("Invalid ledger or review settings")


def validate(row):
    require(re.fullmatch(CODE, row["participant_code"]))
    day = date.fromisoformat(row["date_utc"])
    require(day.isoformat() == row["date_utc"] and day <= utc_today())
    require(re.fullmatch(r"[a-z][a-z0-9_-]{0,31}", row["source_channel"]))
    require(row["consent_to_record"] == "yes")
    for key in ("team_or_sample", "own_records", "completed", "assisted"):
        require(row[key] in ("yes", "no"))
    for key in ("manual_seconds", "tool_seconds"):
        require(not row[key] or re.fullmatch(r"[1-9][0-9]{0,4}", row[key]))
    require(row["return_kind"] in ("first", "new", "follow-up"))
    require(row["outcome"] in ("possible", "ambiguous", "none", "uncertain", "abandoned"))
    require((row["completed"] == "no") == (row["outcome"] == "abandoned"))
    require(row["helpful_next_step"] in ("yes", "no", "unknown"))
    require(row["consent_to_quote"] in ("", "yes", "no"))
    link = row["approved_public_evidence_url"]
    if link:
        url = urlsplit(link)
        require(link.startswith("https://") and url.hostname and not url.username and
                not url.password and not url.query and not url.fragment and
                re.fullmatch(r"https://[A-Za-z0-9.-]+/[A-Za-z0-9._/-]+", link))
    require(re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+", row["release_tag"]))


def utc_today():
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).date()


def read_ledger(path):
    with open(path, encoding="utf-8-sig", newline="") as source:
        reader = csv.reader(source, strict=True)
        require(next(reader, None) == HEADER)
        rows = []
        for cells in reader:
            require(len(cells) == len(HEADER))
            row = dict(zip(HEADER, cells))
            validate(row)
            rows.append(row)
        return rows


def identities(rows, merges):
    parent = {r["participant_code"]: r["participant_code"] for r in rows}
    parent.pop("ANON", None)

    def root(code):
        while parent[code] != code:
            code = parent[code]
        return code

    require(isinstance(merges, list))
    for pair in merges:
        require(isinstance(pair, list) and len(pair) == 2)
        require(all(isinstance(c, str) and c in parent for c in pair))
        parent[root(pair[1])] = root(pair[0])
    return {c: root(c) for c in parent}


def resolve_codes(values, codes):
    if values is None:
        return set()
    require(isinstance(values, list) and all(isinstance(c, str) and c in codes for c in values))
    return {codes[c] for c in values}


def reviewable_links(completed, codes, revoked):
    # Shared links require permission from every associated participant.
    approved, blocked = set(), set()
    for r in completed:
        url = r["approved_public_evidence_url"]
        if not url:
            continue
        person = codes.get(r["participant_code"])
        allowed = person is not None and r["consent_to_quote"] == "yes" and person not in revoked
        (approved if allowed else blocked).add(url)
    return approved - blocked


def report(rows, merges=None, withdrawn=None, revoked=None):
    codes = identities(rows, [] if merges is None else merges)
    removed = resolve_codes(withdrawn, codes)
    denied = resolve_codes(revoked, codes) | removed
    original = rows
    rows = [r for r in rows if codes.get(r["participant_code"]) not in removed]
    anonymous = sum(r["participant_code"] == "ANON" for r in rows)
    rows = list({tuple(r[k] for k in HEADER): r for r in rows if r["participant_code"] in codes}.values())
    eligible = [r for r in rows if r["team_or_sample"] == "no" and r["own_records"] == "yes"]
    completed = [r for r in eligible if r["completed"] == "yes"]
    people = {}
    for r in completed:
        people.setdefault(codes[r["participant_code"]], []).append(r)
    followups, new_payouts = set(), set()
    for person, checks in people.items():
        first = min(r["date_utc"] for r in checks)
        for r in checks:
            if r["date_utc"] <= first:
                continue
            if r["return_kind"] == "follow-up":
                followups.add(person)
            elif r["return_kind"] == "new":
                new_payouts.add(person)
    helpful = unhelpful = assisted = 0
    pairs = []
    for checks in people.values():
        helpful += any(r["helpful_next_step"] == "yes" for r in checks)
        unhelpful += any(r["helpful_next_step"] == "no" for r in checks)
        assisted += any(r["assisted"] == "yes" for r in checks)
        # One paired observation per person. File order breaks same-day ties.
        for r in sorted(checks, key=lambda item: item["date_utc"]):
            if r["manual_seconds"] and r["tool_seconds"]:
                pairs.append((int(r["manual_seconds"]), int(r["tool_seconds"])))
                break
    permitted = reviewable_links(original, codes, denied)
    references = {r["approved_public_evidence_url"] for r in completed} & permitted
    return {"testers": len(people), "anonymous_feedback": anonymous,
            "references_for_review": len(references),
            "helpful": helpful, "unhelpful": unhelpful, "assisted": assisted,
            "paired_testers": len(pairs),
            "manual_median_seconds": median(p[0] for p in pairs) if pairs else None,
            "tool_median_seconds": median(p[1] for p in pairs) if pairs else None,
            "returning": len(followups | new_payouts), "follow_up": len(followups),
            "new_payout": len(new_payouts),
            "completed_checks": len(completed), "excluded": len(rows) - len(eligible),
            "dropouts": len(eligible) - len(completed)}


COUNTS = {"testers", "anonymous_feedback", "references_for_review", "helpful", "unhelpful",
          "assisted", "paired_testers", "returning", "follow_up", "new_payout",
          "completed_checks", "excluded", "dropouts"}
TIMES = {"manual_median_seconds", "tool_median_seconds"}
GROUPS = ("returning", "helpful", "unhelpful", "assisted", "paired_testers")


def public_summary(stats):
    # Fail closed on schema changes. Never serialize an input mapping directly.
    require(set(stats) == COUNTS | TIMES)
    require(all(type(stats[k]) is int and stats[k] >= 0 for k in COUNTS))
    require(all((stats[k] is None if not stats["paired_testers"] else
                 type(stats[k]) in (int, float) and 0 < stats[k] <= 99999) for k in TIMES))
    n = stats["testers"]
    require(all(stats[k] <= n for k in GROUPS))
    if not n:
        return {"testers": 0}
    result = {"testers": n if n >= 5 else None}
    for k in GROUPS:
        if min(stats[k], n - stats[k]) >= 5:
            result[k] = stats[k]
    if "paired_testers" in result:
        for k in TIMES:
            result[k] = stats[k]
    return result


def export(rows, settings):
    require(all(row["source_channel"] != "synthetic" for row in rows))
    return public_summary(report(rows, **settings))


LABELS = {
    "testers": "Distinct testers",
    "returning": "Returned on a later UTC day",
    "helpful": "Reported a useful next step",
    "unhelpful": "Reported no benefit",
    "assisted": "Received assistance",
    "paired_testers": "Testers with paired times",
    "manual_median_seconds": "Median by eye (seconds)",
    "tool_median_seconds": "Median with PoolCheck (seconds)",
}


def render(rows, settings):
    data = export(rows, settings)
    day = utc_today().isoformat()
    lines = [f'  <p>Evidence review · <time datetime="{day}">{day} UTC</time></p>',
             '  <section id="summary">']
    if data["testers"] == 0:
        lines.extend(['    <h2>No reports yet</h2>',
                      '    <p>No qualifying completed checks have been reported. Demand remains unknown.</p>'])
    elif data["testers"] is None:
        lines.extend(['    <h2>Limited reports</h2>',
                      '    <p>The group is too small to publish a count.</p>'])
    else:
        lines.extend(['    <h2>Reported use</h2>', '    <dl>'])
        for key, label in LABELS.items():
            if key in data:
                lines.append(f'      <dt>{label}</dt><dd>{data[key]}</dd>')
        lines.append('    </dl>')
    lines.append('  </section>')
    return "\n".join(lines)


def update_page(path, fragment, approval):
    require(approval == sha256(fragment.encode()).hexdigest())
    before, start, rest = path.read_text(encoding="utf8").partition("<!-- evidence:start -->")
    _, end, after = rest.partition("<!-- evidence:end -->")
    require(start and end)
    path.write_text(before + start + "\n" + fragment + "\n  " + end + after, encoding="utf8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("ledger")
    parser.add_argument("--settings")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--public", action="store_true")
    mode.add_argument("--preview", action="store_true")
    mode.add_argument("--approve")
    args = parser.parse_args()
    try:
        settings = {}
        if args.settings:
            with open(args.settings, encoding="utf-8-sig") as source:
                settings = json.load(source)
            require(isinstance(settings, dict) and set(settings) <= {"merges", "withdrawn", "revoked"})
            require(all(isinstance(value, list) for value in settings.values()))
        rows = read_ledger(args.ledger)
        if args.preview or args.approve is not None:
            fragment = render(rows, settings)
            if args.preview:
                print(fragment)
                print("Review digest", sha256(fragment.encode()).hexdigest())
            else:
                update_page(Path(__file__).resolve().parents[1] / "evidence.html", fragment, args.approve)
            return 0
        summary = export(rows, settings) if args.public else report(rows, **settings)
        print(json.dumps(summary, sort_keys=True))
    except (ValueError, OSError, csv.Error):
        print("Report rejected. Check access, schema, consent and review digest locally.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
