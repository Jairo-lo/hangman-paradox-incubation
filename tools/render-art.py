"""Render the original, procedural raster art used by the game."""
import json
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1] / "public" / "assets" / "sprites"
ROOT.mkdir(parents=True, exist_ok=True)
W, H = 1920, 1080


def gradient(top, bottom):
    image = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(image)
    for y in range(H):
        f = y / H
        d.line((0, y, W, y), tuple(round(a * (1 - f) + b * f) for a, b in zip(top, bottom)))
    return image.convert("RGBA")


def layer():
    value = Image.new("RGBA", (W, H))
    return value, ImageDraw.Draw(value)


def save(image, name):
    image.save(ROOT / f"{name}.png", optimize=True)


def facade(name, is_fracture):
    rng = random.Random({"street": 52, "building": 73, "apartment": 43}[name])
    base = ("#282632", "#15171d", "#333041", "#423b49", "#594659") if is_fracture else (
        "#35404b", "#1f272e", "#2a343a", "#3d464a", "#766f5d"
    )
    wall, dark, mid, light, lit = base
    sky = gradient((17, 12, 28), (100, 58, 116)) if is_fracture else gradient((14, 20, 29), (73, 84, 85))
    d = ImageDraw.Draw(sky)
    d.ellipse((1390, 120, 1537, 267), fill="#87728b" if is_fracture else "#777c75")
    for _ in range(180):
        x, y = rng.randrange(W), rng.randrange(440)
        d.point((x, y), fill="#87808a" if is_fracture else "#4c585f")
    save(sky, f"{name}-{'f' if is_fracture else 'n'}-0")

    skyline, d = layer()
    for x in range(-30, W, 60):
        y = rng.randrange(225, 555)
        h = rng.randrange(18, 46)
        d.rectangle((x, y, x + 68, 710), fill=dark)
        d.rectangle((x + 3, y - h, x + 40, y + 6), fill=dark)
        for a in range(x+12, x+56, 15):
            for b in range(y+22, 640, 34):
                if rng.random() > .57:
                    d.rectangle((a,b,a+4,b+7), fill=lit if rng.random() > .83 else mid)
    save(skyline, f"{name}-{'f' if is_fracture else 'n'}-1")

    front, d = layer()
    if name == "street":
        for x in range(-40, W, 320):
            y = rng.randrange(316, 495)
            d.rectangle((x, y, x + 291, 733), fill=wall)
            d.rectangle((x + 7, y + 18, x + 270, 733), fill=mid)
            d.rectangle((x - 5, y, x + 293, y + 12), fill=light)
            d.rectangle((x + 5, 622, x + 281, 729), fill=dark)
            d.rectangle((x + 23, 643, x + 254, 706), outline=light, width=4)
            d.line((x + 67, 648, x + 167, 648), fill=lit, width=2)
            for a in range(x + 30, x + 249, 76):
                for b in range(y + 51, 583, 84):
                    d.rectangle((a,b,a+54,b+59), fill=dark, outline=light, width=2)
                    d.line((a+27,b,a+27,b+59), fill=light, width=2)
                    if rng.random() > .57:
                        d.rectangle((a+4,b+5,a+24,b+54), fill=lit)
                        d.line((a+7,b+10,a+21,b+10), fill=light, width=2)
            for b in range(591, 713, 8):
                d.line((x + 6,b,x + 279,b), fill=light if b%3 else mid, width=1)
    else:
        d.rectangle((0, 225 if name == "building" else 125, W, 730), fill=wall)
        d.rectangle((0, 236, W, 260), fill=light)
        d.rectangle((0, 634, W, 729), fill=dark)
        for x in range(0, W, 160):
            d.line((x, 265, x, 631), fill=mid, width=2)
        for x in range(120, W, 480):
            d.polygon(((x,294),(x+145,294),(x+200,510),(x-55,510)), fill=mid)
            d.rectangle((x,282,x+145,290),fill=lit)
        if name == "apartment":
            for x, y in ((425,505),(960,415),(1500,570)):
                d.rounded_rectangle((x-130,y-150,x+130,690),radius=6,fill=dark,outline=light,width=9)
                d.rectangle((x-114,y-138,x+113,y+100),fill=mid)
                for j in range(5):
                    d.line((x-113,y-95+j*32,x+113,y-95+j*32),fill=wall,width=5)
                d.line((x,y-140,x,686),fill=light,width=5)
    for _ in range(6800):
        x, y = rng.randrange(W), rng.randrange(280, 731)
        if front.getpixel((x,y))[3]:
            d.point((x,y),fill=wall if rng.random() > .5 else mid)
    save(front, f"{name}-{'f' if is_fracture else 'n'}-2")

    ground, d = layer()
    d.rectangle((0, 720, W, H), fill=dark)
    d.rectangle((0, 720, W, 839), fill=mid)
    d.rectangle((0, 960, W, H), fill=mid)
    for y in (720, 817, 840, 960, 976):
        d.rectangle((0, y, W, y+2), fill=light)
    for x in range(0, W, 128):
        for y in (772, 1007):
            d.line((x, y-30, x-8, y+43), fill=wall, width=2)
        d.rectangle((x,898,x+33,901),fill=light)
    for _ in range(8400):
        x, y = rng.randrange(W), rng.randrange(721,H)
        d.point((x, y), fill=mid if rng.random() < .56 else wall)
    save(ground, f"{name}-{'f' if is_fracture else 'n'}-3")


