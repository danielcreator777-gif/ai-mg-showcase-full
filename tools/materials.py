"""節目插圖物件素材：素材表去背、切物件、產生 manifest。

用法（在 showcase 資料夾）：
  py -3.12 tools/materials.py slice music          # 切一張：assets/materials/sheets/music_sheet.png → assets/materials/music/*.png
  py -3.12 tools/materials.py slice all
  py -3.12 tools/materials.py manifest            # 重寫 assets/materials/manifest.js（網站讀這個）
  py -3.12 tools/materials.py contact music       # 把切好的物件排在灰底上檢查 → assets/materials/sheets/music_contact.jpg

做法：純色背景（綠 #00FF00 或洋紅 #FF00FF）做 chroma key＋邊緣去溢色，羽化約 1px；
連通區域依重心分到 3x3 格子裡，同一格的零件合併成一個物件，太小的雜點丟掉。
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAT = ROOT / "assets" / "materials"

# 每個節目 9 個物件：(檔名, 中文名, 是否為「可放字的板子」)
NAMES = {
    "preach": [("walnut_plank", "胡桃木板", 1), ("brass_plaque", "黃銅名牌", 1), ("parchment_scroll", "羊皮紙卷軸", 1), ("stone_tablet", "石版", 1),
               ("open_bible", "皮面古書", 0), ("pulpit", "木講台", 0), ("candlestick", "黃銅燭台", 0), ("vintage_mic", "復古麥克風", 0), ("gold_frame", "金色畫框", 1)],
    "story": [("kraft_tag", "牛皮紙吊牌", 1), ("instant_photo", "拍立得相框", 1), ("letter_paper", "信紙", 1), ("torn_paper", "撕邊紙條", 1),
              ("washi_tape", "紙膠帶", 0), ("pocket_watch", "懷錶", 0), ("heart_wreath", "乾燥花心形花環", 0), ("candle_jar", "玻璃燭杯", 0), ("journal", "皮革日記", 0)],
    "news": [("desk_nameplate", "桌上名牌", 1), ("glass_bar", "毛玻璃字幕板", 1), ("globe", "地球儀", 0), ("news_mic", "採訪麥克風", 0),
             ("retro_tv", "復古電視", 1), ("tv_camera", "攝影機", 0), ("satellite", "衛星天線", 0), ("map_pin", "地圖定位針", 0), ("newspaper", "報紙", 0)],
    "music": [("guitar", "木吉他", 0), ("vinyl", "黑膠唱片", 0), ("ribbon_mic", "鋁帶麥克風", 0), ("staff_paper", "五線譜紙", 1),
              ("cassette", "卡帶", 1), ("gold_notes", "金色音符", 0), ("piano_keys", "琴鍵", 0), ("violin", "小提琴", 0), ("record_sleeve", "唱片封套", 1)],
    "family": [("door_sign", "木製門牌", 1), ("cottage", "小房子", 0), ("teapot", "茶壺茶杯", 0), ("fridge_note", "冰箱便條", 1),
               ("heart_cushion", "愛心抱枕", 0), ("photo_frame", "木相框", 1), ("yarn_basket", "毛線籃", 0), ("picnic_basket", "野餐籃", 0), ("mailbox", "信箱", 0)],
    "health": [("stethoscope", "聽診器", 0), ("clipboard", "病歷板", 1), ("heart", "愛心", 0), ("fruit_bowl", "水果盤", 0),
               ("water_bottle", "運動水壺", 0), ("sneakers", "慢跑鞋", 0), ("dumbbell", "啞鈴", 0), ("bp_monitor", "血壓計", 0), ("cooking_pot", "湯鍋", 0)],
    "kids": [("kid_sign", "彩色木牌", 1), ("chalkboard", "小黑板", 1), ("crayons", "蠟筆", 0), ("toy_blocks", "積木", 0),
             ("paper_plane", "紙飛機", 0), ("balloons", "氣球", 0), ("rainbow", "彩虹雲", 0), ("picture_book", "繪本", 0), ("star", "星星", 0)],
    "devo": [("scroll", "經卷", 1), ("oil_lamp", "古油燈", 0), ("wheat", "麥穗", 0), ("olive_branch", "橄欖枝", 0),
             ("wooden_cross", "木十字架", 0), ("dove", "鴿子", 0), ("clay_jar", "陶罐", 0), ("bread_cup", "餅與杯", 0), ("old_book", "古書", 0)],
    "youth": [("speech_sticker", "對話框貼紙", 1), ("skateboard", "滑板", 0), ("headphones", "耳機", 0), ("phone", "手機", 1),
              ("neon_frame", "霓虹框", 1), ("spray_can", "噴漆罐", 0), ("sneaker", "高筒鞋", 0), ("boombox", "收錄音機", 0), ("tape_label", "膠帶標籤", 1)],
    "tech": [("glass_card", "玻璃資訊卡", 1), ("laptop", "筆電", 1), ("robot", "小機器人", 0), ("chip", "晶片", 0),
             ("cloud", "雲端", 0), ("gear", "齒輪", 0), ("magnifier", "放大鏡", 0), ("bulb", "燈泡", 0), ("bubble3d", "3D 對話框", 1)],
    "brand": [("clapperboard", "場記板", 1), ("spotlight", "聚光燈", 0), ("cinema_camera", "電影攝影機", 0), ("arrow_sign", "箭頭木牌", 1),
              ("marquee", "燈泡招牌", 1), ("trophy", "獎盃", 0), ("confetti", "彩帶", 0), ("megaphone", "大聲公", 0), ("ribbon_banner", "緞帶橫幅", 1)],
}
CATS = {"preach": "講員／特會", "story": "福音見證", "news": "國度報導", "music": "音樂詩歌", "family": "幸福家庭", "health": "健康休閒",
        "kids": "溫馨兒少", "devo": "禱告靈修／聖經", "youth": "青年專區", "tech": "資訊／AI", "brand": "頻道共用"}


def key_alpha(rgb, magenta):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    d = (np.minimum(r, b) - g) if magenta else (g - np.maximum(r, b))   # 越大越像背景
    alpha = np.clip(1 - (d - 25) / 70, 0, 1)
    if magenta:   # 去溢色：r、b 不能比 g 高太多
        m = np.minimum(r, b); over = np.clip(m - (g + 10), 0, None)
        rgb = np.stack([r - over * .9, g, b - over * .9], -1)
    else:
        rgb = np.stack([r, np.minimum(g, np.maximum(r, b) + 10), b], -1)
    return alpha, rgb


def slice_one(cat):
    meta = json.loads((MAT / "prompts" / f"{cat}.json").read_text(encoding="utf-8"))
    src = MAT / "sheets" / f"{cat}_sheet.png"
    im = Image.open(src).convert("RGB"); W, H = im.size
    alpha, rgb = key_alpha(np.asarray(im).astype(float), meta["bg"] == "#FF00FF")
    a_img = Image.fromarray((alpha * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.7))
    alpha = np.asarray(a_img).astype(float) / 255
    mask = ndi.binary_opening(alpha > 0.5, iterations=1)
    lab, n = ndi.label(mask)
    sizes = ndi.sum(mask, lab, range(1, n + 1))
    cells = {}
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if sizes[i - 1] < 350:
            continue   # 雜點
        cy, cx = ndi.center_of_mass(lab[sl] == i)
        cy += sl[0].start; cx += sl[1].start
        cell = (min(2, int(cy / H * 3)), min(2, int(cx / W * 3)))
        cells.setdefault(cell, []).append(i)
    out = MAT / cat; out.mkdir(exist_ok=True)
    names = NAMES[cat]; rep = []
    for idx, cell in enumerate(sorted(cells)):
        ids = cells[cell]
        m = np.isin(lab, ids)
        m = ndi.binary_dilation(m, iterations=3)
        ys, xs = np.where(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        a = (alpha * m)[y0:y1, x0:x1]
        crop = np.dstack([rgb[y0:y1, x0:x1], a * 255]).clip(0, 255).astype("uint8")
        o = Image.fromarray(crop, "RGBA")
        pad = Image.new("RGBA", (o.width + 16, o.height + 16), (0, 0, 0, 0)); pad.paste(o, (8, 8))
        k = cell[0] * 3 + cell[1]
        fn = names[k][0] if k < len(names) else f"extra_{idx}"
        pad.save(out / f"{fn}.png")
        rep.append((fn, pad.size, len(ids)))
    print(cat, "cells", len(cells), rep)
    return rep


def contact(cat):
    files = [MAT / cat / f"{n}.png" for n, _, _ in NAMES[cat] if (MAT / cat / f"{n}.png").exists()]
    box = 420; sheet = Image.new("RGB", (box * 3, box * 3), (128, 128, 128))
    for i, f in enumerate(files):
        o = Image.open(f); s = min((box - 20) / o.width, (box - 20) / o.height, 1)
        o = o.resize((int(o.width * s), int(o.height * s)))
        x, y = (i % 3) * box + (box - o.width) // 2, (i // 3) * box + (box - o.height) // 2
        bgc = (40, 40, 40) if (i % 2) else (230, 230, 230)
        sheet.paste(Image.new("RGB", (box, box), bgc), ((i % 3) * box, (i // 3) * box))
        sheet.paste(o, (x, y), o)
    sheet.save(MAT / "sheets" / f"{cat}_contact.jpg", quality=86)


def manifest():
    boxes = {}
    bf = MAT / "textboxes.json"
    if bf.exists():
        boxes = json.loads(bf.read_text(encoding="utf-8"))
    data = []
    for cat, items in NAMES.items():
        objs = []
        for fn, zh, board in items:
            p = MAT / cat / f"{fn}.png"
            if not p.exists():
                continue
            w, h = Image.open(p).size
            o = {"id": f"{cat}/{fn}", "zh": zh, "w": w, "h": h}
            if board:
                o["box"] = boxes.get(f"{cat}/{fn}", [0.14, 0.2, 0.72, 0.6])   # 文字區（相對寬高：x, y, w, h）
            objs.append(o)
        data.append({"cat": cat, "zh": CATS[cat], "objs": objs})
    (MAT / "manifest.js").write_text("/* 自動產生：py -3.12 tools/materials.py manifest */\nwindow.MATERIALS=" + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")
    print("manifest", sum(len(c["objs"]) for c in data), "objects")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    cmd, *rest = sys.argv[1:]
    cats = list(NAMES) if (rest and rest[0] == "all") else rest
    if cmd == "slice":
        for c in cats:
            if (MAT / "sheets" / f"{c}_sheet.png").exists():
                slice_one(c); contact(c)
            else:
                print(c, "尚無素材表")
    elif cmd == "contact":
        for c in cats: contact(c)
    elif cmd == "manifest":
        manifest()
