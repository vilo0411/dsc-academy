#!/usr/bin/env python3
"""DSC Tài Chính Số — static site builder.

Reads Markdown articles + YAML data from ./content, renders Jinja templates
from ./templates, copies ./static, and writes the site to ./dist.

    python build.py                 # base path /dsc-academy (GitHub Pages)
    BASE_PATH="" python build.py    # build for a domain root
"""
import csv
import base64
import hashlib
from html import escape
import json
import os
import re
import shutil
import unicodedata
from datetime import date
from pathlib import Path

import markdown
import yaml
from jinja2 import Environment, FileSystemLoader, select_autoescape

ROOT = Path(__file__).parent
CONTENT = ROOT / "content"
DIST = ROOT / "dist"
BASE = os.environ.get("BASE_PATH", "/dsc-academy").rstrip("/")
SITE_URL = os.environ.get("SITE_URL", "https://vilo0411.github.io").rstrip("/")

TIER_RANK = {"free": 0, "acct": 1, "ekyc": 2}
TIER_LABEL = {"free": "Miễn phí", "acct": "Cần mở tài khoản", "ekyc": "Cần eKYC"}
LEVEL_LABEL = {"basic": "Cơ bản", "mid": "Trung cấp", "adv": "Nâng cao"}
# Nhóm lộ trình (lo-trinh.yaml: group)
PATH_GROUPS = {
    "nen-tang": {"title": "Nền tảng kinh tế tài chính", "desc": "Hiểu kinh tế và quản lý tiền của chính mình. Bắt đầu ở đây nếu bạn chưa biết gì."},
    "dau-tu": {"title": "Đầu tư", "desc": "Từ nhà đầu tư F0 đến tự chọn cổ phiếu và giao dịch có kế hoạch."},
    "nghe": {"title": "Nghề tài chính", "desc": "Cho sinh viên kinh tế tài chính và người chuyển ngành. Chặng cuối là Thực tập số."},
}
# Link cũ → trang mới (bỏ Bản đồ nghề, gộp/đổi tên lộ trình)
REDIRECTS = {
    "dau-tu": "/huan-luyen/dau-tu/",
    "kien-thuc": "/huan-luyen/",
    "kinh-te-vi-mo/chi-tieu-kinh-te/doc-lich-kinh-te": "/kinh-te-vi-mo/ung-dung/doc-lich-kinh-te/",
    "excel": "/khoa-hoc/",
    "nghe-nghiep": "/lo-trinh/#nghe",
    "nghe-nghiep/nha-phan-tich": "/lo-trinh/chuyen-vien-phan-tich/",
    "nghe-nghiep/nha-tu-van": "/lo-trinh/nha-moi-gioi/",
    "nghe-nghiep/nhan-su-ngan-hang": "/lo-trinh/lam-viec-o-ngan-hang/",
    "nghe-nghiep/nhan-su-van-phong": "/lo-trinh/lam-viec-o-ngan-hang/",
    "lo-trinh/phan-tich-doanh-nghiep": "/lo-trinh/chuyen-vien-phan-tich/",
    "lo-trinh/tu-van-dau-tu": "/lo-trinh/nha-moi-gioi/",
    "lo-trinh/excel-tai-chinh": "/lo-trinh/lam-viec-o-ngan-hang/",
}


def slugify(value, separator="-"):
    value = unicodedata.normalize("NFD", str(value))
    value = "".join(c for c in value if unicodedata.category(c) != "Mn")
    value = value.replace("đ", "d").replace("Đ", "D").lower()
    value = re.sub(r"[^a-z0-9]+", separator, value).strip(separator)
    return value


TERM_RE = re.compile(r"\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]")


def link_terms(text, glossary_keys, missing):
    def repl(m):
        label = m.group(1).strip()
        key = slugify(m.group(2) or label)
        if key not in glossary_keys:
            missing.add(key)
            return label
        return f'<button type="button" class="term" data-term="{key}" aria-expanded="false">{label}</button>'

    return TERM_RE.sub(repl, text)


INK, WHITE = "#272d2b", "#ffffff"
LAYOUTS = {
    1: {"a": (60, 0, 60, 60), "b": (60, 60, 30, 30), "c": (90, 60, 30, 30), "g": (30, 90)},
    2: {"a": (0, 0, 120, 40), "b": (80, 40, 40, 40), "c": (80, 80, 40, 40), "g": (40, 82)},
    3: {"a": (0, 0, 40, 120), "b": (80, 0, 40, 40), "c": (40, 0, 40, 40), "g": (80, 84)},
    4: {"a": (0, 80, 120, 40), "b": (0, 0, 40, 40), "c": (80, 0, 40, 40), "g": (60, 60)},
}


def _lum(hex_):
    r, g, b = (int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def glyph_color(bg):
    return INK if _lum(bg) > 0.18 else WHITE


def glyph_size(glyph):
    return {1: 46, 2: 38}.get(len(glyph), 30)


def badge_svg(art):
    if art.get("mascot"):
        from PIL import Image
        src = ROOT / "static" / "img" / "mascot" / art["mascot"]
        with Image.open(src) as im:
            w, h = im.size
        cell = art["cell"]
        size = w / 4
        character = base64.b64encode(src.read_bytes()).decode()
        logo = base64.b64encode((ROOT / "static" / "img" / "logo-green.png").read_bytes()).decode()
        return (
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">'
            '<path d="M60 142 49 197 82 182 101 193 110 146M112 146 126 194 148 179 176 191 157 136" fill="#1d4130"/>'
            f'<circle cx="100" cy="88" r="81" fill="{art["bg"]}" stroke="#1d4130" stroke-width="5"/>'
            '<circle cx="100" cy="88" r="72" fill="none" stroke="#1bbe72" stroke-width="2"/>'
            '<path d="M28 61h8v20h-8zm11-11h8v31h-8" fill="#8cffcc"/>'
            f'<svg x="38" y="21" width="124" height="124" viewBox="{cell % 4 * size} {cell // 4 * size} {size} {size}">'
            f'<image href="data:image/webp;base64,{character}" width="{w}" height="{h}"/></svg>'
            '<rect x="64" y="144" width="72" height="26" rx="4" fill="#1d4130"/>'
            f'<image href="data:image/png;base64,{logo}" x="75" y="149" width="50" height="18"/>'
            '</svg>'
        )
    L = LAYOUTS[art.get("layout", 1)]
    rects = "".join(
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{art[k]}"/>'
        for k in ("a", "b", "c") for (x, y, w, h) in [L[k]]
    )
    gx, gy = L["g"]
    g = art["glyph"]
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">'
        f'<rect width="120" height="120" fill="{art["bg"]}"/>{rects}'
        f'<text x="{gx}" y="{gy}" text-anchor="middle" dominant-baseline="central" '
        f'font-family="Plus Jakarta Sans, DejaVu Sans, Arial, sans-serif" font-weight="700" '
        f'font-size="{glyph_size(g)}" fill="{glyph_color(art["bg"])}">{g}</text>'
        f'<rect x="1.5" y="1.5" width="117" height="117" fill="none" stroke="{INK}" stroke-width="3"/></svg>'
    )


def badge_og_png(badge, path):
    from PIL import Image, ImageDraw, ImageFont
    fonts = ROOT / "assets-build"
    bold = lambda s: ImageFont.truetype(str(fonts / "DejaVuSans-Bold.ttf"), s)
    reg = lambda s: ImageFont.truetype(str(fonts / "DejaVuSans.ttf"), s)
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    art, L = badge["art"], LAYOUTS[badge["art"].get("layout", 1)]
    s, ox, oy = 3.6, 96, 99
    d.rectangle([ox, oy, ox + 120 * s, oy + 120 * s], fill=art["bg"])
    for k in ("a", "b", "c"):
        x, y, w, h = L[k]
        d.rectangle([ox + x * s, oy + y * s, ox + (x + w) * s - 1, oy + (y + h) * s - 1], fill=art[k])
    gx, gy = L["g"]
    d.text((ox + gx * s, oy + gy * s), art["glyph"], font=bold(int(glyph_size(art["glyph"]) * s * 0.92)),
           fill=glyph_color(art["bg"]), anchor="mm")
    d.rectangle([ox, oy, ox + 120 * s, oy + 120 * s], outline=INK, width=8)
    if art.get("mascot"):
        # Export the same source character and DSC mark for the social card.
        d.rectangle([ox, oy, ox + 120 * s, oy + 120 * s], fill=WHITE)
        d.ellipse([ox + 8, oy + 8, ox + 120 * s - 8, oy + 120 * s - 8], fill=art["bg"], outline="#1d4130", width=10)
        with Image.open(ROOT / "static" / "img" / "mascot" / art["mascot"]) as sheet:
            cell_size = sheet.width / 4
            x, y = art["cell"] % 4 * cell_size, art["cell"] // 4 * cell_size
            tile = sheet.crop((round(x), round(y), round(x + cell_size), round(y + cell_size))).convert("RGBA")
        tile.thumbnail((340, 340), Image.Resampling.LANCZOS)
        im.paste(tile, (int(ox + (120 * s - tile.width) / 2), oy + 24), tile)
        logo = Image.open(ROOT / "static" / "img" / "logo-green.png").convert("RGBA")
        logo.thumbnail((112, 40), Image.Resampling.LANCZOS)
        d.rounded_rectangle([ox + 145, oy + 355, ox + 290, oy + 407], radius=7, fill="#1d4130")
        im.paste(logo, (ox + 165, oy + 366), logo)
    tx = 600
    d.rectangle([0, H - 16, W, H], fill="#2ad03d")
    d.text((tx, 150), "HUY HIỆU DSC TÀI CHÍNH SỐ", font=bold(26), fill="#1d4130")
    name, y = badge["name"], 200
    for line in _wrap(d, name, bold(64), W - tx - 64):
        d.text((tx, y), line, font=bold(64), fill=INK)
        y += 76
    y += 16
    for line in _wrap(d, badge["desc"], reg(30), W - tx - 64):
        d.text((tx, y), line, font=reg(30), fill=INK)
        y += 42
    d.text((tx, H - 90), "Học tài chính để làm được việc · DSC Tài Chính Số", font=reg(24), fill="#1d4130")
    im.save(path, optimize=True)


