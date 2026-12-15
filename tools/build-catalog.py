"""Build the offline catalog from Rebrickable CSV downloads and the LDraw library ZIP."""

import argparse
import base64
from collections import defaultdict
import csv
from functools import lru_cache
import gzip
from itertools import product
import json
from pathlib import Path
import re
from zipfile import ZipFile


FAMILIES = [
    ("bricks", "砖块", "方砖 基础砖 凸点 侧凸点", "5 8 11"),
    ("plates", "薄板和底板", "薄片 底座 底板 平板 带凸点", "1 9 14 49"),
    ("tiles", "光面板", "平滑 无凸点 瓷砖 地砖 光面 光板", "15 19 67"),
    ("slopes", "斜面和弧面", "斜坡 屋顶 弯曲 楔形 圆弧", "3 6 37"),
    ("round", "圆形零件", "圆砖 圆柱 圆盘 圆锥 碟", "20 21"),
    ("windows", "门窗和透明罩", "窗户 门框 玻璃 舷窗 挡风玻璃", "16 47"),
    ("wheels", "车轮和轮胎", "轮子 轮毂 轮圈 胎 履带 tire tyre", "29"),
    ("technic", "科技梁、轴和销", "科技件 科技连接件 插销 轴销 孔 梁 十字轴 齿轮 连接杆 工程件", "12 17 22 25 26 40 46 51 52 53 54 55"),
    ("hinges", "铰链和转盘", "可动 转轴 活页 关节 转台", "18 44"),
    ("structure", "墙板、栏杆和支撑", "栅栏 梯子 面板 支架 柱子", "23 32 34"),
    ("nature", "植物、动物和地形", "叶子 花 草 树 石头 岩石 生物", "28 33 74 75 76"),
    ("figures", "人仔和配件", "人物 人偶 头发 头盔 手持 角色 饰品", "13 27 38 41 59 60 61 62 63 64 65 70 71 72 73"),
    ("vehicles", "车船和飞机", "车身 车架 底盘 船身 机身 挡板 交通", "35 36"),
    ("other", "其他零件", "容器 管子 配件 杜普洛", "4 7 24 30 31 39 42 43 45 48 50 56 57 66 68 69 77 78"),
]

# Common shapes are presented first in each family. Long-tail labels remain searchable in English.
FEATURED = {
    "3001": "2×4 标准砖", "3004": "1×2 标准砖", "3003": "2×2 标准砖",
    "98283": "1×2 砖纹砖", "3700": "1×2 带孔砖", "3005": "1×1 标准砖",
    "3020": "2×4 薄板", "3023": "1×2 薄板", "3032": "4×6 薄板", "3028": "6×12 薄板",
    "60478": "1×2 带把手薄板", "3022": "2×2 薄板", "3024": "1×1 薄板",
    "3068b": "2×2 光面板", "3069b": "1×2 光面板", "2431": "1×4 光面板",
    "35381": "1×1 圆形光面板", "3070b": "1×1 光面板",
    "3039": "2×2 斜面砖", "3040": "1×2 斜面砖", "11477": "1×2 弧面斜砖",
    "15068": "2×2 弧面斜砖", "3298": "2×3 斜面砖", "24201": "1×2 倒弧斜砖",
    "3062b": "1×1 圆柱砖", "6141": "1×1 圆形薄板", "4032": "2×2 圆形薄板",
    "3941": "2×2 圆柱砖", "11833": "4×4 带圆孔薄板",
    "60593": "1×2×3 窗框", "60592": "1×2×2 窗框", "60594": "1×4×3 窗框",
    "60602": "1×2×2 玻璃窗片", "60596": "1×4×6 门框", "62360": "弧形挡风玻璃",
    "55976": "56×26 气球轮胎", "56145": "30.4×20 轮毂", "30391": "30.4×14 轮胎",
    "2695": "轮子", "3483": "窄轮胎", "11209": "小轮毂",
    "2780": "带摩擦插销", "3673": "光滑插销", "3705": "4 格十字轴",
    "32013": "弯角轴销连接件", "3713": "十字轴衬套", "32524": "7 孔科技梁",
    "32278": "15 孔科技梁", "32270": "12 齿锥齿轮", "3648": "24 齿直齿轮",
    "3937": "1×2 铰链底座", "3938": "1×2 铰链上盖", "3680": "2×2 转盘底座",
    "2540": "1×2 带横杆薄板", "30413": "1×4×1 墙板", "30056": "1×4 栅栏",
    "60808": "栏杆", "6020": "梯子", "30136": "1×2 栅栏造型砖",
    "2417": "树叶枝条", "2423": "小树叶", "3741": "花茎", "24866": "五瓣小花",
    "30477": "小岩石", "30262": "救生圈", "30000": "车轮安装板",
}