for area in ("street", "building", "apartment"):
    for fracture in (False, True):
        facade(area, fracture)


def person(draw, px, py, width, height, role, frame=0, stride=0):
    def poly(points, color):
        draw.polygon([(px+int(x*width),py+int(y*height)) for x,y in points],fill=color)

    cloth, seam, skin, hair = {
        "player": ("#394c48", "#718171", "#ba8d72", "#252626"),
        "pedestrian": ("#4e555b", "#777371", "#aa8d83", "#38353b"),
        "white": ("#252037", "#5b4573", "#332640", "#120e1e"),
        "red": ("#32192d", "#733552", "#432a4c", "#180d1c"),
        "police": ("#273e53", "#557584", "#91786e", "#1f2d3a"),
        "shadow": ("#211327", "#664389", "#30163c", "#100916"),
    }[role]
    motion = math.sin(frame*math.pi/2)
    leg = stride * motion * .13
    idle = 0.015 * math.sin(frame*math.pi/2)
    eyes = "#ffffff" if role == "white" else "#ff1e1e" if role in ("red", "shadow") else "#302b2a"

    poly(((.34,.53),(.49,.57),(.53,.85),(.46+leg,.97),(.31+leg,.97),(.36,.81)),"#161b23")
    poly(((.52,.55),(.65,.53),(.65,.79),(.69-leg,.95),(.57-leg,.98),(.50,.79)),seam)
    poly(((.48,.57),(.61,.55),(.62,.76),(.67-leg,.95),(.56-leg,.95),(.49,.80)),"#242b33")
    poly(((.34,.32+idle),(.65,.32+idle),(.71,.49),(.65,.64),(.41,.67),(.31,.54)),cloth)
    poly(((.63,.33+idle),(.68,.35),(.63,.50),(.63,.63),(.58,.62),(.59,.41)),seam)
    poly(((.49,.34),(.53,.41),(.57,.36),(.54,.62),(.52,.63)),"#151820")
    poly(((.29,.34),(.39,.38),(.35+leg,.56),(.44+leg,.61),(.33+leg,.65),(.24+leg,.56)),cloth)
    poly(((.63,.34),(.71,.37),(.78-leg,.52),(.76-leg,.61),(.68-leg,.61),(.71-leg,.53)),cloth)
    poly(((.70-leg,.55),(.77-leg,.56),(.77-leg,.62),(.71-leg,.63)),skin)
    top = .07+idle
    poly(((.35,top+.06),(.42,top),(.60,top),(.68,top+.05),(.70,top+.15),(.63,top+.24),(.48,top+.26),(.38,top+.19)),skin)
    poly(((.35,top+.11),(.34,top+.04),(.42,top-.02),(.62,top-.02),(.70,top+.06),(.63,top+.09),(.48,top+.10),(.43,top+.17),(.37,top+.15)),hair)
    for a in (.49, .60):
        rect=(px+int(a*width),py+int((top+.12)*height),px+int((a+.047)*width),py+int((top+.15)*height))
        draw.rectangle(rect,fill=eyes)
    if role in ("police","shadow"):
        poly(((.34,.14),(.35,.07),(.43,.03),(.63,.03),(.67,.11),(.73,.14)),cloth)
        poly(((.43,.42),(.47,.40),(.49,.45),(.47,.49),(.43,.47)),seam)
    if role in ("red", "shadow"):
        poly(((.30,.43),(.15,.58),(.11,.60),(.18,.49),(.31,.31)),cloth)
        poly(((.68,.34),(.85,.53),(.89,.61),(.82,.58),(.69,.44)),cloth)


sheet = Image.new("RGBA",(2048,1024))
frames = {}
for row, (name, role, count, speed) in enumerate((
    ("idle","player",4,0), ("walk_forward","player",4,1), ("walk_backward","player",4,-1),
    ("run","player",4,1.45), ("switch_lane","player",4,.65),
)):
    for j in range(count):
        x,y=j*128,row*192
        person(ImageDraw.Draw(sheet),x,y,128,190,role,j,speed)
        frames[f"{name}-{j}"]={"frame":{"x":x,"y":y,"w":128,"h":192}}
for row,(name,count) in enumerate((("attack_melee",4),("throw_stone",4),("hurt",4),("death",4))):
    for j in range(count):
        cell=Image.new("RGBA",(128,192))
        detail=ImageDraw.Draw(cell)
        person(detail,0,0,128,185,"player",j,1)
        if name in ("attack_melee","throw_stone") and j in (1,2):
            detail.arc((38,40,126,145),265,80,fill="#d6d9c9",width=5)
        if name in ("hurt","death"):
            cell=cell.rotate((-10 if name=="hurt" else -24) * j, Image.Resampling.BICUBIC)
        x,y=(4+j)*128,row*192
        sheet.alpha_composite(cell,(x,y))
        frames[f"{name}-{j}"]={"frame":{"x":x,"y":y,"w":128,"h":192}}
