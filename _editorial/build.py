from pathlib import Path
from html import escape
from urllib.parse import urljoin, urlsplit
import math
import os
import re
import textwrap
from datetime import date
from bs4 import BeautifulSoup
from PIL import Image, ImageDraw, ImageFont
from arabic_reshaper import reshape
from bidi.algorithm import get_display

ROOT = Path(__file__).resolve().parents[1]
EDIT = ROOT / "_editorial"
DOMAIN = "https://" + (ROOT / "CNAME").read_text().strip()
READ = ROOT / "read"
CARDS = ROOT / "assets" / "cards"
COLORS = {"space":"#93badf","geology":"#d8ad8c","nature":"#92ce8e","oceans":"#7bc9db",
          "supernatural":"#b5a1df","backrooms":"#d2c487","physics":"#86c6dc","history":"#d6b274"}
SOURCES = {}
for line in (EDIT / "sources.tsv").read_text("utf-8").splitlines():
    scope, fa, en, url = line.split("\t")
    section, ids = scope.split("/")
    for ident in ids.split():
        SOURCES[section, ident] = (fa, en, url)


def tr(fa, en, tag="span"):
    return f'<{tag} data-en="{escape(en)}">{escape(fa)}</{tag}>'


def font(size):
    paths = [os.environ.get("TEAX_CARD_FONT"), "C:/Windows/Fonts/tahoma.ttf",
             "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    return ImageFont.truetype(next(path for path in paths if path and Path(path).is_file()), size,
                              layout_engine=ImageFont.Layout.BASIC)


