#!/usr/bin/env python3
"""Export generated reference grids into portable PNG assets; preserve source alpha.
No repainting or background removal: this only crops grid cells, scales, and typesets
Vietnamese captions separately so the generator does not invent Vietnamese lettering.
"""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys

from PIL import Image, ImageDraw, ImageFont
import yaml

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'docs' / 'mascot' / 'reference'
OUT = ROOT / 'static' / 'img' / 'mascot'
FONT = ROOT / 'assets-build' / 'DejaVuSans-Bold.ttf'
INK = '#1d4130'


def cell(source, index, cols=4, rows=2):
    with Image.open(source) as sheet:
        w, h = sheet.size
        x, y = index % cols, index // cols
        tile = sheet.crop((round(x*w/cols), round(y*h/rows), round((x+1)*w/cols), round((y+1)*h/rows))).convert('RGBA')
    bbox = tile.getbbox()
    return tile.crop(bbox) if bbox else tile


def caption_lines(draw, text, font, width):
    result, line = [], ''
    for word in text.split():
        candidate = (line + ' ' + word).strip()
        if line and draw.textlength(candidate, font=font) > width:
            result.append(line); line = word
        else:
            line = candidate
    return result + ([line] if line else [])


def export_stickers():
    items = yaml.safe_load((ROOT/'content/mascot-stickers.yaml').read_text())
    assert len(items) == 16 and len({x['id'] for x in items}) == 16
    target = OUT / 'stickers'; target.mkdir(parents=True, exist_ok=True)
    logo = Image.open(ROOT/'static/img/logo-green.png').convert('RGBA')
    logo.thumbnail((48, 18), Image.Resampling.LANCZOS)
    for item in items:
        tile = cell(SOURCE/(item['sheet']+'.png'), item['cell'])
        tile.thumbnail((444, 388), Image.Resampling.LANCZOS)
        image = Image.new('RGBA', (512, 512))
        image.alpha_composite(tile, ((512-tile.width)//2, 8+(388-tile.height)//2))
        draw = ImageDraw.Draw(image)
        for size in range(34, 23, -1):
            font = ImageFont.truetype(str(FONT), size)
            lines = caption_lines(draw, item['caption'], font, 446)
            if len(lines) <= 2: break
        for i, line in enumerate(lines):
            draw.text((256, 405+i*42), line, font=font, anchor='mt', fill=INK, stroke_width=5, stroke_fill='#ffffff')
        image.alpha_composite(logo, (512-logo.width-20, 490-logo.height))
        image.save(target/(item['id']+'.png'), optimize=True)
    with ZipFile(target/'dsoc-khi-16-sticker.zip', 'w', ZIP_DEFLATED) as archive:
        for item in items: archive.write(target/(item['id']+'.png'), item['id']+'.png')
        archive.writestr('README.txt', '16 sticker PNG 512x512, nền trong suốt. Bản phác V2 để duyệt, chưa phải bộ vector chính thức. Chữ Việt được dàn sau, dùng DSC logo gốc. Không có mã cổ phiếu hoặc khuyến nghị mua bán.\n')
    print('Exported 16 transparent 512px sticker PNGs and ZIP.')


def export_versions():
    target = OUT/'versions'; target.mkdir(parents=True, exist_ok=True)
    names = ['dsoc-full', 'dsoc-bust', 'dsoc-head', 'dsoc-mono', 'khi-full', 'khi-bust', 'khi-head', 'khi-mono']
    for index, name in enumerate(names):
        tile = cell(SOURCE/'versions.png', index)
        tile.thumbnail((480, 480), Image.Resampling.LANCZOS)
        image = Image.new('RGBA', (512, 512)); image.alpha_composite(tile, ((512-tile.width)//2,(512-tile.height)//2))
        image.save(target/(name+'.png'), optimize=True)
        if name.endswith('head'):
            image.resize((32,32),Image.Resampling.LANCZOS).save(target/(name+'-32.png'))
    print('Exported 8 character variants and two 32px head samples.')


def export_poses():
    # 16 pose categories from section 6.2 of the plan; alternate character
    # versions remain in the full reference boards.
    standard=SOURCE/'turnaround-dsoc.png'; poses=ROOT/'docs/mascot/poses-v2.png'
    characters=ROOT/'docs/mascot/characters-v2.png'; extra=SOURCE/'poses-extra.png'
    entries=[('01-dung-chuan',standard,0,2,2),('02-vay-tay',poses,0,4,2),
      ('03-om-hat',characters,0,4,2),('04-chi-tay',poses,1,4,2),
      ('05-ghi-so',poses,2,4,2),('06-cam-dien-thoai',characters,4,4,2),
      ('07-du-canh',poses,5,4,2),('08-bat-nen-roi',extra,4,4,2),
      ('09-gong',extra,5,4,2),('10-cat-canh',extra,6,4,2),
      ('11-chia-hat',extra,0,4,2),('12-ve-bo',extra,7,4,2),
      ('13-ngu',extra,1,4,2),('14-an-mung',poses,3,4,2),
      ('15-dap-tay',extra,2,4,2),('16-giup-ban',extra,3,4,2)]
    target=OUT/'poses'; target.mkdir(parents=True,exist_ok=True)
    for name,source,index,cols,rows in entries:
        tile=cell(source,index,cols,rows);tile.thumbnail((480,480),Image.Resampling.LANCZOS)
        image=Image.new('RGBA',(512,512));image.alpha_composite(tile,((512-tile.width)//2,(512-tile.height)//2))
        image.save(target/(name+'.png'),optimize=True)
    with ZipFile(target/'dsoc-khi-16-pose.zip','w',ZIP_DEFLATED) as archive:
        for name,*_ in entries:archive.write(target/(name+'.png'),name+'.png')
        archive.writestr('README.txt','16 nhóm dáng tham chiếu theo mục 6.2; bản phác raster V2, chưa phải vector chính thức. Góc tay, hướng đuôi theo phối cảnh và phụ kiện vẫn cần designer chuẩn hoá.\n')
    print('Exported 16 pose categories and ZIP.')


if __name__=='__main__':
    options=set(sys.argv[1:] or ['stickers','versions','poses'])
    if 'stickers' in options: export_stickers()
    if 'versions' in options: export_versions()
    if 'poses' in options: export_poses()
