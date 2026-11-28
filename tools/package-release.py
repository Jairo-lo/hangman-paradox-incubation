"""Bundle the verified static production build as a portable web archive."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
destination = root / "release" / "hangman-paradox-web.zip"
if not (dist / "index.html").is_file():
    raise SystemExit("Build dist first.")
destination.parent.mkdir(exist_ok=True)
with ZipFile(destination, "w", compression=ZIP_DEFLATED, compresslevel=7) as archive:
    for path in sorted(dist.rglob("*")):
        if path.is_file():
            entry = ZipInfo(path.relative_to(dist).as_posix())
            archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=7)
with ZipFile(destination) as archive:
    assert archive.testzip() is None
    assert {"index.html", "assets/locales/es.json", "assets/locales/en.json"} <= set(archive.namelist())
print(destination)