def _wrap(d, text, font, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=font) <= width:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def mp4_duration(path):
    """Read duration (seconds) from the MP4 'mvhd' box, no external tools."""
    data = path.read_bytes()[:4_000_000] if path.stat().st_size > 4_000_000 else path.read_bytes()
    i = data.find(b"mvhd")
    if i < 0:
        data = path.read_bytes()
        i = data.find(b"mvhd")
        if i < 0:
            return None
    v = data[i + 4]
    if v == 1:
        scale = int.from_bytes(data[i + 24:i + 28], "big")
        dur = int.from_bytes(data[i + 28:i + 36], "big")
    else:
        scale = int.from_bytes(data[i + 16:i + 20], "big")
        dur = int.from_bytes(data[i + 20:i + 24], "big")
    return dur / scale if scale else None


def _cover_font(size, weight=700):
    """Plus Jakarta Sans (design system) if present in assets-build/, else Inter, else DejaVu."""
    from PIL import ImageFont
    # static instances made in CI: assets-build/PlusJakartaSans-<weight>.ttf
    w = 800 if weight >= 800 else 700 if weight >= 700 else 600
    pj = ROOT / "assets-build" / f"PlusJakartaSans-{w}.ttf"
    if pj.exists():
        return ImageFont.truetype(str(pj), size)
    inter = Path("/usr/share/fonts/opentype/inter") / ("Inter-Bold.otf" if weight >= 700 else "Inter-SemiBold.otf" if weight >= 600 else "Inter-Regular.otf")
    if inter.exists():
        return ImageFont.truetype(str(inter), size)
    return ImageFont.truetype(str(ROOT / "assets-build" / ("DejaVuSans-Bold.ttf" if weight >= 600 else "DejaVuSans.ttf")), size)


COVER_BLOCKS = [  # (col, row, w, h, colour) on a 4x4 grid; first entry holds the lesson number
    (0, 0, 2, 2, "#2ad03d"), (2, 0, 1, 1, "#1bbe72"), (3, 0, 1, 1, "#8cffcc"), (2, 1, 2, 1, "#1d4130"),
    (0, 2, 1, 1, "#1d4130"), (1, 2, 1, 1, "#8cffcc"), (2, 2, 2, 1, "#1bbe72"), (0, 3, 2, 1, "#8cffcc"), (3, 3, 1, 1, "#2ad03d"),
]


def video_cover(a, mod, total, path):
    """1280x720 video cover in the DSC design system."""
    from PIL import Image, ImageDraw
    W, H = 1280, 720
    im = Image.new("RGB", (W, H), INK)
    d = ImageDraw.Draw(im)
    # block composition on the right, mirrored per lesson for variety
    gx, cw, ch = 760, 130, 180
    idx = a["order"] - 1
    flip_x, flip_y = idx % 2 == 1, (idx // 2) % 2 == 1
    for i, (c, r, w, h, col) in enumerate(COVER_BLOCKS):
        if flip_x:
            c = 4 - c - w
        if flip_y:
            r = 4 - r - h
        x0, y0 = gx + c * cw, r * ch
        d.rectangle([x0, y0, x0 + w * cw - 1, y0 + h * ch - 1], fill=col)
        if i == 0:
            d.text((x0 + w * cw / 2, y0 + h * ch / 2), a["num"], font=_cover_font(170, 800), fill=INK, anchor="mm")
    # logo
    logo = Image.open(ROOT / "static" / "img" / "logo-green.png").convert("RGBA")
    logo = logo.resize((int(logo.width * 1.6), int(logo.height * 1.6)), Image.LANCZOS)
    im.paste(logo, (72, 64), logo)
    d.line([(72 + logo.width + 18, 66), (72 + logo.width + 18, 64 + logo.height - 2)], fill="#ffffff", width=2)
    d.text((72 + logo.width + 34, 64 + logo.height / 2), "Tài Chính Số", font=_cover_font(28, 700), fill="#ffffff", anchor="lm")
    # kicker + title
    d.text((72, 214), f"{mod['title'].upper()} · BÀI {a['num']} / {total:02d}", font=_cover_font(22, 700), fill="#8cffcc")
    tf, y = _cover_font(58, 700), 258
    lines = _wrap(d, a["title"], tf, 620)
    if len(lines) > 4:
        tf = _cover_font(48, 700)
        lines = _wrap(d, a["title"], tf, 620)
    for line in lines[:5]:
        d.text((72, y), line, font=tf, fill="#ffffff")
        y += int(tf.size * 1.18)
    # play button + duration
    by = H - 72 - 76
    d.rectangle([72, by, 72 + 76, by + 76], fill="#2ad03d")
    d.polygon([(100, by + 22), (100, by + 54), (128, by + 38)], fill=INK)
    d.text((72 + 76 + 24, by + 38), f"Xem video · {a['video_len']}", font=_cover_font(28, 600), fill="#ffffff", anchor="lm")
    im.save(path, quality=86, optimize=True, progressive=True)


def check_question(q, where):
    opts = q.get("options")
    if not isinstance(opts, list) or len(opts) < 2:
        raise ValueError(f"{where}: options must be a list of 2+ items (quote options that contain commas)")
    if not isinstance(q.get("answer"), int) or not 0 <= q["answer"] < len(opts):
        raise ValueError(f"{where}: answer must be an index 0..{len(opts) - 1}")


def read_md(path):
    raw = path.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", raw, re.S)
    if not m:
        raise ValueError(f"{path}: missing frontmatter")
    return yaml.safe_load(m.group(1)), m.group(2)


def render_md(body, glossary_keys, missing):
    md = markdown.Markdown(
        extensions=["toc", "tables", "attr_list", "md_in_html"],
        extension_configs={"toc": {"slugify": slugify, "toc_depth": "2"}},
    )
    html = md.convert(link_terms(body, glossary_keys, missing))
    toc = [{"id": t["id"], "name": t["name"]} for t in md.toc_tokens]
    return html, toc


OWN_HOST = "taichinhso.dsc.com.vn"


def load_yaml(name, default=None):
    f = CONTENT / name
    return yaml.safe_load(f.read_text(encoding="utf-8")) if f.exists() else default


def load_keyword_map():
    """Keyword map shared with www.dsc.com.vn (content/keyword-map.csv): keyword -> [(host, url)]."""
    f = CONTENT / "keyword-map.csv"
    kmap = {}
    if f.exists():
        with f.open(encoding="utf-8", newline="") as fh:
            for row in csv.DictReader(fh):
                kmap.setdefault(row["keyword"].strip().lower(), []).append((row["host"].strip(), row["url"].strip()))
    return kmap


def need(value, msg):
    if not value:
        raise ValueError(msg)
    return value



# ---------- file Excel mẫu (kho tài nguyên): tự viết .xlsx tối giản, không cần thư viện ngoài ----------
XLSX_FMT = {"%": 2, "đ": 3, "x": 4}   # style index trong styles.xml


def _col(n):
    s = ""
    while n:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


def _xesc(t):
    return str(t).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def _cell(ref, v):
    if v is None or v == "":
        return ""
    style = 0
    if isinstance(v, str) and "|" in v and v.rsplit("|", 1)[1] in XLSX_FMT:
        v, k = v.rsplit("|", 1)
        style = XLSX_FMT[k]
        if not v.startswith("="):
            try:
                v = float(v) if "." in v else int(v)
            except ValueError:
                pass
    if isinstance(v, bool):
        v = str(v)
    st = f' s="{style}"' if style else ""
    if isinstance(v, (int, float)):
        return f'<c r="{ref}"{st}><v>{v}</v></c>'
    if v.startswith("="):
        return f'<c r="{ref}"{st}><f>{_xesc(v[1:])}</f></c>'
    if v.startswith("**"):
        return f'<c r="{ref}" t="inlineStr" s="1"><is><t>{_xesc(v[2:])}</t></is></c>'
    return f'<c r="{ref}" t="inlineStr"><is><t xml:space="preserve">{_xesc(v)}</t></is></c>'


def _expand_rows(rows):
    out = []
    for r in rows:
        if isinstance(r, dict):
            start = len(out) + 1
            for n in range(1, int(r["repeat"]) + 1):
                rn = start + n - 1
                out.append([n if c == "{n}" else (c.replace("{r}", str(rn)) if isinstance(c, str) else c) for c in r["row"]])
        else:
            out.append(r or [])
    return out


def write_xlsx(path, sheets):
    import zipfile
    names = [sh["name"] for sh in sheets]
    ct = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
          '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
          '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
          + "".join(f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' for i in range(1, len(sheets) + 1))
          + "</Types>")
    rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
    wb = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
          '<sheets>' + "".join(f'<sheet name="{_xesc(n)}" sheetId="{i}" r:id="rId{i}"/>' for i, n in enumerate(names, 1)) + '</sheets>'
          '<calcPr calcId="0" fullCalcOnLoad="1"/></workbook>')
    wbrels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
              + "".join(f'<Relationship Id="rId{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{i}.xml"/>' for i in range(1, len(sheets) + 1))
              + f'<Relationship Id="rId{len(sheets) + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')
    styles = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
              '<numFmts count="1"><numFmt numFmtId="164" formatCode="0.0%"/></numFmts>'
              '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
              '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
              '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
              '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
              '<cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
              '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
              '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
              '<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
              '<xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>')
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", ct)
        z.writestr("_rels/.rels", rels)
        z.writestr("xl/workbook.xml", wb)
        z.writestr("xl/_rels/workbook.xml.rels", wbrels)
        z.writestr("xl/styles.xml", styles)
        for i, sh in enumerate(sheets, 1):
            cols = "".join(f'<col min="{j}" max="{j}" width="{w}" customWidth="1"/>' for j, w in enumerate(sh.get("cols") or [], 1))
            body = "".join(
                f'<row r="{ri}">' + "".join(_cell(f"{_col(ci)}{ri}", v) for ci, v in enumerate(row, 1)) + "</row>"
                for ri, row in enumerate(_expand_rows(sh["rows"]), 1))
            z.writestr(f"xl/worksheets/sheet{i}.xml",
                       '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
                       + (f"<cols>{cols}</cols>" if cols else "") + f"<sheetData>{body}</sheetData></worksheet>")


