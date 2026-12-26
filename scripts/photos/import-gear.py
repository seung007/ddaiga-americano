"""용품 공식몰 사진 폴더 → public/gear/photo/<id>.webp + lib/gear/photos.json (2026-12-26)

입력: 수집기 python -m pipeline.gear.photos files 가 만든 폴더(index.json: {id: {file, src, at, brand}}). 네트워크를 쓰지 않는다.
처리: 신발 사진과 같다 — import-official.py 의 clear_white(흰 바탕 지우기)·tidy(여백 6%, 가로 800 이하), webp 품질 88.
바탕이 옅은 회색 한 색인 사진(뉴발란스 f5f5f5 · 살로몬 f8f8f8)은 바탕을 지우지 않고 상품 둘레 6%만 남긴 네모로 자른다(framed).
2026-12-26 처음에는 --tol 12 로 회색까지 지웠다가 흰 모자와 흰 양말의 가장자리가 깎여서 바꿨다.
신발 사진 파일과 목록(public/shoes/photo, lib/shoes/photos.json)은 건드리지 않는다.
목록 꼴도 신발과 같다: {"<id>": {"src", "w", "h", "checkedAt"}}. 폴더에 없는 상품의 사진과 목록 줄은 그대로 둔다(브랜드마다 나눠 받을 수 있다). 빼기로 한 사진과 목록에 없는 파일은 지운다.

빼는 사진은 scripts/photos/gear-skip.json 에 {id: 이유} 로 적는다 — 격자 그림을 눈으로 보고 정한 것.

사용: python3 -I scripts/photos/import-gear.py <폴더> [--tol 4] [--sheet 격자.png]
"""
import importlib.util
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "gear" / "photo"
LEDGER = ROOT / "lib" / "gear" / "photos.json"
SKIP = Path(__file__).resolve().parent / "gear-skip.json"
FRAMED = {"New Balance", "Salomon"}

sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location("import_official", Path(__file__).resolve().parent / "import-official.py")
shoes = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(shoes)


def day(at: str) -> str:
    return (datetime.fromisoformat(at).astimezone(timezone.utc) + timedelta(hours=9)).date().isoformat()


def framed(im: Image.Image) -> Image.Image | None:
    """바탕이 흰색이 아닌 한 색이면 상품 둘레 6%를 둔 네모. 아니면 None. 상품이 사진 끝에 닿으면(착용 사진) 자르지 않는다."""
    im = im.convert("RGB")
    w, h = im.size
    e = max(2, w // 50)                              # 가장자리 2% 는 보지 않는다 — 옅은 테두리 줄이 있는 사진이 있다
    corners = [im.getpixel(p) for p in ((e, e), (w - 1 - e, e), (e, h - 1 - e), (w - 1 - e, h - 1 - e))]
    bg = corners[0]
    if min(bg) >= 251 or any(abs(a - b) > 3 for c in corners for a, b in zip(c, bg)):
        return None
    r, g, b = ImageChops.difference(im, Image.new("RGB", im.size, bg)).split()
    mask = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v > 5 else 0).filter(ImageFilter.MinFilter(5))
    box = mask.crop((e, e, w - e, h - e)).getbbox()
    if not box or box[0] <= 2 or box[1] <= 2 or box[2] >= w - 2 * e - 2 or box[3] >= h - 2 * e - 2:
        side, x, y = max(w, h), 0, 0
        if w != h:
            return None
    else:
        x0, y0, x1, y1 = (v + e for v in box)
        side = round(max(x1 - x0, y1 - y0) * 1.12)
        x, y = (x0 + x1 - side) // 2, (y0 + y1 - side) // 2
    out = Image.new("RGB", (side, side), bg)
    out.paste(im.crop((max(x, 0), max(y, 0), min(x + side, w), min(y + side, h))), (max(-x, 0), max(-y, 0)))
    out.thumbnail((800, 800), Image.LANCZOS)
    return out


def make(job: tuple) -> tuple:
    """사진 한 장 → webp. 원본이 크면 1,200 안으로 먼저 줄인다(결과는 가로 800 이하)."""
    gid, path, tol, brand = job
    im = Image.open(path)
    im.load()
    im = im.convert("RGBA")
    has_alpha = im.getextrema()[3][0] < 255          # 투명 칸이 있어도 전부 불투명한 흰 바탕 그림이 있다(미즈노 2장)
    im.thumbnail((1200, 1200), Image.LANCZOS)
    box = framed(im) if brand in FRAMED and not has_alpha else None
    im = box or shoes.tidy(im if has_alpha else shoes.clear_white(im, tol))
    im.save(OUT / f"{gid}.webp", "WEBP", quality=88, method=6)
    return gid, im.width, im.height


def main(argv: list[str]) -> None:
    tol = sheet = None
    if "--tol" in argv:
        i = argv.index("--tol"); tol = int(argv[i + 1]); del argv[i:i + 2]
    if "--sheet" in argv:
        i = argv.index("--sheet"); sheet = argv[i + 1]; del argv[i:i + 2]
    folder = Path(argv[0])
    skip = json.loads(SKIP.read_text("utf-8")) if SKIP.exists() else {}
    OUT.mkdir(parents=True, exist_ok=True)
    index = json.loads((folder / "index.json").read_text("utf-8"))
    jobs = [(gid, folder / v["file"], 4 if tol is None else tol, v["brand"]) for gid, v in sorted(index.items()) if gid not in skip]
    kept = json.loads(LEDGER.read_text("utf-8")) if LEDGER.exists() else {}
    with ProcessPoolExecutor() as pool:
        made = {gid: {"src": index[gid]["src"], "w": w, "h": h, "checkedAt": day(index[gid]["at"])} for gid, w, h in pool.map(make, jobs)}
    ledger = {gid: v for gid, v in sorted({**kept, **made}.items()) if gid not in skip}
    for old in OUT.glob("*.webp"):
        if old.stem not in ledger:
            old.unlink()
    LEDGER.parent.mkdir(parents=True, exist_ok=True)
    LEDGER.write_text(json.dumps(ledger, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if sheet:
        cols, cell = 10, 190
        page = Image.new("RGB", (cols * cell, (len(ledger) + cols - 1) // cols * (cell + 16)), "#f3f4f6")
        draw = ImageDraw.Draw(page)
        for n, gid in enumerate(ledger):
            t = Image.open(OUT / f"{gid}.webp").convert("RGBA"); t.thumbnail((cell - 8, cell - 8))
            x, y = n % cols * cell, n // cols * (cell + 16)
            page.paste(t, (x + (cell - t.width) // 2, y + 14 + (cell - t.height) // 2), t)
            draw.text((x + 4, y + 1), gid, fill="#111827")
        page.save(sheet)
    print("만든 사진", len(made), "전체", len(ledger), "뺀 것", len(skip))


if __name__ == "__main__":
    main(sys.argv[1:])
