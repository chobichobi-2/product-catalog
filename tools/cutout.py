#!/usr/bin/env python3
"""싱크볼 사진(흰 배경)에서 첫 화면용 투명 배경 이미지를 만든다.

사용: python3 tools/cutout.py            (products.json의 cutout 항목 전부)
필요: pip install pillow numpy opencv-python-headless
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SCALE = 2


def cutout(src, dst):
    im = cv2.imread(str(src))
    # 가장자리와 이어진 흰 영역만 배경으로 본다. 제품 안쪽의 밝은 부분은 남는다.
    near_white = (im.min(2) >= 238).astype(np.uint8)
    _, labels = cv2.connectedComponents(near_white, connectivity=4)
    edge = set(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])) - {0}
    fg = (~np.isin(labels, list(edge))).astype(np.uint8)
    _, parts, stats, _ = cv2.connectedComponentsWithStats(fg)
    fg = (parts == 1 + stats[1:, 4].argmax()).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    # 윤곽이 거의 볼록하면 볼록 껍질로 바꿔 가장자리의 작은 흠을 곧게 편다.
    contour = max(cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
    hull = cv2.convexHull(contour)
    if cv2.contourArea(hull) < cv2.contourArea(contour) * 1.007:
        fg = cv2.fillConvexPoly(np.zeros_like(fg), hull, 1)
    fg = cv2.erode(fg, np.ones((5, 5), np.uint8))

    # 인쇄 망점 노이즈를 줄이고 2배로 키워 윤곽을 살린다.
    big = cv2.resize(cv2.bilateralFilter(im, 5, 14, 3), None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_LANCZOS4)
    big = np.clip(cv2.addWeighted(big, 1.55, cv2.GaussianBlur(big, (0, 0), 1.8), -.55, 0), 0, 255)
    alpha = cv2.resize(fg.astype(np.float32), None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_CUBIC)
    alpha = np.clip((cv2.GaussianBlur(alpha, (0, 0), 1.6) - .35) / .3, 0, 1) * 255
    rgba = np.dstack([big[..., ::-1], alpha]).astype(np.uint8)
    dst.parent.mkdir(exist_ok=True)
    Image.fromarray(rgba).save(dst, quality=88, method=6)


if __name__ == "__main__":
    for p in json.loads((ROOT / "data/products.json").read_text(encoding="utf-8"))["products"]:
        if p.get("cutout"):
            cutout(ROOT / p["photo"], ROOT / p["cutout"])
            print(p["cutout"])
