#!/usr/bin/env python3
"""OCR all 52 Ninja collection pages (read-only).
Run from research/collection: python3 recovery02/scripts/ocr_all_pages.py
Requires: rapidocr_onnxruntime, pillow, numpy.
"""
import csv, json, os, sys
from PIL import Image
import numpy as np
from rapidocr_onnxruntime import RapidOCR

COLL = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
rows = list(csv.DictReader(open(os.path.join(COLL, 'Ninja-Skills/slots.csv'), encoding='utf-8-sig')))
pages = []
for r in rows:
    if r['Page'] not in pages:
        pages.append(r['Page'])
assert len(pages) == 52 and len(rows) == 436
ocr = RapidOCR()
out = {}
for i, pg in enumerate(pages, 1):
    im = Image.open(os.path.join(COLL, pg)).convert('RGB')
    res, _ = ocr(np.array(im))
    items = []
    for box, text, score in (res or []):
        xs = [p[0] for p in box]; ys = [p[1] for p in box]
        items.append({
            'box': [[round(float(x), 1) for x in p] for p in box],
            'text': text, 'score': round(float(score), 4),
            'cx': round(sum(xs) / 4, 1), 'cy': round(sum(ys) / 4, 1),
        })
    out[pg] = items
    print(i, pg, len(items))
os.makedirs(os.path.join(COLL, 'recovery02', 'ocr'), exist_ok=True)
json.dump(out, open(os.path.join(COLL, 'recovery02', 'ocr', 'ocr_pages_raw.json'), 'w'), ensure_ascii=False, indent=1)
