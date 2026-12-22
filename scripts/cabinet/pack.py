"""PNG renders → public/cabinets/*.webp:  python3 scripts/cabinet/pack.py RENDER_DIR [quality]"""
import pathlib, sys
from PIL import Image

out = pathlib.Path(__file__).parents[2] / "public" / "cabinets"; out.mkdir(exist_ok=True)
for png in sorted(pathlib.Path(sys.argv[1]).glob("*-*-o*.png")):
    Image.open(png).convert("RGB").save(out / f"{png.stem}.webp", quality=int(sys.argv[2]) if len(sys.argv) > 2 else 84, method=6)
print(sum(f.stat().st_size for f in out.glob("*.webp")) // 1024, "KB in", len(list(out.glob("*.webp"))), "files")
