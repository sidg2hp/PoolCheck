"""Check the actual archived bytes, including links in the volunteer guide."""
from datetime import date
import re

SCENARIOS = {"sample", "duplicate", "unsynced"}


def audit(files):
    def check(value):
        if not value:
            raise ValueError("Evidence bundle failed validation")

    for name, text in files.items():
        check(re.fullmatch(r"[a-z]+\.(?:html|css|js)|LICENSE|guide\.md", name))
        check(not re.search(r"participant_code|consent_to_record|approved_public_evidence_url|synthetic\.csv", text))
        if name.endswith(".html"):
            links = re.findall(r'(?:href|src)="([^"]+)"', text)
        elif name == "guide.md":
            links = re.findall(r"\]\(([^)]+)\)", text)
        else:
            continue
        for link in links:
            if link.startswith("https://"):
                continue
            target, marker, fragment = link.partition("#")
            target = target or name
            check(target in files)
            if marker:
                check(target == "index.html" and fragment in SCENARIOS)
    for scenario in SCENARIOS:
        check(f'href="#{scenario}"' in files["index.html"])
        check(f"(index.html#{scenario})" in files["guide.md"])
    check("MIT License" in files["LICENSE"] and "Permission is hereby granted" in files["LICENSE"])
    for source in ("https://luckypool.io/tarirx", "universe/issues/3688", "universe/blob/v1.6.24/"):
        check(source in files["guide.md"])
    for page in ("entry.html", "index.html", "release.html", "evidence.html"):
        check("v0.5.0" in files[page])
    check("SHA256SUMS" in files["release.html"] and "31 December 2026 UTC" in files["release.html"])
    evidence = files["evidence.html"]
    check('datetime="2026-12-31"' in evidence and "No reports yet" in evidence)
    match = re.search(r'<time datetime="([0-9-]+)">([^<]+)</time>', evidence)
    check(match and date.fromisoformat(match[1]).isoformat() + " UTC" == match[2])
    check('id="summary"' in evidence and 'pilot.md' in evidence and 'self-reports' in evidence)
    check(any(f"<h2>{title}</h2>" in evidence for title in ("No reports yet", "Limited reports", "Reported use")))
    check(all(int(cell) >= 5 for cell in re.findall(r"(?<!seconds\))</dt><dd>(\d+)</dd>", evidence)))
