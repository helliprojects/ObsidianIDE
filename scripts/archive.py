"""Zip the plugin with Unix executable permissions, and write SHA-256."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json
root = Path("dist/obsidian-ide")
info = json.loads((root / "BUILD-INFO.json").read_text())
name = f"obsidian-ide-{info['version']}-{info['platform']}-{info['arch']}.zip"
dest = root.parent / name
with ZipFile(dest, "w", ZIP_DEFLATED, compresslevel=6) as z:
    for f in sorted(root.rglob("*")):
        if f.is_file():
            z.write(f, f.relative_to(root.parent).as_posix())
with dest.open("rb") as f:
    digest = hashlib.file_digest(f, "sha256").hexdigest()
(dest.parent / (name + ".sha256")).write_text(f"{digest}  {name}\n")
print(dest)
