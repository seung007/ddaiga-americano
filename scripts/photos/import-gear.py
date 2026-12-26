"""용품 공식몰 사진 폴더 → public/gear/photo/<id>.webp + lib/gear/photos.json (2026-12-26)

입력: 수집기 python -m pipeline.gear.photos files 가 만든 폴더(index.json: {id: {file, src, at, brand}}). 네트워크를 쓰지 않는다.
처리: 신발 사진과 같다 — import-official.py 의 clear_white(흰 바탕 지우기)·tidy(여백 6%, 가로 800 이하), webp 품질 88.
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

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "gear" / "photo"
LEDGER = ROOT / "lib" / "gear" / "photos.json"
SKIP = Path(__file__).resolve().parent / "gear-skip.json"
TOL = {"New Balance": 12}                     # 바탕이 f5f5f5(import-official.py --tol 설명)

sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location("import_official", Path(__file__).resolve().parent / "import-official.py")
shoes = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(shoes)


def day(at: str) -> str:
    return (datetime.fromisoformat(at).astimezone(timezone.utc) + timedelta(hours=9)).date().isoformat()


def make(job: tuple) -> tuple:
    """사진 한 장 → webp. 원본이 크면 1,200 안으로 먼저 줄인다(결과는 가로 800 이하)."""
    gid, path, tol = job
    im = Image.open(path)
    im.load()
    im = im.convert("RGBA")
    has_alpha = im.getextrema()[3][0] < 255          # 투명 칸이 있어도 전부 불투명한 흰 바탕 그림이 있다(미즈노 2장)
    im.thumbnail((1200, 1200), Image.LANCZOS)
    im = shoes.tidy(im if has_alpha else shoes.clear_white(im, tol))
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
    jobs = [(gid, folder / v["file"], tol if tol is not None else TOL.get(v["brand"], 4)) for gid, v in sorted(index.items()) if gid not in skip]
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