COLOR_CN = {
    0: "黑色", 1: "亮蓝", 2: "绿色", 3: "青绿", 4: "亮红", 5: "深粉", 6: "棕色",
    7: "浅灰", 8: "深灰", 9: "浅蓝", 10: "亮绿", 11: "浅青", 12: "浅红", 13: "粉色",
    14: "亮黄", 15: "白色", 17: "浅绿", 18: "浅黄", 19: "砖黄色", 20: "浅紫",
    22: "紫色", 25: "橙色", 26: "洋红", 27: "黄绿色", 28: "深砖黄",
    36: "透明红", 40: "透明色", 41: "透明浅蓝", 42: "透明黄绿", 43: "透明亮绿",
    46: "透明黄", 47: "透明橙", 70: "红棕色", 71: "中石灰", 72: "深石灰",
    73: "中蓝", 74: "中绿", 78: "浅牛轧糖色", 84: "中牛轧糖色",
    85: "深紫", 86: "深紫棕", 191: "亮浅橙", 212: "浅皇家蓝", 272: "深蓝",
    288: "墨绿", 320: "深红", 321: "深天蓝", 322: "中天蓝", 323: "浅水蓝",
    326: "浅黄绿", 330: "橄榄绿", 351: "珊瑚色", 484: "深橙",
}


def dump(value):
    return json.dumps(value, ensure_ascii=True, separators=(",", ":")).replace("</", "<\\/")


def csv_rows(folder, name):
    with gzip.open(folder / (name + ".csv.gz"), "rt", encoding="utf-8") as source:
        yield from csv.DictReader(source)


def use_file(path, export, name, description):
    path.write_text(
        f"// {description}\n"
        f"(function (root, value) {{\n"
        f"  if (typeof module !== 'undefined') module.exports = value\n"
        f"  else root.{name} = value\n"
        f"}})(globalThis, {dump(export)})\n",
        encoding="utf-8",
    )


def corners(bounds):
    return product(*zip(*bounds))


class Geometry:
    def __init__(self, source):
        self.source = source
        self.entries = {
            member.filename.split("/", 1)[1].lower(): member
            for member in source.infolist() if "/" in member.filename
        }

    def read(self, name):
        return self.source.read(self.entries[name]).decode("utf-8", "replace")

    def reference(self, name):
        name = name.strip().lower().replace("\\", "/")
        return next((parent + name for parent in ("p/", "parts/") if parent + name in self.entries), None)

    @lru_cache(maxsize=None)
    def parse(self, name):
        author = ""
        summary = []
        refs = []
        points = []
        faces = 0
        for raw in self.read(name).splitlines():
            line = raw.strip()
            if not line:
                continue
            if line.upper().startswith("0 AUTHOR:"):
                author = line.split(":", 1)[1].strip()
            elif line.upper().startswith("0 BFC "):
                summary.append(line.upper())
            elif line[0] in "134":
                fields = line.split(None, 14 if line[0] == "1" else -1)
                if fields[0] == "1" and len(fields) == 15:
                    ref = self.reference(fields[-1])
                    if ref is None:
                        return None
                    refs.append((ref, tuple(map(float, fields[2:14]))))
                    summary.append(" ".join(fields[:-1]) + " " + ref)
                elif fields[0] in ("3", "4") and len(fields) == int(fields[0]) * 3 + 2:
                    values = tuple(map(float, fields[2:]))
                    points.extend(zip(values[::3], values[1::3], values[2::3]))
                    faces += 1
                    summary.append(" ".join(fields))
        direct = (tuple(map(min, zip(*points))), tuple(map(max, zip(*points)))) if points else None
        return ["\n".join(summary), author, refs, direct, faces]

    @lru_cache(maxsize=None)
    def bounds_and_faces(self, name):
        parsed = self.parse(name)
        if not parsed:
            return None
        _, _, refs, direct, faces = parsed
        extremes = list(direct or ())
        for ref, values in refs:
            bounds_faces = self.bounds_and_faces(ref)
            if not bounds_faces:
                return None
            bounds, count = bounds_faces
            if bounds is None:
                continue
            x, y, z, a, b, c, d, e, f, g, h, i = values
            extremes.extend((x + a*u + b*v + c*w, y + d*u + e*v + f*w, z + g*u + h*v + i*w)
                            for u, v, w in corners(bounds))
            faces += count
            if faces > 9000:
                return None
        if not extremes:
            return None, 0
        return (tuple(map(min, zip(*extremes))), tuple(map(max, zip(*extremes)))), faces

    def closure(self, roots):
        output = {}
        pending = list(dict.fromkeys(roots))
        while pending:
            name = pending.pop()
            if name in output:
                continue
            code, author, refs, *_ = self.parse(name)
            pending.extend(ref for ref, _ in refs)
            output[name] = [author, code]
        return dict(sorted(output.items()))


