#!/usr/bin/env python3
"""Zip the Chrome extension in extension/ for upload to the Chrome Web Store.

  python3 scripts/make_extension.py

Writes dist/gati-chrome-extension.zip, which git ignores: the site links to the Chrome Web Store listing and
does not host the zip. The zip is byte-for-byte repeatable (fixed timestamps, sorted names).
The popup's date helper, extension/bs.js, is a copy of assets/js/bs.js; this script refreshes it first.
"""
import json, pathlib, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "extension", ROOT / "dist/gati-chrome-extension.zip"
KEEP = {".json", ".js", ".html", ".css", ".png"}

def main():
    ver = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))["version"]
    bs = (ROOT / "assets/js/bs.js").read_bytes()
    if (SRC / "bs.js").read_bytes() != bs:
        (SRC / "bs.js").write_bytes(bs); print("extension/bs.js refreshed from assets/js/bs.js")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(SRC.rglob("*")):
            if p.is_file() and p.suffix in KEEP and "store" not in p.relative_to(SRC).parts:   # store/ holds listing text and images, not part of the package
                info = zipfile.ZipInfo(str(p.relative_to(SRC)).replace("\\", "/"), date_time=(2026, 1, 1, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED; info.external_attr = 0o644 << 16
                z.writestr(info, p.read_bytes())
    print(f"extension {ver}: {OUT.relative_to(ROOT)} {OUT.stat().st_size // 1024} KB")

if __name__ == "__main__":
    main()
