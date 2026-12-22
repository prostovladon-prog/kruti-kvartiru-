"""Собирает иконки assets/art/*.png в один файл assets/art/pack.json (WebP внутри).
Запускать после замены или добавления иконок: python3 tools/art_pack.py && python3 tools/bump.py
Рамки fr_* (этап 5) не входят: они выключены."""
import base64, hashlib, io, json, pathlib, re
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent
out = {}
for p in sorted((root / "assets/art").glob("*.png")):
    if p.stem.startswith("fr_"): continue
    b = io.BytesIO(); Image.open(p).convert("RGBA").save(b, "WEBP", quality=60, method=6, alpha_quality=40)
    out[p.stem] = base64.b64encode(b.getvalue()).decode()
s = json.dumps(out, separators=(",", ":")); (root / "assets/art/pack.json").write_text(s, encoding="utf-8")
v = hashlib.sha1(s.encode()).hexdigest()[:8]
f = root / "art.js"; t = f.read_text(encoding="utf-8"); t2 = re.sub(r'const PACK_V="[^"]*"', f'const PACK_V="{v}"', t); f.write_text(t2, encoding="utf-8")
print("иконок", len(out), "размер КБ", len(s) // 1024, "версия", v)