def build(source, output):
    assigned = {int(category): group for group, _, _, cats in FAMILIES for category in cats.split()}
    families = {group: [label, tags] for group, label, tags, _ in FAMILIES}
    input_colors = {}
    for color in csv_rows(source, "colors"):
        key = int(color["id"])
        if key >= 0 and key != 9999 and re.fullmatch(r"[0-9a-fA-F]{6}", color["rgb"]):
            input_colors[key] = [COLOR_CN.get(key, color["name"]), "#" + color["rgb"], color["is_trans"] == "True"]

    variants = defaultdict(dict)
    design_ids = defaultdict(set)
    for row in csv_rows(source, "elements"):
        part = row["part_num"]
        color = int(row["color_id"])
        if color in input_colors and row["element_id"].isdigit():
            element = int(row["element_id"])
            old = variants[part].get(color, 0)
            variants[part][color] = max(element, old)
            if row["design_id"].isdigit():
                design_ids[part].add(row["design_id"])

    favorites = {part: rank for rank, part in enumerate(FEATURED)}
    output.mkdir(parents=True, exist_ok=True)
    with ZipFile(source / "ldraw.zip") as archive:
        geometry = Geometry(archive)
        roots = defaultdict(list)
        rows = []
        for row in csv_rows(source, "parts"):
            part = row["part_num"]
            name = row["name"]
            if not re.fullmatch(r"[a-zA-Z0-9_-]{2,48}", part) or part not in variants or name.startswith("Sticker"):
                continue
            group = assigned.get(int(row["part_cat_id"]), "other")
            root = "parts/" + part.lower() + ".dat"
            if root not in geometry.entries:
                continue
            try:
                result = geometry.bounds_and_faces(root)
            except (ValueError, RecursionError):
                continue
            if not result or result[0] is None:
                continue
            (low, high), count = result
            size = [round((b - a) / 20, 4) for a, b in zip(low, high)]
            if count < 2 or any(value <= 0 or value > 88 for value in size):
                continue
            roots[group].append(root)
            ids = sorted(design_ids[part])[:12]
            palette = sorted(variants[part].items())
            origin = [round(value, 5) for value in (low[0], high[1], low[2])]
            rows.append([part, FEATURED.get(part, ""), name, group, size, palette, ids, root, geometry.parse(root)[1], count, origin])

        rows.sort(key=lambda row: (favorites.get(row[0], len(FEATURED)), -len(row[5]), row[9], row[0]))
        colors = {str(key): input_colors[key] for key in sorted({color for row in rows for color, _ in row[5]})}
        code_colors = dict(re.findall(r"!COLOUR [^\r\n]*? CODE (\d+) VALUE (#\w{6})", geometry.read("ldconfig.ldr")))
        use_file(output / "catalog-index.js", {"families": families, "colors": colors, "parts": rows, "facets": code_colors},
                 "BrickCatalogIndex", "Catalog data: Rebrickable (rebrickable.com). 3D index: LDraw.org Parts Library.")
        packs = {}
        for group, paths in roots.items():
            content = dump(geometry.closure(paths)).encode()
            packs[group] = base64.b64encode(gzip.compress(content, compresslevel=6, mtime=0)).decode("ascii")
            print(group, len(paths), f"{len(packs[group]) / 2**20:.2f} MiB")
        use_file(output / "catalog-geometry.js", packs, "BrickCatalogGeometry",
                 "LDraw.org Parts Library, CC BY 4.0. Geometry tokens normalized and packed by Brick Workshop. See library.ldraw.org.")
        print(f"{len(rows)} matched parts, geometry {sum(map(len, packs.values())) / 2**20:.1f} MiB")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("downloads", type=Path, help="Directory with Rebrickable gzip files and ldraw.zip")
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "public" / "bricks")
    args = parser.parse_args()
    build(args.downloads, args.output)
