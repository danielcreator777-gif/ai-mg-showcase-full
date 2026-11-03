# 素材表去背並切成一個個透明 PNG：py -3.12 tools/cut_sheet.py <素材表.png> <輸出資料夾> <名稱1,名稱2,...> [--bg ff00ff] [--cols 3]
# 色鍵去背（距離背景色越遠越不透明，邊緣反混色去背景色殘留）→ 連通區域 → 依「由上到下、由左到右」命名，四周留 8px 透明邊。
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src, out, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
bg = 'ff00ff'; cols = 3
if '--bg' in sys.argv: bg = sys.argv[sys.argv.index('--bg') + 1]
if '--cols' in sys.argv: cols = int(sys.argv[sys.argv.index('--cols') + 1])
B = np.array([int(bg[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
d = np.sqrt(((im - B) ** 2).sum(axis=2))
a = np.clip((d - 70) / (150 - 70), 0, 1)
rgb = np.where(a[..., None] > 0.01, (im - (1 - a[..., None]) * B) / np.maximum(a[..., None], 0.01), im)
rgb = np.clip(rgb, 0, 255)
rgba = np.dstack([rgb, a * 255]).astype(np.uint8)
lab, n = ndi.label(ndi.binary_dilation(a > 0.5, iterations=6))
boxes = []
for i, sl in enumerate(ndi.find_objects(lab), 1):
    h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
    if h * w < 3000: continue
    boxes.append((sl[0].start, sl[1].start, sl[0].stop, sl[1].stop, i))
if len(boxes) != len(names): print('找到', len(boxes), '個物件，但名稱有', len(names), '個'); sys.exit(1)
boxes.sort(key=lambda b: (int((b[0] + b[2]) / 2 // (im.shape[0] / (len(names) / cols))), b[1]))
os.makedirs(out, exist_ok=True)
for nm, (y0, x0, y1, x1, i) in zip(names, boxes):
    m = (lab[y0:y1, x0:x1] == i)
    crop = rgba[y0:y1, x0:x1].copy(); crop[..., 3] = np.where(ndi.binary_dilation(m, iterations=4), crop[..., 3], 0)
    img = Image.fromarray(crop, 'RGBA'); p = 8
    canvas = Image.new('RGBA', (img.width + 2 * p, img.height + 2 * p), (0, 0, 0, 0)); canvas.paste(img, (p, p))
    canvas.save(os.path.join(out, nm + '.png')); print('存', nm, canvas.size)
