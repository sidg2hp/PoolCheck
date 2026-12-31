"""Build a deterministic offline archive and a matching static site."""
from hashlib import sha256
from pathlib import Path
import tempfile
import zipfile
import subprocess
import re

ROOT = Path(__file__).resolve().parents[1]
FILES = (
    "index.html", "entry.html", "evidence.html", "release.html", "style.css", "sample.js",
    "feedback.html", "feedback.js",
    "calendar.js", "reminder.html", "reminder.js",
    "entry.js", "core.js", "records.js", "receipts.js", "support.js", "LICENSE", "guide.md",
)


def archive(target):
    with zipfile.ZipFile(target, "w") as bundle:
        for name in FILES:
            source = ROOT / name
            if source.is_symlink():
                raise ValueError(name)
            data = source.read_bytes().replace(b"\r\n", b"\n")
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            bundle.writestr(info, data)


def build():
    if any(Path(name).suffix not in {".html", ".css", ".js"} and name not in {"LICENSE", "guide.md"}
           for name in FILES):
        raise ValueError("Unexpected private or non-runtime asset")
    output = ROOT / "dist"
    output.mkdir(exist_ok=True)
    target = output / "PoolCheck.zip"
    extra = {f.name for f in output.iterdir()} - set(FILES) - {target.name, "SHA256SUMS"}
    if extra:
        raise ValueError(f"Unexpected output files: {extra}")
    archive(target)
    with tempfile.TemporaryDirectory(prefix="PoolCheck clean install ") as temp:
        path = Path(temp)
        archive(path / "second.zip")
        if target.read_bytes() != (path / "second.zip").read_bytes():
            raise ValueError("Archive changed between builds")
        with zipfile.ZipFile(target) as bundle:
            if tuple(bundle.namelist()) != FILES or bundle.testzip():
                raise ValueError("Package manifest or integrity failure")
            bundle.extractall(path)
            for name in FILES:
                data = (path / name).read_bytes()
                if name.endswith(".html"):
                    for link in re.findall(r'(?:href|src)="([^"]+)"', data.decode()):
                        if not link.startswith("https://") and link not in FILES and link not in ("#sample", "#duplicate", "#unsynced"):
                            raise ValueError(f"Broken reference: {link}")
                (output / name).write_bytes(data)
        for suite in ("walkthrough", "workflow", "pilot"):
            subprocess.run(["node", str(ROOT / "qa" / (suite + ".cjs"))], cwd=path, check=True)
    digest = sha256(target.read_bytes()).hexdigest()
    (output / "SHA256SUMS").write_bytes(f"{digest}  {target.name}\n".encode())
    print("Offline package verified", digest)


if __name__ == "__main__":
    build()
