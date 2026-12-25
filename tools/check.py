#!/usr/bin/env python3
"""products.json 검사. 제품을 추가하거나 고친 뒤 실행한다: python3 tools/check.py"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
errors = []

try:
    data = json.loads((ROOT / "data/products.json").read_text(encoding="utf-8"))
except json.JSONDecodeError as e:
    sys.exit(f"products.json 문법 오류: {e.lineno}번째 줄 근처의 쉼표나 따옴표를 확인하세요. ({e.msg})")

products = data["products"]
categories = {c["id"] for c in data["categories"]}
ids = Counter(p.get("id") for p in products)
errors += [f"id가 겹침: {i}" for i, n in ids.items() if n > 1]
errors += [f"home.{k}: 없는 제품 id ({v})" for k, v in data.get("home", {}).items() if v and v not in ids]

for p in products:
    name = p.get("id") or p.get("model") or "(id 없음)"
    for key in ("id", "category", "model", "name", "prices", "photo"):
        if not p.get(key):
            errors.append(f"{name}: '{key}' 항목이 없음")
    if p.get("category") not in categories:
        errors.append(f"{name}: 없는 분류 ({p.get('category')})")
    for x in p.get("prices") or []:
        if x.get("amount") is not None and type(x["amount"]) is not int:
            errors.append(f"{name}: amount는 쉼표·따옴표 없는 숫자여야 함 ({x['amount']!r})")
    images = [p.get("photo"), p.get("cutout")] + [g.get("src") for k in ("gallery", "drawings") for g in p.get(k, [])]
    errors += [f"{name}: 이미지 파일이 없음 ({i})" for i in images if i and not (ROOT / i).is_file()]
    if p.get("width") and not p.get("cutout"):
        errors.append(f"{name}: cutout이 없어 첫 화면 사이즈 찾기에 나오지 않음 (tools/cutout.py 참고)")
    outer = next((s["value"] for s in p.get("sizes", []) if s["label"] == "외관 사이즈"), "")
    first = re.search(r"\d+", outer)
    if p.get("width") and first and int(first[0]) != p["width"]:
        errors.append(f"{name}: width({p['width']})와 외관 사이즈({outer})가 다름")

print("\n".join(errors) if errors else f"이상 없음: 제품 {len(products)}개")
sys.exit(bool(errors))