def main():
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(ROOT / "static", DIST)
    DIST.mkdir(exist_ok=True)

    site = load_yaml("site.yaml")
    # Kiến thức (danh mục miễn phí) + khoá học trả phí. Nội bộ cả hai đều là "module": cùng cơ chế bài viết, tiến độ, huy hiệu.
    kt = load_yaml("kien-thuc.yaml")
    sections, categories = kt["sections"], sorted(kt["categories"], key=lambda c: c["order"])
    paid_courses = load_yaml("modules.yaml")
    sec_by = {x["slug"]: x for x in sections}
    for c in categories:
        need(c.get("section") in sec_by, f"kien-thuc.yaml {c['slug']}: unknown section '{c.get('section')}'")
        c["category"], c["price"] = True, 0
    for m in paid_courses:
        need((m.get("price") or 0) > 0, f"modules.yaml {m['slug']}: chỉ chứa khoá trả phí (price > 0); kiến thức miễn phí đặt ở kien-thuc.yaml")
        m["category"] = False
    modules = categories + paid_courses
    glossary = load_yaml("glossary.yaml")
    badges = load_yaml("badges.yaml")
    need(len({b["id"] for b in badges}) == len(badges), "badges.yaml: duplicate badge id")
    mascot_lessons = load_yaml("mascot-lessons.yaml", [])
    lessons_by_id = {lesson["id"]: lesson for lesson in mascot_lessons}
    need(len(lessons_by_id) == len(mascot_lessons), "mascot-lessons.yaml: duplicate lesson id")
    for lesson in mascot_lessons:
        need(len(lesson.get("questions", [])) == 3, f"mascot lesson {lesson['id']}: needs 3 questions")
        for i, question in enumerate(lesson["questions"]):
            check_question(question, f"mascot lesson {lesson['id']} question {i + 1}")
            need(question.get("explain"), f"mascot lesson {lesson['id']}: missing explanation")
    for badge in badges:
        lesson_id = badge.get("rule", {}).get("mascot_lesson")
        if lesson_id:
            need(lesson_id in lessons_by_id, f"badge {badge['id']}: missing mascot lesson")
            need(badge["id"] == lesson_id, f"badge {badge['id']}: mascot lesson id must match badge id")
            badge["lesson"] = lessons_by_id[lesson_id]
    paths = load_yaml("lo-trinh.yaml", [])
    survey = load_yaml("khao-sat.yaml", {"questions": [], "rules": [], "points": 0})
    live = load_yaml("truc-tiep.yaml", {"trainers": [], "schedule": []})
    missions = load_yaml("nhiem-vu.yaml", {"daily": [], "chest": 0, "checkin": []})
    gifts = load_yaml("qua-tang.yaml", {"groups": [], "earn": []})
    kmap = load_keyword_map()

    (DIST / "img" / "badges").mkdir(parents=True, exist_ok=True)
    for b in badges:
        b["img"] = f"{BASE}/img/badges/{b['id']}.svg"
        b["og"] = f"{BASE}/img/badges/{b['id']}-og.png"
        b["url"] = f"{BASE}/huy-hieu/{b['id']}/"
        (DIST / "img" / "badges" / f"{b['id']}.svg").write_text(badge_svg(b["art"]), encoding="utf-8")
        badge_og_png(b, DIST / "img" / "badges" / f"{b['id']}-og.png")
    badges_public = [{k: b.get(k) for k in ("id", "name", "desc", "group", "tier", "rule", "points", "hidden", "img", "url")} for b in badges]

    for g in glossary:
        g["key"] = slugify(g["term"])
    glossary.sort(key=lambda g: slugify(g["term"]))
    gkeys = {g["key"] for g in glossary}
    missing = set()

    def link(url):
        """Resolve a content URL: special names, absolute links, or site-relative paths."""
        if url == "open_account":
            return site.get("open_account_url", "#")
        if url == "internship":
            return site.get("internship_url", "#")
        if url == "demo":
            return site.get("demo_url", "#")
        if url == "forum":
            return site.get("forum_url", "#")
        if url and url.startswith("/"):
            return BASE + url
        return url or ""

    def vnd(n):
        return f"{int(n):,}".replace(",", ".") + "đ"

    env = Environment(
        loader=FileSystemLoader(ROOT / "templates"),
        autoescape=select_autoescape(["html"]),
        trim_blocks=True,
        lstrip_blocks=True,
    )
    asset_v = hashlib.md5(
        (ROOT / "static" / "css" / "style.css").read_bytes() + (ROOT / "static" / "js" / "app.js").read_bytes()
    ).hexdigest()[:10]
    env.globals["asset_v"] = asset_v
    env.globals.update(
        base=BASE, site=site, site_url=SITE_URL, tier_label=TIER_LABEL,
        level_label=LEVEL_LABEL, year=date.today().year, badges=badges_public,
    )
    env.filters["json"] = lambda v: json.dumps(v, ensure_ascii=False).replace("</", "<\\/")
    env.filters["slug"] = slugify
    env.filters["vnd"] = vnd
    env.filters["link"] = link

    # ---- daily missions + gifts (nhiem-vu.yaml, qua-tang.yaml)
    kinds = {"read", "quiz", "demo", "forum", "game"}
    for m in missions["daily"]:
        need(m.get("kind") in kinds, f"nhiem-vu.yaml {m.get('id')}: kind must be one of {sorted(kinds)}")
        m.setdefault("target", 1)
        if m.get("cta"):
            m["cta"]["url"] = link(m["cta"]["url"])
    need(len(missions.get("checkin", [])) == 7, "nhiem-vu.yaml: checkin needs 7 values (one per day)")
    for ev in missions.get("events") or []:
        need(ev.get("id") and ev.get("points") and ev.get("hosts"), f"nhiem-vu.yaml events: cần id, points, hosts ({ev.get('id')})")
        ev["until"] = str(ev.get("until") or "")
    missions.setdefault("events", [])
    gift_ids = set()
    for g in gifts["groups"]:
        for it in g["items"]:
            need(it["id"] not in gift_ids, f"qua-tang.yaml: duplicate id '{it['id']}'")
            need(it.get("need") in ("acct", "ekyc"), f"qua-tang.yaml {it['id']}: need must be acct or ekyc")
            gift_ids.add(it["id"])
    # mã nhận quà: chỉ đưa mã đã băm (SHA-256) ra trang, không lộ mã gốc trong mã nguồn
    gift_codes = []
    for c in gifts.get("codes") or []:
        code = re.sub(r"\s+", "", str(c.get("code", ""))).upper()
        need(code and int(c.get("points") or 0) > 0, f"qua-tang.yaml codes: cần 'code' và 'points' > 0 ({c})")
        gift_codes.append({"h": hashlib.sha256(code.encode()).hexdigest(), "points": int(c["points"]),
                           "note": c.get("note", ""), "until": str(c.get("until") or "")})
    env.globals["missions"] = missions
    mascot = load_yaml("mascot.yaml", {})
    for key, asset in mascot.get("assets", {}).items():
        need((ROOT / "static" / "img" / "mascot" / asset["file"]).is_file(),
             f"mascot.yaml {key}: missing asset {asset['file']}")
    env.globals["mascot"] = mascot
    for level in mascot.get("tree", {}).get("levels", []):
        need((ROOT / "static" / "img" / "mascot" / level["art"]).is_file(), f"mascot tree: missing {level['art']}")
    mascot_options = load_yaml("mascot-options.yaml", {"options": [], "references": []})
    mascot_stickers = load_yaml("mascot-stickers.yaml", [])
    mascot_comics = load_yaml("mascot-comics.yaml", [])
    need(len(mascot_options["options"]) == 4, "mascot-options.yaml: needs 4 distinct directions")
    need(len({o["id"] for o in mascot_options["options"]}) == 4, "mascot-options.yaml: duplicate direction id")
    need(len(mascot_stickers) == 16 and len({s["id"] for s in mascot_stickers}) == 16,
         "mascot-stickers.yaml: needs 16 unique stickers")
    for asset in mascot_options["options"] + mascot_options["references"]:
        need((ROOT / "static" / "img" / "mascot" / asset["file"]).is_file(), f"mascot review: missing {asset['file']}")
    for sticker in mascot_stickers:
        need((ROOT / "static" / "img" / "mascot" / "stickers" / f"{sticker['id']}.png").is_file(),
             f"mascot sticker: missing PNG for {sticker['id']}")
    for comic in mascot_comics:
        need(len(comic["panels"]) == 4, f"mascot comic {comic['id']}: needs 4 panels")
        for panel in comic["panels"]:
            need(panel["character"] in mascot["assets"], f"mascot comic {comic['id']}: unknown character")
    env.globals.update(mascot_options=mascot_options, mascot_stickers=mascot_stickers, mascot_comics=mascot_comics)
    (DIST / "docs" / "mascot").mkdir(parents=True, exist_ok=True)
    for doc in ["ke-hoach-mascot-dsoc.md", "mascot/ban-giao.md", "mascot/tien-do.md", "mascot/huong-meme-viet.md"]:
        shutil.copy2(ROOT / "docs" / doc, DIST / "docs" / doc)

    pages = []

    def out(rel, template, noindex=False, **ctx):
        path = DIST / rel / "index.html" if rel else DIST / "index.html"
        path.parent.mkdir(parents=True, exist_ok=True)
        ctx.setdefault("canonical", f"{BASE}/{rel}/" if rel else f"{BASE}/")
        ctx["noindex"] = noindex
        path.write_text(env.get_template(template).render(**ctx), encoding="utf-8")
        if not noindex:
            pages.append(ctx["canonical"])

    # ---- danh mục Kiến thức: trang /<slug>/, nhóm /<slug>/<group>/ (bài viết giữ URL cũ /<slug>/<group>/<bai>/)
    topics = categories
    topic_by = {t["slug"]: t for t in topics}
    for sec in sections:   # Chủ đề: /huan-luyen/<chu-de>/
        sec["url"] = f"{BASE}/huan-luyen/{sec['slug']}/"
        sec["topics"] = [c for c in categories if c["section"] == sec["slug"]]
    for t in topics:
        t["url"] = f"{BASE}/{t['slug']}/"
        t["groups"] = t.get("groups") or []
        for g in t["groups"]:
            g["url"] = f"{t['url']}{g['slug']}/"
            g["lessons"] = []
        t["paths"] = []
        t["section_obj"] = sec_by[t["section"]]

    # ---- modules & articles
    latest = []
    lessons = {}          # "<module>/<article>" -> article
    old_urls = {}         # legacy /khoa-hoc/<module>/<article>/ -> new url (glossary links)
    keywords = {}         # keyword -> url (must be unique on this site)
    for mod in modules:
        mod["num"] = f"{mod['order']:02d}"
        mod["url"] = f"{BASE}/{mod['slug']}/" if mod["category"] else f"{BASE}/khoa-hoc/{mod['slug']}/"
        mod["price"] = mod.get("price") or 0
        mod["paid"] = mod["price"] > 0
        mod["articles"] = []
        mod["tiers"] = [{"f": "free", "a": "acct", "e": "ekyc"}[c] for c in mod.get("map", "")]
        mod["related_objs"] = [need(topic_by.get(r), f"modules.yaml {mod['slug']}: unknown related category '{r}'")
                               for r in mod.get("related") or []]
        topic = mod if mod["category"] else None
        folder = CONTENT / ("kien-thuc" if mod["category"] else "khoa-hoc") / mod["slug"]
        if not folder.exists():
            continue
        for f in sorted(folder.glob("*.md")):
            meta, body = read_md(f)
            html, toc = render_md(body, gkeys, missing)
            a = dict(meta)
            a.setdefault("tier", "free")
            a["slug"] = a.get("slug") or slugify(a["title"])
            a["num"] = f"{a['order']:02d}"
            # Lesson URLs follow the live site: /<topic>/<group>/<lesson>/ (kept stable for SEO).
            group = None
            if topic and a.get("group"):
                group = need(next((g for g in topic["groups"] if g["slug"] == a["group"]), None),
                             f"{f.name}: group '{a['group']}' not in kien-thuc.yaml category '{topic['slug']}'")
                a["rel"] = f"{topic['slug']}/{group['slug']}/{a['slug']}"
            elif topic:
                a["rel"] = f"{topic['slug']}/{a['slug']}"
            else:
                a["rel"] = f"khoa-hoc/{mod['slug']}/{a['slug']}"
            a["url"] = f"{BASE}/{a['rel']}/"
            a["topic"], a["group_obj"] = topic, group
            a["mascot_risk"] = mascot.get("article_risks", {}).get(f"{mod['slug']}/{a['slug']}")
            a["noindex"] = bool(a.get("noindex")) or mod["paid"]  # private lessons of paid courses
            a["html"] = html
            a["toc"] = toc
            a["module"] = mod
            kw = str(a.get("keyword") or "").strip().lower()
            if kw:
                need(kw not in keywords, f"{f.name}: keyword '{kw}' already used by {keywords.get(kw)} (one keyword = one URL)")
                keywords[kw] = a["url"]
                a["keyword"] = kw
            vfile = ROOT / "static" / "video" / mod["slug"] / (a.get("video") or f"{a['slug']}.mp4")
            if vfile.exists():
                rel = vfile.relative_to(ROOT / "static").as_posix()
                secs = mp4_duration(vfile) or 0
                a["video_url"] = f"{BASE}/{rel}"
                a["video_secs"] = int(round(secs))
                m_, s_ = divmod(a["video_secs"], 60)
                a["video_len"] = f"{m_}:{s_:02d}"
                a["video_poster"] = f"{BASE}/img/video-covers/{mod['slug']}/{a['slug']}.jpg"
            for i, q in enumerate(a.get("quiz", [])):
                q["id"] = f"q{i + 1}"
                check_question(q, f"{f.name} quiz {i + 1}")
            for i, ex in enumerate(a.get("exercises") or []):
                need(ex.get("q") and isinstance(ex.get("answer"), (int, float)),
                     f"{f.name} exercises {i + 1}: cần 'q' và 'answer' là số")
                ex.setdefault("tol", 0.01)
                ex.setdefault("unit", "")
            if a.get("scenario"):
                need(a["scenario"].get("ask"), f"{f.name}: scenario cần 'ask'")
            mod["articles"].append(a)
            lessons[f"{mod['slug']}/{a['slug']}"] = a
            old_urls[f"/khoa-hoc/{mod['slug']}/{a['slug']}/"] = a["url"]
            if group:
                group["lessons"].append(a)
        mod["articles"].sort(key=lambda a: a["order"])
        covers = DIST / "img" / "video-covers" / mod["slug"]
        for a in mod["articles"]:
            if a.get("video_url"):
                covers.mkdir(parents=True, exist_ok=True)
                video_cover(a, mod, len(mod["articles"]), covers / f"{a['slug']}.jpg")
        mod["tiers"] = [a["tier"] for a in mod["articles"]]
        mod["minutes"] = sum(a.get("minutes", 0) for a in mod["articles"])
        exam_file = CONTENT / "bai-thi" / f"{mod['slug']}.yaml"
        mod["exam"] = yaml.safe_load(exam_file.read_text(encoding="utf-8")) if exam_file.exists() else None
        if mod["exam"]:
            mod["exam_url"] = f"{mod['url']}bai-thi/"
            for i, q in enumerate(mod["exam"]["questions"]):
                check_question(q, f"exam {mod['slug']} q{i + 1}")
    mod_by = {m["slug"]: m for m in modules}
    for m in modules:
        # a course page exists when it has lessons, or when it is a paid course (landing page from YAML)
        m["live"] = bool(m["articles"]) or m["paid"]
    for t in topics:
        for g in t["groups"]:
            g["lessons"].sort(key=lambda a: (a["module"]["order"], a["order"]))

    # keyword overlap with other DSC hosts (shared keyword map): warn, it is handled editorially
    overlaps = []
    for kw, url in keywords.items():
        for host, other in kmap.get(kw, []):
            if host != OWN_HOST:
                overlaps.append(f"  '{kw}': {url} <-> {other}")

    # glossary entries written against legacy course URLs
    for g in glossary:
        if g.get("lesson") and g["lesson"].get("url") in old_urls:
            g["lesson"]["url"] = old_urls[g["lesson"]["url"]][len(BASE):]

    # ---- trainers & learning paths (truc-tiep.yaml, lo-trinh.yaml)
    trainer_by = {t["slug"]: t for t in live.get("trainers", [])}
    for tr in trainer_by.values():
        tr["url"] = f"{BASE}/truc-tiep/trainer/{tr['slug']}/"
    path_by = {p["slug"]: p for p in paths}

    # ---- trò chơi học tập (tro-choi.yaml + content/tro-choi/<slug>.yaml)
    games = load_yaml("tro-choi.yaml", {"games": []})["games"]
    game_by = {}
    game_by_lesson = {}   # "<danh-muc>/<bai>" -> [game] để bài học gợi ý chơi
    for gm in games:
        where = f"tro-choi.yaml {gm.get('slug')}"
        need(gm.get("slug") and gm["slug"] not in game_by, f"{where}: thiếu slug hoặc trùng slug")
        need(gm.get("art") in mascot["assets"], f"{where}: art phải là nhân vật trong mascot.yaml")
        game_by[gm["slug"]] = gm
        gm["soon"] = bool(gm.get("soon"))
        gm["url"] = None if gm["soon"] else f"{BASE}/tro-choi/{gm['slug']}/"
        if gm["soon"]:
            continue
        sc = load_yaml(f"tro-choi/{gm['slug']}.yaml")
        def _no_empty(o, path):
            # {a: b, c d.} trong YAML: chữ sau dấu phẩy thành khoá rỗng → nội dung bị cắt mất
            if isinstance(o, dict):
                for k, v in o.items():
                    need(v is not None, f"{where}: '{path}.{k}' rỗng. Câu có dấu phẩy trong {{...}} cần đặt trong ngoặc kép")
                    _no_empty(v, f"{path}.{k}")
            elif isinstance(o, list):
                for i, v in enumerate(o):
                    _no_empty(v, f"{path}[{i}]")
        _no_empty(sc, gm["slug"])
        need(sc.get("howto") and len(sc["howto"]) >= 3, f"{where}: cần mục howto (ít nhất 3 bước cách chơi)")
        if sc.get("wheel"):
            # vòng quay: mỗi mốc (tháng) một lượt quay, đặt sau các bước khác cùng mốc
            sc["steps"] = sc["steps"] + [{"id": f"quay-{m}", "at": m, "spin": True, "title": f"{sc['unit']} {m}: quay vòng"}
                                         for m in range(1, sc["total"] + 1)]
        stat_ids = [s["id"] for s in sc["stats"]]
        need(all(isinstance(i, str) for i in stat_ids),
             f"{where}: id chỉ số phải là chữ (YAML hiểu no/yes/on/off là true/false, hãy đổi tên)")
        need(len(set(stat_ids)) == len(stat_ids), f"{where}: trùng id chỉ số")
        starts = [r["start"] for r in sc.get("roles", [])] or [need(sc.get("start"), f"{where}: cần start hoặc roles")]
        for st in starts:
            need(set(st) == set(stat_ids), f"{where}: start phải có đủ các chỉ số {stat_ids}")
        role_ids = {r["id"] for r in sc.get("roles", [])}
        for r in sc.get("roles", []):
            need(r.get("art") in mascot["assets"], f"{where} vai {r['id']}: art không có trong mascot.yaml")
        for s in sc["stats"]:
            need(s.get("fmt") in ("vnd", "pct", "num", "bar"), f"{where} chỉ số {s['id']}: fmt không hợp lệ")
            need(not s.get("overflow") or s["overflow"] in stat_ids, f"{where} chỉ số {s['id']}: overflow không hợp lệ")
            need(not s.get("grow_by") or s["grow_by"] in stat_ids, f"{where} chỉ số {s['id']}: grow_by không hợp lệ")
        for goal in sc["goals"]:
            need(goal["stat"] in stat_ids and ("min" in goal or "max" in goal), f"{where}: mục tiêu sai {goal}")
        sc["endings"] = sorted(sc["endings"], key=lambda e: -e["goals"])
        need(sc["endings"][-1]["goals"] == 0, f"{where}: cần một kết cục goals: 0")
        for e in sc["endings"] + ([sc["fail"]] if sc.get("fail") else []):
            need(e.get("art") in mascot["assets"], f"{where} kết cục '{e.get('title')}': art không có trong mascot.yaml")
        flags_set = {c["set"] for stp in sc["steps"] for c in stp.get("choices", []) if c.get("set")}
        flags_set |= {o["set"] for stp in sc["steps"] for c in stp.get("choices", []) for o in c.get("outcomes") or [] if o.get("set")}
        flags_set |= set(sc.get("flags") or [])   # cờ do game tự bật (vd. game cho vay)
        flags_set |= {it["id"] for stp in sc["steps"] for it in stp.get("shop") or []}
        flags_set |= {h for r in sc.get("roles", []) for h in r.get("has") or []}
        for seg in sc.get("wheel") or []:
            need(seg.get("id") and seg.get("label") and seg.get("weight", 0) > 0 and seg.get("tone") in ("calm", "good", "bad") and seg.get("title"),
                 f"{where} ô vòng quay {seg.get('id')}: cần id, label, weight > 0, tone (calm|good|bad), title")
            for cv in seg.get("covers") or []:
                need(cv.get("by") and 0 < cv.get("pct", 0) <= 1 and cv.get("label"), f"{where} ô {seg['id']}: covers cần by, pct (0–1], label")
        for seg in sc.get("wheel") or []:
            for cv in seg.get("covers") or []:
                need(cv["by"] in flags_set, f"{where} ô {seg['id']}: covers.by '{cv['by']}' không có món bảo hiểm/vai/lựa chọn nào bật")
        if sc.get("wheel"):
            need("tien" in stat_ids and all(r.get("income") for r in sc.get("roles", [])), f"{where}: vòng quay cần chỉ số tien và income cho mỗi vai")
        level_ids = [lv["id"] for lv in sc.get("levels") or []]
        if level_ids:
            need("thuong" in level_ids and len(set(level_ids)) == len(level_ids), f"{where}: levels cần id duy nhất và có 'thuong' (thử thách tuần)")
            for lv in sc["levels"]:
                need(set(lv.get("harder") or {}) <= set(stat_ids) and set(lv.get("start") or {}) <= set(stat_ids), f"{where} level {lv['id']}: harder/start có chỉ số lạ")
                need(not lv.get("unlock") or lv["unlock"].get("level") in level_ids, f"{where} level {lv['id']}: unlock.level không tồn tại")
        for t in (sc.get("score") or {}).get("terms") or []:
            need(t.get("stat") in stat_ids and isinstance(t.get("per"), (int, float)), f"{where}: score.terms sai {t}")
        if any(stp.get("loan") for stp in sc["steps"]):
            L = need(sc.get("lender"), f"{where}: có bước loan thì cần khối lender")
            for k in ("aprs", "terms", "fees", "roll_fee", "legal", "crime", "burden", "term_boost", "roll_p", "contacts_boost", "recover", "risk", "texts", "notes"):
                need(k in L, f"{where}: lender thiếu '{k}'")
            need(set(L["terms"]) == set(L["term_boost"]), f"{where}: lender.term_boost cần đủ các kỳ hạn")
            need({"loi_nhuan", "vuot_tran", "vo_no", "rui_ro"} <= set(stat_ids), f"{where}: game cho vay cần chỉ số loi_nhuan, vuot_tran, vo_no, rui_ro")
        ids = set()
        for stp in sc["steps"]:
            w = f"{where} bước {stp.get('id')}"
            need(stp.get("id") and stp["id"] not in ids, f"{w}: thiếu id hoặc trùng id")
            ids.add(stp["id"])
            need(1 <= stp.get("at", 0) <= sc["total"], f"{w}: at phải trong 1..{sc['total']}")
            need(set(stp.get("roles", [])) <= role_ids, f"{w}: roles không hợp lệ")
            for flag in (stp.get("need"), stp.get("not")):
                need(not flag or flag in flags_set, f"{w}: cờ '{flag}' không được lựa chọn nào set")
            need(stp.get("choices") or stp.get("auto") or stp.get("loan") or stp.get("shop") or stp.get("spin") or stp.get("speed") or stp.get("market")
                 or stp.get("etf") or stp.get("forecast") or stp.get("kelly"),
                 f"{w}: cần choices, auto, loan, shop, spin, speed, market, etf, forecast hoặc kelly")
            need(not stp.get("etf") or (sc.get("etf") and stp.get("timer", 0) > 0), f"{w}: bước etf cần khối etf và timer")
            if stp.get("forecast"):
                fcs = stp["forecast"]
                need(sc.get("forecast") and stp.get("timer", 0) > 0 and 0 < fcs.get("base", 0) < 100 and fcs.get("base_text") and fcs.get("lr", 1) > 0,
                     f"{w}: forecast cần base (0–100), base_text, lr > 0, timer và khối forecast")
            need(not stp.get("kelly") or sc.get("kelly"), f"{w}: bước kelly cần khối kelly")
            if stp.get("market"):
                mk = stp["market"]
                need(mk.get("phase") in ("take", "make") and 0 <= mk.get("shown", -1) <= 3 and stp.get("timer", 0) > 0,
                     f"{w}: market cần phase (take|make), shown (0–3) và timer")
                need(not mk.get("event") or mk["event"] in ("random", "chan", "lon", "nho", "mot-11"), f"{w}: market.event không hợp lệ")
                need({"lai_lo", "lo_max", "lech"} <= set(stat_ids) and sc.get("market"), f"{w}: game giao dịch cần chỉ số lai_lo, lo_max, lech và khối market")
            need(not stp.get("speed") or (sc.get("speed") or {}).get("seconds", 0) > 0, f"{w}: bước speed cần khối speed.seconds")
            for it in stp.get("shop") or []:
                need(it.get("id") and it.get("name") and it.get("price", -1) >= 0, f"{w}: món bảo hiểm cần id, name, price")
            need(set(stp.get("levels") or []) <= set(level_ids), f"{w}: levels không hợp lệ")
            if stp.get("loan"):
                ln = stp["loan"]
                need(ln.get("name") and ln.get("need", 0) > 0 and 0 < ln.get("ability", 0) <= 1 and ln.get("max_apr", 0) > 0,
                     f"{w}: loan cần name, need, ability (0–1), max_apr")
            fxs = [stp.get("auto") or {}] + [c.get("fx") or {} for c in stp.get("choices", [])]
            for c in stp.get("choices", []):
                for o in c.get("outcomes") or []:
                    need(0 < o.get("p", 0) <= 1 and o.get("note"), f"{w}: outcomes cần p (0–1] và note")
                    fxs.append(o.get("fx") or {})
            need(all(set(fx) <= set(stat_ids) for fx in fxs), f"{w}: fx có chỉ số không tồn tại")
            need(all(c.get("who", "dsoc") in ("dsoc", "khi") for c in stp.get("choices", [])), f"{w}: who phải là dsoc hoặc khi")
            if stp.get("scene"):
                need((ROOT / "static" / "img" / "game" / f"{stp['scene']}.svg").is_file(), f"{w}: thiếu minh hoạ static/img/game/{stp['scene']}.svg")
            if stp.get("phone"):
                need(stp["phone"].get("kind") in ("sms", "chat", "call") and stp["phone"].get("msg"), f"{w}: phone cần kind (sms|chat|call) và msg")
            if stp.get("timer") and not (stp.get("market") or stp.get("etf") or stp.get("forecast")):
                to = stp.get("timeout") or {}
                need(stp.get("choices") and to.get("label") and set(to.get("fx") or {}) <= set(stat_ids),
                     f"{w}: timer cần choices và timeout {{label, fx}} hợp lệ")
            need(0 < stp.get("chance", 1) <= 1, f"{w}: chance phải trong (0, 1]")
        sc["steps"] = sorted(sc["steps"], key=lambda stp: stp["at"])
        mood = sc.get("mood")
        if mood:
            need(mood.get("stat") in stat_ids + ["goals"], f"{where}: mood.stat phải là chỉ số hoặc goals")
            need(all(lv.get("art") in mascot["assets"] for lv in mood["levels"]), f"{where}: mood có art không có trong mascot.yaml")
            mood["levels"] = sorted(mood["levels"], key=lambda lv: -lv["min"])
        for t in sc.get("titles") or []:
            cond = t.get("if") or {}
            need(t.get("title") and set(cond) <= {"flag", "goals", "stat", "min", "max", "failed"}, f"{where}: danh hiệu sai {t}")
            need(not cond.get("flag") or cond["flag"] in flags_set, f"{where}: danh hiệu '{t['title']}' dùng cờ không ai set")
            need(not cond.get("stat") or cond["stat"] in stat_ids, f"{where}: danh hiệu '{t['title']}' dùng chỉ số lạ")
        need(not sc.get("titles") or not sc["titles"][-1].get("if"), f"{where}: danh hiệu cuối cùng phải không có điều kiện (mặc định)")
        gm["lesson_objs"] = []
        for key in gm.get("lessons") or []:
            a = need(lessons.get(key), f"{where}: không có bài '{key}'")
            gm["lesson_objs"].append({"title": a["title"], "url": a["url"]})
            game_by_lesson.setdefault(key, []).append(gm)
        gm["path_obj"] = None
        if gm.get("path"):
            pth = need(path_by.get(gm["path"]), f"{where}: không có lộ trình '{gm['path']}'")
            gm["path_obj"] = {"title": pth["title"], "url": f"{BASE}/lo-trinh/{pth['slug']}/"}
        gm["scenario"] = sc
    env.globals.update(game_by_lesson=game_by_lesson)
    all_titles = {t["title"] for gm in games if not gm["soon"] for t in gm["scenario"].get("titles") or []}
    for b in badges:
        need(not b.get("rule", {}).get("game_title") or b["rule"]["game_title"] in all_titles,
             f"badges.yaml {b['id']}: không game nào có danh hiệu '{b.get('rule', {}).get('game_title')}'")
        g_slug = b.get("rule", {}).get("game")
        need(not g_slug or (g_slug in game_by and not game_by[g_slug]["soon"]), f"badges.yaml {b['id']}: game '{g_slug}' chưa chơi được")

    def resolve_item(it, where):
        r = _resolve_item(it, where)
        # nhãn cho biết mục dẫn tới đâu (bài free, khoá trả phí, live, DSC Demo, Forum, bài thi, sắp có)
        t = r["type"]
        if r.get("soon"):
            r["tag"], r["tagk"] = "Sắp có", "soon"
        elif t == "lesson":
            r["tag"], r["tagk"] = ("Bài free", "free") if r["tier"] == "free" else (TIER_LABEL[r["tier"]], "acct")
        elif t == "course":
            r["tag"], r["tagk"] = "Khoá trả phí", "pay"
        elif t == "category":
            r["tag"], r["tagk"] = "Kiến thức", "free"
        else:
            r["tag"], r["tagk"] = {"exam": ("Bài thi", "exam"), "live": ("Live", "live"), "demo": ("DSC Demo", "demo"),
                                   "forum": ("DSC Forum", "forum"), "internship": ("Thực tập số", "intern"),
                                   "game": ("Trò chơi", "game"),
                                   "text": ("Công cụ", "text")}[t]
        r["external"] = t in ("demo", "forum") or (r.get("url") or "").startswith("http")
        return r

    def _resolve_item(it, where):
        if "lesson" in it:
            a = need(lessons.get(it["lesson"]), f"{where}: unknown lesson '{it['lesson']}'")
            return {"type": "lesson", "title": a["title"], "url": a["url"], "minutes": a.get("minutes", 0),
                    "meta": f"Bài học · ~{a.get('minutes', 0)} phút", "lkeys": [it["lesson"]], "tier": a["tier"]}
        if "category" in it:
            c = need(topic_by.get(it["category"]), f"{where}: unknown category '{it['category']}' (kien-thuc.yaml)")
            n = len(c["articles"])
            return {"type": "category", "slug": c["slug"], "title": c["title"], "url": c["url"] if n else None,
                    "minutes": c.get("minutes", 0), "meta": f"Kiến thức · {n} bài" if n else "Kiến thức · đang biên soạn",
                    "lkeys": [f"{c['slug']}/{a['slug']}" for a in c["articles"]], "paid": False, "soon": not n}
        if "course" in it:
            m = need(mod_by.get(it["course"]), f"{where}: unknown course '{it['course']}'")
            need(m["paid"], f"{where}: '{it['course']}' là chuyên đề Huấn luyện, dùng {{category: {it['course']}}}")
            if m["paid"]:
                meta = f"Khoá trả phí · {vnd(m['price'])}"
            elif m["articles"]:
                meta = f"Khoá miễn phí · {len(m['articles'])} bài"
            else:
                meta = "Khoá miễn phí · Sắp ra mắt"
            keys = [] if m["paid"] else [f"{m['slug']}/{a['slug']}" for a in m["articles"]]
            return {"type": "course", "slug": m["slug"], "title": m["title"], "url": m["url"] if m["live"] else None,
                    "minutes": 0 if m["paid"] else m.get("minutes", 0), "meta": meta, "lkeys": keys,
                    "paid": m["paid"], "soon": not m["live"]}
        if "exam" in it:
            m = need(mod_by.get(it["exam"]), f"{where}: unknown course '{it['exam']}'")
            need(m.get("exam"), f"{where}: course '{it['exam']}' has no exam")
            return {"type": "exam", "title": f"Bài thi: {m['title']}", "url": m["exam_url"], "minutes": m["exam"].get("minutes", 0),
                    "meta": f"{len(m['exam']['questions'])} câu · chứng nhận", "lkeys": []}
        if "live" in it:
            tr = need(trainer_by.get(it["live"]), f"{where}: unknown trainer '{it['live']}'")
            return {"type": "live", "title": it.get("text") or f"Live cùng {tr['name']}", "url": tr["url"],
                    "minutes": 0, "meta": f"Livestream · {tr['name']}", "lkeys": []}
        if "demo" in it:
            return {"type": "demo", "title": it["demo"], "url": site.get("demo_url"), "minutes": 0,
                    "meta": "Thực hành bằng tiền ảo", "lkeys": [], "eco": "demo"}
        if "forum" in it:
            return {"type": "forum", "title": it["forum"], "url": site.get("forum_url"), "minutes": 0,
                    "meta": "Hỏi chuyên gia, cộng đồng", "lkeys": [], "eco": "forum"}
        if "game" in it:
            gm = need(game_by.get(it["game"]), f"{where}: unknown game '{it['game']}' (tro-choi.yaml)")
            return {"type": "game", "title": it.get("text") or f"Chơi: {gm['title']}", "url": gm["url"],
                    "minutes": gm.get("minutes", 0), "meta": f"Trò chơi · ~{gm.get('minutes', 0)} phút",
                    "lkeys": [], "soon": gm["soon"]}
        if "internship" in it:
            return {"type": "internship", "title": it["internship"], "url": f"{BASE}/thuc-tap-so/", "minutes": 0,
                    "meta": "Làm việc thật cùng DSC", "lkeys": []}
        need(it.get("text"), f"{where}: item needs lesson/course/exam/live/demo/forum/internship/text")
        soon = bool(it.get("soon"))
        return {"type": "text", "title": it["text"], "url": None if soon else (link(it.get("url")) or None), "minutes": 0,
                "meta": "Đang biên soạn" if soon else it.get("meta", "Khảo sát, công cụ"), "lkeys": [], "soon": soon}

    for p in paths:
        need(p.get("group") in PATH_GROUPS, f"lo-trinh {p['slug']}: group must be one of {list(PATH_GROUPS)}")
        p["url"] = f"{BASE}/lo-trinh/{p['slug']}/"
        p["group_title"] = PATH_GROUPS[p["group"]]["title"]
        p["lkeys"], p["course_slugs"], minutes = [], [], 0
        for si, st in enumerate(p["stages"], 1):
            st["num"] = si
            where = f"lo-trinh {p['slug']} stage {si}"
            for side in ("left", "right"):
                box = need(st.get(side), f"{where}: needs '{side}' box with label and items")
                box["entries"] = [resolve_item(it, where) for it in box.pop("items")]
            st["entries"] = st["left"]["entries"] + st["right"]["entries"]
            st["lkeys"] = [k for it in st["entries"] for k in it["lkeys"]]
            st["count"] = len(st["entries"])
            for it in st["entries"]:
                minutes += it["minutes"]
                for k in it["lkeys"]:
                    if k not in p["lkeys"]:
                        p["lkeys"].append(k)
                if it["type"] in ("course", "category"):
                    p["course_slugs"].append(it["slug"])
        p["minutes"] = minutes
        p["hours"] = p.get("hours") or max(1, round(minutes / 60))
        p["finish_url"] = link((p.get("finish") or {}).get("url"))
        p["items_total"] = sum(st["count"] for st in p["stages"])
        p["free_lessons"] = sum(1 for st in p["stages"] for it in st["entries"] if it["type"] == "lesson" and it["tier"] == "free")
        p["paid_courses"] = [it["title"] for st in p["stages"] for it in st["entries"] if it["type"] == "course" and it["paid"]]
        first = next((it for st in p["stages"] for it in st["entries"] if it["type"] == "lesson"), None) \
            or next((it for st in p["stages"] for it in st["entries"] if it["url"] and not it.get("soon")), None)
        p["first"] = {"title": first["title"], "url": first["url"]} if first else {"title": p["title"], "url": p["url"]}
        p["mods"] = sorted({k.split("/")[0] for k in p["lkeys"]} | set(p["course_slugs"]))
        for t in topics:
            if t["slug"] in p["mods"]:
                t["paths"].append(p)

    # context bar on a lesson: first path that lists it directly, else the first that includes it via a course
    lesson_path = {}
    for direct in (True, False):
        for p in paths:
            for st in p["stages"]:
                for it in st["entries"]:
                    if (it["type"] == "lesson") != direct:
                        continue
                    for k in it["lkeys"]:
                        lesson_path.setdefault(k, {"path": p, "stage": st["num"], "pos": p["lkeys"].index(k) + 1})

    for tr in trainer_by.values():
        tr["sessions"] = [s for s in live.get("schedule", []) if s["trainer"] == tr["slug"]]
        tr["path_objs"] = [path_by[s] for s in tr.get("paths", []) if s in path_by]
    for s in live.get("schedule", []):
        s["trainer_obj"] = need(trainer_by.get(s["trainer"]), f"truc-tiep.yaml: unknown trainer '{s['trainer']}'")

    totals = {m["slug"]: len(m["articles"]) for m in modules}
    # Badge destinations follow the current content, including game titles and mascot lessons.
    playable = [gm for gm in games if not gm["soon"]]
    for b, public in zip(badges, badges_public):
        rule = b["rule"]
        action = {"url": f"{BASE}/lo-trinh/", "label": "Chọn bài học"}
        if "module" in rule or "exam_perfect" in rule:
            slug = rule.get("module") or rule["exam_perfect"]
            need(totals.get(slug, 0) > 0, f"badge {b['id']}: chuyên đề chưa có bài")
            public["total"] = totals[slug]
            mod = next(m for m in modules if m["slug"] == slug)
            need("exam_perfect" not in rule or mod.get("exam"), f"badge {b['id']}: chưa có bài thi")
            action = {"url": mod["exam_url"] if "exam_perfect" in rule else mod["url"],
                      "label": "Làm bài thi" if "exam_perfect" in rule else "Học chuyên đề"}
        elif "mascot_lesson" in rule:
            action = {"url": b["url"] + "#bai-hoc", "label": "Học để mở huy hiệu"}
        elif "game" in rule or "game_title" in rule:
            gm = game_by.get(rule.get("game")) or next(
                (gm for gm in playable if any(t["title"] == rule.get("game_title") for t in gm["scenario"].get("titles", []))), None)
            action = {"url": gm["url"], "label": "Chơi trò chơi"}
        elif any(k.startswith("game_") for k in rule):
            if "game_all" in rule or "game_goals" in rule or "game_hard" in rule:
                need(max(rule.values()) <= len(playable), f"badge {b['id']}: vượt số game đang chơi được")
            action = {"url": f"{BASE}/tro-choi/", "label": "Chọn trò chơi"}
        elif "trivia_days" in rule or "trivia_perfect" in rule:
            action = {"url": f"{BASE}/do-vui/", "label": "Chơi đố vui hôm nay"}
        elif "terms" in rule:
            action = {"url": f"{BASE}/thuat-ngu/", "label": "Tra thuật ngữ"}
        elif "calc" in rule or "explore" in rule:
            candidates = [a for a in lessons.values() if a.get("exercises")] if "calc" in rule else [
                a for a in lessons.values() if 'data-component="chain"' in a.get("html", "")]
            if candidates:
                action = {"url": candidates[0]["url"], "label": "Luyện tập trong bài"}
        b["action"] = public["action"] = action

    # Keep the public reward guide and internal flow in sync with live YAML values.
    gifts["earn"] = [
        ("Hoàn thành 1 bài học mới", "+10 một lần/bài"),
        ("Đúng hết quiz ngay lần đầu", "+5 một lần/bài"),
        ("Giải đúng 1 bài tập tính toán", "+5 một lần/bài tập"),
        ("Đố vui tài chính mỗi ngày", "+3/câu đúng · tối đa +15/ngày"),
        *[(f"Nhiệm vụ: {m['title']}", f"+{m['points']}/ngày · bấm nhận") for m in missions["daily"]],
        (f"Xong cả {len(missions['daily'])} nhiệm vụ", f"+{missions['chest']}/ngày · mở hốc hạt"),
        *[(f"Chơi xong: {gm['title']}", f"+{gm['points']}/game/ngày") for gm in playable if gm.get("points")],
        (f"Điểm danh đủ {len(missions['checkin'])} ngày liên tiếp", f"+{sum(missions['checkin'])} cả chu kỳ"),
        ("Hoàn thành khảo sát tìm lộ trình", f"+{survey.get('points', 0)} một lần"),
        ("Nhận huy hiệu", f"+{min(b['points'] for b in badges)} đến +{max(b['points'] for b in badges)} một lần/huy hiệu"),
        ("Nhiệm vụ sự kiện, mã quà", "Theo từng sự kiện/mã · một lần"),
    ]

    env.globals.update(topics=topics, sections=sections)

    # ---- kho tài nguyên: file Excel mẫu (content/tai-nguyen.yaml → dist/tai-nguyen/<id>.xlsx)
    resources = load_yaml("tai-nguyen.yaml", [])
    (DIST / "tai-nguyen").mkdir(parents=True, exist_ok=True)
    for r in resources:
        need(r.get("tier", "free") in ("free", "acct", "ekyc"), f"tai-nguyen.yaml {r['id']}: tier phải là free, acct hoặc ekyc")
        r.setdefault("tier", "free")
        r["lesson_objs"] = [need(lessons.get(k), f"tai-nguyen.yaml {r['id']}: không có bài '{k}'") for k in r.get("lessons") or []]
        r["path_objs"] = [need(path_by.get(k), f"tai-nguyen.yaml {r['id']}: không có lộ trình '{k}'") for k in r.get("paths") or []]
        if not r.get("soon"):
            f = DIST / "tai-nguyen" / f"{r['id']}.xlsx"
            write_xlsx(f, r["sheets"])
            r["url"] = f"{BASE}/tai-nguyen/{r['id']}.xlsx"
            r["size"] = f"{max(1, round(f.stat().st_size / 1024))} KB"
        for a_ in r["lesson_objs"]:
            a_.setdefault("resources", []).append(r)
        for p_ in r["path_objs"]:
            p_.setdefault("resources", []).append(r)
    out("tai-nguyen", "resources.html", title="Kho tài nguyên",
        description="File Excel mẫu miễn phí: ngân sách 50/30/20, máy tính lãi kép, lạm phát và lãi suất thực, kế hoạch giao dịch, lịch kinh tế.",
        resources=resources)

    # ---- pages: courses and lessons
    for mod in modules:
        arts = mod["articles"]
        in_paths = [p for p in paths if mod["slug"] in p["mods"]]
        lite = [{"slug": a["slug"], "num": a["num"], "title": a["title"], "url": a["url"], "tier": a["tier"]} for a in arts]
        if mod["category"]:
            # trang danh mục: chưa có bài thì vẫn có trang (điều hướng) nhưng không index
            out(mod["slug"], "category.html", noindex=not arts, title=mod["title"], description=mod["desc"],
                mod=mod, t=mod, lite=lite, in_paths=in_paths)
            for g in mod["groups"]:
                if g["lessons"]:
                    out(f"{mod['slug']}/{g['slug']}", "topic.html", title=f"{g['title']} · {mod['title']}",
                        description=f"Các bài viết {g['title'].lower()} trong chuyên đề {mod['title']}.", t=mod, group=g)
        elif not arts:
            out(f"khoa-hoc/{mod['slug']}", "course.html", title=mod["title"], description=mod["desc"], mod=mod,
                in_paths=in_paths)
            continue
        else:
            out(f"khoa-hoc/{mod['slug']}", "module.html", title=mod["title"], description=mod["desc"], mod=mod, lite=lite,
                in_paths=in_paths)
        if not arts:
            continue
        for i, a in enumerate(arts):
            prev_a = arts[i - 1] if i > 0 else None
            next_a = arts[i + 1] if i + 1 < len(arts) else None
            out(
                a["rel"], "article.html", noindex=a["noindex"],
                title=a["title"], description=a.get("description", ""), mod=mod, a=a,
                prev=prev_a, next=next_a, lite=lite, ctx_path=lesson_path.get(f"{mod['slug']}/{a['slug']}"),
            )
        if mod["exam"]:
            out(mod["exam_url"][len(BASE) + 1:].rstrip("/"), "exam.html", noindex=True, title=f"Bài thi: {mod['title']}",
                description=f"Bài thi cuối khoá {mod['title']}", mod=mod, exam=mod["exam"])
        latest.extend(arts)

    latest = sorted(latest, key=lambda a: str(a.get("updated", "")), reverse=True)

    # ---- pages: paths, careers, catalog, live
    out("lo-trinh", "paths.html", title="Lộ trình học kinh tế tài chính",
        description="Lộ trình học kinh tế tài chính từ con số 0: nền tảng kinh tế, đầu tư cho người mới và nghề tài chính.",
        paths=paths, groups=PATH_GROUPS)
    for p in paths:
        out(f"lo-trinh/{p['slug']}", "path.html", title=p["title"], description=p["goal"], p=p, paths=paths)

    # ---- khảo sát "Tìm lộ trình cho bạn"
    for r in survey["rules"]:
        for sl in r["paths"]:
            need(sl in path_by, f"khao-sat.yaml: unknown path '{sl}'")
    survey_data = {
        "points": survey.get("points", 0),
        "questions": survey["questions"],
        "rules": survey["rules"],
        "paths": {p["slug"]: {"title": p["title"], "url": p["url"], "group": p["group_title"], "goal": p["goal"],
                              "stages": len(p["stages"]), "hours": p["hours"], "first": p["first"]} for p in paths},
    }
    env.globals["survey_data"] = survey_data
    out("tim-lo-trinh", "survey.html", title="Tìm lộ trình học cho bạn",
        description="Trả lời 4 câu hỏi để nhận lộ trình học kinh tế tài chính phù hợp với bạn, kèm bài học miễn phí đầu tiên.")

    # ---- Thực tập số, Kiến thức
    out("thuc-tap-so", "internship.html", title="Thực tập số",
        description="Chương trình Thực tập số của DSC Tài Chính Số: chặng cuối của các lộ trình nghề tài chính.",
        careers=[p for p in paths if p["group"] == "nghe"])
    all_lessons = sorted((a for a in lessons.values() if a["module"]["category"]), key=lambda a: (a["module"]["order"], a["order"]))
    for key, risk in mascot.get("article_risks", {}).items():
        need(key in lessons, f"mascot.yaml article_risks: unknown article {key}")
        need(risk["character"] in mascot["assets"], f"mascot.yaml article_risks {key}: unknown character")
    for sec in sections:
        sec["n_articles"] = sum(len(c["articles"]) for c in sec["topics"])
    out("huan-luyen", "knowledge.html", title="Huấn luyện kinh tế tài chính",
        description="Huấn luyện miễn phí về kinh tế, tài chính cá nhân, đầu tư chứng khoán và ngân hàng: chọn chủ đề, học từng chuyên đề, đọc bài viết có quiz.",
        lessons=all_lessons)
    for sec in sections:
        out(f"huan-luyen/{sec['slug']}", "subject.html", title=f"{sec['title']}: chủ đề Huấn luyện",
            description=sec["desc"], sec=sec)

    # ---- link cũ: chuyển sang trang mới (giữ link đã chia sẻ và thứ hạng tìm kiếm)
    redirects = dict(REDIRECTS)
    for c in categories:   # khoá miễn phí cũ /khoa-hoc/<slug>/ → chuyên đề Huấn luyện /<slug>/
        redirects[f"khoa-hoc/{c['slug']}"] = f"/{c['slug']}/"
        if c.get("exam"):
            redirects[f"khoa-hoc/{c['slug']}/bai-thi"] = f"/{c['slug']}/bai-thi/"
    for old, new in redirects.items():
        out(old, "redirect.html", noindex=True, title="Trang đã chuyển", description="Trang đã chuyển",
            canonical=f"{BASE}{new}", target=f"{BASE}{new}")
    out("khoa-hoc", "catalog.html", title="Khoá học chuyên sâu",
        description="Khoá học trả phí cho nghề tài chính: nhà phân tích, nhà tư vấn, Excel cho ngân hàng và văn phòng.",
        modules=paid_courses)
    out("truc-tiep", "live.html", title="Trực tiếp cùng Trainer",
        description="Lịch livestream 16:00 thứ Hai đến thứ Năm và các Trainer của DSC Tài Chính Số.",
        trainers=list(trainer_by.values()), schedule=live.get("schedule", []))
    for tr in trainer_by.values():
        out(f"truc-tiep/trainer/{tr['slug']}", "trainer.html", title=f"Trainer {tr['name']}", description=tr["bio"], tr=tr)

    H = site.get("home", {})
    play_lesson = need(lessons.get(H.get("play_lesson")), f"site.yaml home.play_lesson: unknown lesson '{H.get('play_lesson')}'") if H.get("play_lesson") else None
    badge_by = {b["id"]: b for b in badges_public}
    gift_by = {it["id"]: it for g in gifts["groups"] for it in g["items"]}
    play_badges = [need(badge_by.get(i), f"site.yaml home.play_badges: unknown badge '{i}'") for i in H.get("play_badges", [])]
    play_gifts = [need(gift_by.get(i), f"site.yaml home.play_gifts: unknown gift '{i}'") for i in H.get("play_gifts", [])]
    for x in site.get("home", {}).get("personas", []):
        need(x.get("path") in path_by, f"site.yaml home.personas '{x.get('who')}': unknown path '{x.get('path')}'")
    home_paths = [{"slug": p["slug"], "title": p["title"], "url": p["url"], "lkeys": p["lkeys"],
                   "lessons": {k: {"title": lessons[k]["title"], "url": lessons[k]["url"]} for k in p["lkeys"]}} for p in paths]
    out("", "home.html", title=site["name"], description=site["positioning"], modules=paid_courses,
        paths=paths, groups=PATH_GROUPS, home_paths=home_paths, trainers=list(trainer_by.values()), path_by=path_by,
        play_lesson=play_lesson, play_badges=play_badges, play_gifts=play_gifts)
    out("thuat-ngu", "glossary.html", title="Thuật ngữ đầu tư", description="Giải thích các thuật ngữ tài chính, đầu tư.", glossary=glossary)
    out("dang-nhap", "login.html", noindex=True, title="Đăng nhập", description="Đăng nhập DSC Tài Chính Số")
    out("hoc-tap", "learning.html", noindex=True, title="Học tập của tôi", description="Tiến độ học tập",
        modules=[m for m in modules if m["articles"]], paths=paths)
    out("doi-qua", "rewards.html", title="Đổi quà bằng Điểm DSC",
        description="Học mỗi ngày để tích Điểm DSC, đổi quà số, ưu đãi khoá học và quà hiện vật DSC.", gifts=gifts,
        gift_codes=gift_codes)

    # ---- Đố vui tài chính mỗi ngày: ngân hàng câu hỏi = quiz của các bài Kiến thức miễn phí
    trivia_bank = [{"q": q["q"], "o": q["options"], "a": q["answer"], "e": q.get("explain", ""),
                    "t": a["title"], "u": a["url"]}
                   for a in all_lessons if a["tier"] == "free" for q in a.get("quiz", [])]
    need(len(trivia_bank) >= 5, "Đố vui cần ít nhất 5 câu quiz trong các bài miễn phí")
    out("do-vui", "trivia.html", title="Đố vui tài chính mỗi ngày",
        description="Mỗi ngày 5 câu đố kinh tế tài chính, mọi người cùng làm một bộ câu. Làm xong chia sẻ kết quả và nhận Điểm DSC.",
        bank=trivia_bank)
    # ---- trò chơi học tập
    out("tro-choi", "games.html", title="Trò chơi học tài chính",
        description="Game tình huống ngắn về tiền bạc đời thường của người Việt: sống sót đến ngày lương, làm Thống đốc một năm và nhiều game sắp ra mắt.",
        games=games)
    out("tro-choi/bang-xep-hang", "leaderboard.html", noindex=not bool(site.get("leaderboard", {}).get("url")), title="Bảng xếp hạng trò chơi",
        description="Bảng xếp hạng thử thách tuần và 30 ngày của các trò chơi học tài chính trên DSC Tài Chính Số.",
        lb_games=[{k: gm[k] for k in ("slug", "title", "url")} for gm in playable])
    for gm in games:
        if gm["soon"]:
            continue
        sc = gm["scenario"]
        data = {k: gm[k] for k in ("slug", "title", "points", "url")}
        data.update({k: sc.get(k) for k in ("intro", "unit", "total", "roles", "start", "stats", "goals", "endings",
                                            "fail", "steps", "learn", "reveal", "countdown", "mood", "titles",
                                            "levels", "score", "lender", "wheel", "speed", "market",
                                            "etf", "forecast", "kelly", "howto", "tip")})
        data.update(lessons=gm["lesson_objs"], path=gm["path_obj"],
                    badge=next((b["id"] for b in badges if b.get("rule", {}).get("game") == gm["slug"]), None))
        out(f"tro-choi/{gm['slug']}", "game.html", title=gm["title"], description=gm["tagline"], gm=gm, data=data,
            others=[o for o in games if o is not gm])
    # ---- trang nội bộ trình bày ý tưởng trải nghiệm học (cho Design/Lead): số liệu lấy thẳng từ YAML để luôn khớp site
    m_total = sum(m["points"] for m in missions["daily"])
    lesson_ex = max((len(a.get("exercises") or []) for a in all_lessons), default=0)
    day_plan = [
        ("Điểm danh (trung bình 7 ngày)", round(sum(missions["checkin"]) / 7)),
        ("Đố vui đúng cả 5 câu", 15),
        ("Học 1 bài mới, đúng hết quiz lần đầu", 15),
        ("Chơi xong 1 game (điểm riêng, ngoài nhiệm vụ)", min(gm["points"] for gm in playable)),
        (f"Giải {lesson_ex} bài tập trong bài", lesson_ex * 5),
        (f"{len(missions['daily'])} nhiệm vụ hôm nay", m_total),
        ("Hốc hạt: xong cả nhiệm vụ", missions["chest"]),
    ]
    day_total = sum(v for _, v in day_plan)
    all_gifts = [it for g in gifts["groups"] for it in g["items"]]
    out("y-tuong", "idea.html", noindex=True, title="Thiết kế trải nghiệm học",
        description="Cơ chế thưởng, sitemap, userflow và các hoạt động học của DSC Tài Chính Số.",
        paths=paths, groups=PATH_GROUPS, gifts=gifts, all_gifts=all_gifts, all_badges=badges, paid=paid_courses,
        day_plan=day_plan, day_total=day_total, m_total=m_total, games=games, playable=playable,
        badge_groups=list(dict.fromkeys(b["group"] for b in badges)),
        n_exercises=sum(len(a.get("exercises") or []) for a in all_lessons),
        n_scenarios=sum(1 for a in all_lessons if a.get("scenario")), n_trivia=len(trivia_bank), resources=resources)
    out("quyen-loi", "access.html", title="Quyền lợi theo tài khoản", description="Nội dung miễn phí và nội dung dành cho khách hàng DSC", modules=modules)

    for b in badges:
        out(f"huy-hieu/{b['id']}", "badge.html", noindex=bool(b.get("hidden")), title=f"Huy hiệu {b['name']}", description=b["desc"], b=b)
    out("huy-hieu", "badges.html", title="Huy hiệu", description="Các huy hiệu bạn có thể đạt khi học trên DSC Tài Chính Số.", all_badges=badges)
    out("mascot", "mascot.html", noindex=True, title="DSóC & Khỉ Lướt · Bốn hướng meme Việt",
        description="So sánh bốn hướng tạo hình, xem truyện ngắn và tải bộ sticker DSóC & Khỉ Lướt.")

    # glossary data for popovers
    (DIST / "data").mkdir(exist_ok=True)
    (DIST / "data" / "glossary.json").write_text(
        json.dumps({g["key"]: {"term": g["term"], "def": g["def"]} for g in glossary}, ensure_ascii=False),
        encoding="utf-8",
    )

    # 404, sitemap, robots
    (DIST / "404.html").write_text(env.get_template("404.html").render(
        title="Không tìm thấy trang", canonical=f"{BASE}/404.html", noindex=True), encoding="utf-8")
    urls = "\n".join(f"  <url><loc>{escape(SITE_URL + p)}</loc></url>" for p in sorted(set(pages)))
    (DIST / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n',
        encoding="utf-8",
    )
    (DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}{BASE}/sitemap.xml\n", encoding="utf-8")
    (DIST / ".nojekyll").write_text("", encoding="utf-8")

    if missing:
        print("WARNING: glossary terms not found:", ", ".join(sorted(missing)))
    if overlaps:
        print("WARNING: keywords also targeted on another DSC host (content/keyword-map.csv):")
        print("\n".join(overlaps))
    print(f"Built {len(pages)} indexable pages → {DIST}")


if __name__ == "__main__":
    main()