def card(key, chapter, label, title, en):
    file = CARDS / (key + ".png")
    image = Image.new("RGB", (1200, 630), "#102628")
    art = ImageDraw.Draw(image)
    tone = COLORS.get(chapter,"#92cfb9")
    art.rounded_rectangle((32,32,1168,598),radius=20,outline="#41615f",width=2)
    for pos in range(58,330,27):
        for row in range(125,490,27):
            art.ellipse((pos,row,pos+2,row+2),fill="#496767")
    if chapter == "history":
        for radius in (110,85,63,40):
            points=[(178+math.cos(step*math.pi/8)*radius*(.77 if step%2 else 1),
                     305+math.sin(step*math.pi/8)*radius*(.77 if step%2 else 1)) for step in range(16)]
            art.line(points+[points[0]],fill=tone,width=3)
    elif chapter == "math":
        art.ellipse((108,220,255,367),outline=tone,width=3)
        art.line([(offset,355-(offset-181)**2//45) for offset in range(101,262)],fill=tone,width=4)
        art.line((72,376,292,376),fill=tone,width=2)
    elif key == "physics-pendulum":
        art.line((70,192,286,192),fill=tone,width=6)
        art.arc((40,48,325,360),40,140,fill=tone,width=2)
        art.line((179,192,245,327),fill=tone,width=4)
        art.ellipse((230,312,260,342),fill=tone)
    elif chapter in ("physics","oceans"):
        for row in (265,304,343):
            art.line([(pos,row+23*math.sin(pos/29)) for pos in range(66,299)],fill=tone,width=3)
    else:
        for step in range(4):
            art.arc((58+step*18,195+step*18,299-step*18,434-step*18),-65,260,fill=tone,width=3)
        art.ellipse((152,288,197,333),outline=tone,width=4)
    visual = lambda value: get_display(reshape(value),base_dir="R")
    art.text((64,66),"TEAX  /  FIELD GUIDE",fill=tone,font=font(26))
    art.text((1127,76),visual(label),fill=tone,font=font(31),anchor="ra")
    size=65
    while size > 30:
        face=font(size)
        lines=[""]
        for word in title.split():
            candidate=(lines[-1]+" "+word).strip()
            if lines[-1] and art.textlength(visual(candidate),font=face)>750: lines.append(word)
            else: lines[-1]=candidate
        if len(lines)<=3:break
        size-=3
    for index,line in enumerate(lines):
        art.text((1127,300+(index-(len(lines)-1)/2)*(size+21)),visual(line),font=face,anchor="rm",fill="#f8f3df")
    art.line((65,505,1135,505),fill="#506765",width=2)
    art.text((66,535),en,font=font(24),fill="#cedbd4")
    image.save(file,optimize=True)


def meta(title, desc, path, key, kind="article"):
    fields={"og:type":kind,"og:title":title,"og:description":desc,"og:url":DOMAIN+"/"+path,
            "og:site_name":"تیکس","og:locale":"fa_IR","og:image":DOMAIN+"/assets/cards/"+key+".png",
            "og:image:type":"image/png","og:image:width":"1200","og:image:height":"630","og:image:alt":title}
    return "\n".join(f'<meta property="{name}" content="{escape(value)}">' for name,value in fields.items()) + (
        f'\n<meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="{escape(DOMAIN+"/"+path)}">')


def block(value):
    return "<!--teax-reader-->"+value+"<!--/teax-reader-->"


def latest_cards(source):
    rows=[line.split("\t") for line in (EDIT/"updates.tsv").read_text("utf-8").splitlines() if line.strip()]
    result=[]
    for stamp, fa_date, en_date, slug, fa, en, summary, description in sorted(rows,key=lambda row:date.fromisoformat(row[0]),reverse=True)[:3]:
        if not re.fullmatch(r"[a-z]+(?:-[a-z]+)+",slug) or not (READ/(slug+".html")).is_file():
            raise ValueError("Unknown featured article: "+slug)
        result.append(f'<article class="news-card"><time datetime="{stamp}" data-en="{escape(en_date)}">{escape(fa_date)}</time><h3><a href="read/{slug}.html" data-en="{escape(en)}">{escape(fa)}</a></h3><p data-en="{escape(description)}">{escape(summary)}</p></article>')
    return re.sub(r"(?<=<!--teax-news-->).*?(?=<!--/teax-news-->)",lambda _: "\n"+"\n".join(result)+"\n",source,flags=re.S)


def build(file):
    original=file.read_text("utf-8")
    source=re.sub(r'<!--teax-reader-->.*?<!--/teax-reader-->','',original,flags=re.S)
    doc=BeautifulSoup(source,"html.parser")
    path=file.relative_to(ROOT).as_posix()
    prefix="../" if "/" in path else ""
    slug="space" if prefix else file.name.split(".")[0].lower()
    chapter=doc.select_one(".chapter h1") or doc.h1
    label=chapter.get_text(" ",strip=True)
    name=chapter.get("data-en","Teax Field Guide")
    desc=doc.select_one('meta[name=description]')["content"]
    assets=f'<link rel="stylesheet" href="{prefix}assets/reader.css"><script defer src="{prefix}assets/reader.js"></script>'
    card(slug,slug,label if slug!="index" else "دانش‌نامهٔ تیکس",label,name)
    source=source.replace("</head>",block(meta(label,desc,path if path!="index.html" else "",slug,"website") + (assets if slug!="index" else ""))+"</head>",1)
    if slug=="index":
        write(file,latest_cards(source))
        return
    nav=[]
    ids=[item["id"] for item in doc.select("article[id]")]
    def article(match):
        raw=match.group()
        body=BeautifulSoup(raw,"html.parser").article
        ident=body["id"]
        title=body.h2.get_text(" ",strip=True)
        en=body.h2["data-en"]
        key=slug+"-"+ident
        share="read/"+key+".html"
        nav.append(f'<li><a href="#{ident}" data-en="{escape(en)}">{escape(title)}</a></li>')
        record=SOURCES.get((slug,ident))
        if not record:
            primary=body.select_one('a[href^="https://"]')
            if not primary:raise ValueError("Missing source: "+key)
            record=(primary.get_text(" ",strip=True),primary.get("data-en",primary.get_text(strip=True)),primary["href"])
        fa,eng,url=record
        ref=tr(fa,eng) if url=="-" else f'<a href="{escape(url)}">{tr(fa,eng)}</a>'
        tools='<footer class="article-tools"><details><summary>'+tr("منابع و توضیحات","Sources and notes")+'</summary>'+ref+'</details>'
        index=ids.index(ident)
        next_id=ids[index+1] if index+1<len(ids) else None
        following=tr("مقالهٔ بعدی","Next article")
        chapter_next=f'<a class="entry-next" href="#{next_id}">{following}</a>' if next_id else ""
        solo_next=f'<a class="entry-next" href="{slug}-{next_id}.html">{following}</a>' if next_id else ""
        link=f'<a class="permalink" href="{prefix}{share}">'+tr("پیوند مستقل مقاله","Article link")+'</a>'
        snippet=textwrap.shorten(body.p.get_text(" ",strip=True),width=154,placeholder="…")
        card(key,slug,label,title,en)
        for anchor in body.select("[href], [src]"):
            for attr in ("href","src"):
                target=anchor.get(attr)
                if not target or urlsplit(target).scheme or target.startswith("//"):continue
                absolute=urljoin("/"+path,target)
                anchor[attr]="../"+absolute.lstrip("/")
        body.h2.name="h1"
        solo_link=f'<a class="permalink" href="{key}.html">'+tr("پیوند مستقل مقاله","Article link")+'</a>'
        standalone=str(body).replace("</article>",tools+solo_link+solo_next+"</footer></article>")
        shell=f'''<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title data-en="{escape(en)} | Teax">{escape(title)} | تیکس</title><meta name="description" content="{escape(snippet)}">{meta(title,snippet,share,key)}
<link rel="icon" href="../assets/mark.svg"><link rel="stylesheet" href="../assets/site.css"><link rel="stylesheet" href="../assets/reader.css"><script defer src="../assets/site.js"></script><script defer src="../assets/reader.js"></script></head>
<body><header class="mast"><div class="wrap bar"><a class="brand" href="../index.html" dir="ltr">TEAX AI</a><div data-profile-settings></div></div></header>
<main class="wrap reader solo {"mystery" if slug=="supernatural" else slug}"><nav class="crumb"><a href="../{path}#{ident}">{tr("بازگشت به بخش: "+label,"Back to chapter: "+name)}</a></nav>{standalone}</main></body></html>'''
        write(READ/(key+".html"),shell)
        return raw.replace("</article>",block(tools+link+chapter_next+"</footer>")+"</article>")
    source=re.sub(r'<article\b[^>]*>.*?</article>',article,source,flags=re.S)
    mobile='<nav class="mobile-reader" aria-label="راهنمای خواندن" data-en-aria-label="Reading guide"><details><summary>'+tr("فهرست","Contents")+' · <span class="current-article"></span></summary><ol>'+''.join(nav)+'</ol></details></nav>'
    timeline=(EDIT/"timeline.html").read_text("utf-8") if slug=="history" else ""
    if timeline:
        for item in ("tablets","persepolis","rosetta","silk","shushtar"):
            marker=f'<a class="text-link" href="#{item}"'
            illustration=f'<svg class="era-object" aria-hidden="true" viewBox="0 0 180 92"><use href="assets/timeline-objects.svg#{item}"></use></svg>'
            timeline=timeline.replace(marker,illustration+marker)
    marker='<div class="reading-grid">'
    if marker not in source: raise ValueError(path)
    source=source.replace(marker,block(timeline+mobile)+marker,1)
    write(file,source)


def write(path,text):
    data=text.encode("utf-8")
    if not path.exists() or path.read_bytes()!=data:path.write_bytes(data)


if __name__=="__main__":
    READ.mkdir(exist_ok=True)
    CARDS.mkdir(exist_ok=True)
    for path in [*sorted(ROOT.glob("*.index.html")),ROOT/"space/index.html",ROOT/"index.html"]:
        build(path)
