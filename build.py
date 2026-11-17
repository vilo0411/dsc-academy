#!/usr/bin/env python3
"""DSC Tài Chính Số — static site builder.

Reads Markdown articles + YAML data from ./content, renders Jinja templates
from ./templates, copies ./static, and writes the site to ./dist.

    python build.py                 # base path /dsc-academy (GitHub Pages)
    BASE_PATH="" python build.py    # build for a domain root
"""
import csv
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


def main():
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(ROOT / "static", DIST)
    DIST.mkdir(exist_ok=True)

    site = load_yaml("site.yaml")
    modules = load_yaml("modules.yaml")
    glossary = load_yaml("glossary.yaml")
    badges = load_yaml("badges.yaml")
    topics = load_yaml("chu-de.yaml", [])
    paths = load_yaml("lo-trinh.yaml", [])
    careers = load_yaml("nghe-nghiep.yaml", [])
    live = load_yaml("truc-tiep.yaml", {"trainers": [], "schedule": []})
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
    import hashlib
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

    pages = []

    def out(rel, template, noindex=False, **ctx):
        path = DIST / rel / "index.html" if rel else DIST / "index.html"
        path.parent.mkdir(parents=True, exist_ok=True)
        ctx.setdefault("canonical", f"{BASE}/{rel}/" if rel else f"{BASE}/")
        ctx["noindex"] = noindex
        path.write_text(env.get_template(template).render(**ctx), encoding="utf-8")
        if not noindex:
            pages.append(ctx["canonical"])

    # ---- topics (chu-de.yaml)
    topic_by = {t["slug"]: t for t in topics}
    for t in topics:
        t["url"] = f"{BASE}/{t['slug']}/"
        t["groups"] = t.get("groups") or []
        for g in t["groups"]:
            g["url"] = f"{t['url']}{g['slug']}/"
            g["lessons"] = []
        t["courses"] = []
        t["paths"] = []

    # ---- modules & articles
    latest = []
    lessons = {}          # "<module>/<article>" -> article
    old_urls = {}         # legacy /khoa-hoc/<module>/<article>/ -> new url (glossary links)
    keywords = {}         # keyword -> url (must be unique on this site)
    for mod in modules:
        mod["num"] = f"{mod['order']:02d}"
        mod["url"] = f"{BASE}/khoa-hoc/{mod['slug']}/"
        mod["price"] = mod.get("price") or 0
        mod["paid"] = mod["price"] > 0
        mod["topics"] = mod.get("topics") or ([mod["topic"]] if mod.get("topic") else [])
        mod["articles"] = []
        mod["tiers"] = [{"f": "free", "a": "acct", "e": "ekyc"}[c] for c in mod.get("map", "")]
        topic = topic_by.get(mod.get("topic"))
        for ts in mod["topics"]:
            need(ts in topic_by, f"modules.yaml {mod['slug']}: unknown topic '{ts}' (add it to chu-de.yaml)")
            topic_by[ts]["courses"].append(mod)
        folder = CONTENT / "khoa-hoc" / mod["slug"]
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
                             f"{f.name}: group '{a['group']}' not in chu-de.yaml topic '{topic['slug']}'")
                a["rel"] = f"{topic['slug']}/{group['slug']}/{a['slug']}"
            else:
                a["rel"] = f"khoa-hoc/{mod['slug']}/{a['slug']}"
            a["url"] = f"{BASE}/{a['rel']}/"
            a["topic"], a["group_obj"] = topic, group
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

    def resolve_item(it, where):
        if "lesson" in it:
            a = need(lessons.get(it["lesson"]), f"{where}: unknown lesson '{it['lesson']}'")
            return {"type": "lesson", "title": a["title"], "url": a["url"], "minutes": a.get("minutes", 0),
                    "meta": f"Bài học · ~{a.get('minutes', 0)} phút", "lkeys": [it["lesson"]]}
        if "course" in it:
            m = need(mod_by.get(it["course"]), f"{where}: unknown course '{it['course']}'")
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
        need(it.get("text"), f"{where}: item needs lesson/course/exam/live/text")
        return {"type": "text", "title": it["text"], "url": link(it.get("url")) or None, "minutes": 0,
                "meta": it.get("meta", "Khảo sát, công cụ"), "lkeys": []}

    for p in paths:
        p["url"] = f"{BASE}/lo-trinh/{p['slug']}/"
        p["lkeys"], p["course_slugs"], minutes = [], [], 0
        for si, st in enumerate(p["stages"], 1):
            st["num"] = si
            st["entries"] = [resolve_item(it, f"lo-trinh {p['slug']} stage {si}") for it in st.pop("items")]
            for it in st["entries"]:
                minutes += it["minutes"]
                for k in it["lkeys"]:
                    if k not in p["lkeys"]:
                        p["lkeys"].append(k)
                if it["type"] == "course":
                    p["course_slugs"].append(it["slug"])
        p["minutes"] = minutes
        p["cta_url"] = link((p.get("cta") or {}).get("url"))
        p["careers"] = []
        p["mods"] = sorted({k.split("/")[0] for k in p["lkeys"]} | set(p["course_slugs"]))
        for t in topics:
            if any(m["slug"] in p["mods"] for m in t["courses"]):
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

    # ---- careers (nghe-nghiep.yaml)
    def resolve_link(lk, where):
        if not lk:
            return None
        if "path" in lk:
            p = need(path_by.get(lk["path"]), f"{where}: unknown path '{lk['path']}'")
            return {"url": p["url"], "label": f"Lộ trình: {p['title']}"}
        if "course" in lk:
            m = need(mod_by.get(lk["course"]), f"{where}: unknown course '{lk['course']}'")
            return {"url": m["url"] if m["live"] else None, "label": f"Khoá: {m['title']}" + ("" if m["live"] else " (sắp ra mắt)")}
        if "lesson" in lk:
            a = need(lessons.get(lk["lesson"]), f"{where}: unknown lesson '{lk['lesson']}'")
            return {"url": a["url"], "label": f"Bài: {a['title']}"}
        if "topic" in lk:
            t = need(topic_by.get(lk["topic"]), f"{where}: unknown topic '{lk['topic']}'")
            return {"url": t["url"], "label": f"Chủ đề: {t['title']}"}
        raise ValueError(f"{where}: bad link {lk}")

    for c in careers:
        c["url"] = f"{BASE}/nghe-nghiep/{c['slug']}/"
        n = len(c["ladder"])
        for s in c["skills"]:
            need(len(s["levels"]) == n, f"nghe-nghiep {c['slug']}: skill '{s['name']}' needs {n} levels (one per ladder step)")
            s["link_obj"] = resolve_link(s.get("link"), f"nghe-nghiep {c['slug']}")
        c["primary"] = need(path_by.get(c["primary_path"]), f"nghe-nghiep {c['slug']}: unknown primary_path '{c['primary_path']}'")
        c["extras"] = [need(path_by.get(s), f"nghe-nghiep {c['slug']}: unknown path '{s}'") for s in c.get("extra_paths", [])]
        c["primary"]["careers"].append(c)
        c["faq_ld"] = {
            "@context": "https://schema.org", "@type": "FAQPage",
            "mainEntity": [{"@type": "Question", "name": f["q"], "acceptedAnswer": {"@type": "Answer", "text": f["a"]}}
                           for f in c.get("faq") or []],
        } if c.get("faq") else None

    for tr in trainer_by.values():
        tr["sessions"] = [s for s in live.get("schedule", []) if s["trainer"] == tr["slug"]]
        tr["path_objs"] = [path_by[s] for s in tr.get("paths", []) if s in path_by]
    for s in live.get("schedule", []):
        s["trainer_obj"] = need(trainer_by.get(s["trainer"]), f"truc-tiep.yaml: unknown trainer '{s['trainer']}'")

    totals = {m["slug"]: len(m["articles"]) for m in modules}
    for b in badges_public:
        if "module" in b["rule"]:
            b["total"] = totals.get(b["rule"]["module"], 0)

    env.globals.update(topics=topics)

    # ---- pages: courses and lessons
    for mod in modules:
        arts = mod["articles"]
        in_paths = [p for p in paths if mod["slug"] in p["mods"]]
        if mod["paid"] and not arts:
            out(f"khoa-hoc/{mod['slug']}", "course.html", title=mod["title"], description=mod["desc"], mod=mod,
                in_paths=in_paths, careers=[c for c in careers if c["primary"] in in_paths])
            continue
        if not arts:
            continue
        lite = [{"slug": a["slug"], "num": a["num"], "title": a["title"], "url": a["url"], "tier": a["tier"]} for a in arts]
        out(f"khoa-hoc/{mod['slug']}", "module.html", title=mod["title"], description=mod["desc"], mod=mod, lite=lite,
            in_paths=in_paths)
        for i, a in enumerate(arts):
            prev_a = arts[i - 1] if i > 0 else None
            next_a = arts[i + 1] if i + 1 < len(arts) else None
            out(
                a["rel"], "article.html", noindex=a["noindex"],
                title=a["title"], description=a.get("description", ""), mod=mod, a=a,
                prev=prev_a, next=next_a, lite=lite, ctx_path=lesson_path.get(f"{mod['slug']}/{a['slug']}"),
            )
        if mod["exam"]:
            out(f"khoa-hoc/{mod['slug']}/bai-thi", "exam.html", noindex=True, title=f"Bài thi: {mod['title']}",
                description=f"Bài thi cuối khoá {mod['title']}", mod=mod, exam=mod["exam"])
        latest.extend(arts)

    latest = sorted(latest, key=lambda a: str(a.get("updated", "")), reverse=True)[:4]

    # ---- pages: topic hubs and group pages
    for t in topics:
        # a hub without lessons is thin content: keep it for navigation, out of the index
        has_lessons = any(g["lessons"] for g in t["groups"])
        out(t["slug"], "topic.html", noindex=not has_lessons, title=t["title"], description=t["desc"], t=t, group=None)
        for g in t["groups"]:
            if g["lessons"]:
                out(f"{t['slug']}/{g['slug']}", "topic.html", title=f"{g['title']} · {t['title']}",
                    description=f"Các bài học {g['title'].lower()} trong chủ đề {t['title']}.", t=t, group=g)

    # ---- pages: paths, careers, catalog, live
    out("lo-trinh", "paths.html", title="Lộ trình học",
        description="Chọn lộ trình theo mục tiêu: đầu tư cho bản thân hoặc kỹ năng cho công việc.", paths=paths)
    for p in paths:
        out(f"lo-trinh/{p['slug']}", "path.html", title=p["title"], description=p["goal"], p=p)
    out("nghe-nghiep", "career-map.html", title="Bản đồ nghề tài chính",
        description="Các nghề trong ngành tài chính: làm gì, cần kỹ năng gì, học gì để bắt đầu.", careers=careers)
    for c in careers:
        out(f"nghe-nghiep/{c['slug']}", "career.html", title=f"Nghề {c['title']}", description=c["summary"], c=c)
    out("khoa-hoc", "catalog.html", title="Khoá học",
        description="Khoá học miễn phí và trả phí về đầu tư, ngân hàng, Excel và nghề tài chính.", modules=modules)
    out("truc-tiep", "live.html", title="Trực tiếp cùng Trainer",
        description="Lịch livestream 16:00 thứ Hai đến thứ Năm và các Trainer của DSC Tài Chính Số.",
        trainers=list(trainer_by.values()), schedule=live.get("schedule", []))
    for tr in trainer_by.values():
        out(f"truc-tiep/trainer/{tr['slug']}", "trainer.html", title=f"Trainer {tr['name']}", description=tr["bio"], tr=tr)

    out("", "home.html", title=site["name"], description=site["positioning"], modules=modules, latest=latest,
        paths=paths, careers=careers, trainers=list(trainer_by.values()))
    out("thuat-ngu", "glossary.html", title="Thuật ngữ đầu tư", description="Giải thích các thuật ngữ tài chính, đầu tư.", glossary=glossary)
    out("dang-nhap", "login.html", noindex=True, title="Đăng nhập", description="Đăng nhập DSC Tài Chính Số")
    out("hoc-tap", "learning.html", noindex=True, title="Học tập của tôi", description="Tiến độ học tập",
        modules=[m for m in modules if m["articles"]], paths=paths)
    out("quyen-loi", "access.html", title="Quyền lợi theo tài khoản", description="Nội dung miễn phí và nội dung dành cho khách hàng DSC", modules=modules)

    for b in badges:
        out(f"huy-hieu/{b['id']}", "badge.html", title=f"Huy hiệu {b['name']}", description=b["desc"], b=b)
    out("huy-hieu", "badges.html", title="Huy hiệu", description="Các huy hiệu bạn có thể đạt khi học trên DSC Tài Chính Số.", all_badges=badges)

    # glossary data for popovers
    (DIST / "data").mkdir(exist_ok=True)
    (DIST / "data" / "glossary.json").write_text(
        json.dumps({g["key"]: {"term": g["term"], "def": g["def"]} for g in glossary}, ensure_ascii=False),
        encoding="utf-8",
    )

    # 404, sitemap, robots
    (DIST / "404.html").write_text(env.get_template("404.html").render(
        title="Không tìm thấy trang", canonical=f"{BASE}/404.html", noindex=True), encoding="utf-8")
    urls = "\n".join(f"  <url><loc>{SITE_URL}{p}</loc></url>" for p in pages)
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