for i,role in enumerate(("pedestrian","white","red","police","shadow")):
    large=role in ("police","shadow")
    w,h=(144,208) if large else (128,192)
    for j in range(4):
        x,y=1024 + i%2 * 512 + j*w,i//2 * 240
        if large:
            x,y=1024+j*w, 720 if i==3 else 480
        person(ImageDraw.Draw(sheet),x,y,w,h,role,j,1)
        frames[f"{role}-{j}"]={"frame":{"x":x,"y":y,"w":w,"h":h}}
save(sheet,"characters")
(ROOT/"characters.json").write_text(json.dumps({"frames":frames,"meta":{"image":"characters.png","size":{"w":2048,"h":1024},"scale":"1"}}),encoding="utf-8")

for name in ("bottle","branch","stone","axe","pistol","calmer","reticle","health","stamina","instability"):
    icon=Image.new("RGBA",(64,64))
    d=ImageDraw.Draw(icon)
    fill="#d7e1db"
    if name=="reticle":
        d.ellipse((12,12,52,52),outline=fill,width=3)
        for line in ((0,32,22,32),(42,32,63,32),(32,0,32,22),(32,42,32,63)):
            d.line(line,fill=fill,width=3)
    elif name=="calmer" or name=="bottle":
        d.rounded_rectangle((17,18,47,55),radius=8,fill="#66b9ac" if name=="calmer" else "#b78753",outline=fill,width=2)
        d.rectangle((23,8,40,21),fill=fill)
        d.rectangle((23,30,40,40),fill=fill)
    elif name=="branch":
        d.line((13,52,52,11),fill="#ac7c55",width=9)
        d.line((34,30,34,11),fill="#ac7c55",width=6)
    elif name=="stone":
        d.polygon(((7,39),(17,18),(41,12),(56,23),(58,43),(32,54),(13,49)),fill="#778492",outline=fill,width=2)
    elif name=="axe":
        d.line((16,53,45,16),fill="#a17d64",width=8)
        d.polygon(((42,8),(59,23),(45,36),(26,24),(29,12)),fill="#a64d59",outline=fill,width=2)
    elif name=="pistol":
        d.polygon(((12,13),(58,13),(58,26),(33,29),(27,50),(12,50),(18,28),(12,28)),fill="#727b83",outline=fill,width=2)
    else:
        d.rounded_rectangle((9,9,55,55),radius=12,outline=fill,width=2)
        d.line((15,32,26,32,30,22,36,41,41,32,49,32),fill=fill,width=3)
    save(icon,name)

pet=Image.new("RGBA",(256,256))
d=ImageDraw.Draw(pet)
d.ellipse((13,155,239,235),fill="#100f14")
d.ellipse((22,94,235,222),fill="#73604e",outline="#aa9077",width=4)
d.ellipse((94,68,224,198),fill="#b09071",outline="#d6b49a",width=4)
d.ellipse((111,58,146,96),fill="#7c6059",outline="#d5a293",width=4)
d.polygon(((171,80),(188,93),(182,131),(224,161),(211,199),(185,203),(163,164),(174,141)),fill="#e9d7b8")
d.ellipse((144,118,165,143),fill="#222028")
d.ellipse((149,120,155,126),fill="#fff6e9")
d.ellipse((214,153,232,165),fill="#967467")
d.line((217,174,228,176),fill="#55413b",width=3)
save(pet,"cuy")

# Original cover composition. Cropped close on the silhouette, with open space for the title.
cover=Image.open(ROOT/"street-n-0.png").convert("RGBA")
for i in (1,2,3):
    cover.alpha_composite(Image.open(ROOT/f"street-n-{i}.png"))
light, d=layer()
d.polygon(((1448,289),(1504,289),(1788,1035),(1050,1035)),fill=(235,201,128,70))
cover.alpha_composite(light.filter(ImageFilter.GaussianBlur(53)))
d=ImageDraw.Draw(cover)
d.line((1620,870,1620,305,1525,275,1464,281),fill="#172327",width=20)
d.ellipse((1439,275,1503,301),fill="#ebcf98")
figure, draw=layer()
person(draw,1140,443,350,495,"player",1,.5)
cover.alpha_composite(figure)
atmos, d=layer()
rng=random.Random(71)
for x in range(W):
    a=max(0,round(218 * (1-x/1320)))
    d.line((x,0,x,H),fill=(7,11,17,a))
for _ in range(240):
    x,y=rng.randrange(W),rng.randrange(H)
    d.line((x,y,x-12,y+35),fill=(170,196,206,rng.randrange(15,55)),width=1)
cover.alpha_composite(atmos)
save(cover.convert("RGB"),"cover")
