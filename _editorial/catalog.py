from pathlib import Path
from bs4 import BeautifulSoup
from urllib.parse import urljoin
from PIL import Image
import json, re
from xml.etree import ElementTree

root=Path(__file__).resolve().parents[1]
chapters=sorted(root.glob('*.index.html'))+[root/'space/index.html']
records=[]
def words(node):
    title=node.get_text(' ',strip=True)
    return [title,node.get('data-en', title)]
for chapter in chapters:
    html=BeautifulSoup(chapter.read_text(encoding='utf-8'),'html.parser')
    topic=words(html.select_one('main.reader h1'))
    for article in html.select('article.entry[id]'):
        slug=Path(article.select_one('a.permalink')['href']).stem
        detail=BeautifulSoup((root/'read'/(slug+'.html')).read_text(encoding='utf-8'),'html.parser')
        paragraphs=detail.select('article.entry > p')
        title=words(detail.select_one('article.entry h1'))
        assert paragraphs and re.fullmatch(r'[a-z]+(?:-[a-z]+)+',slug),slug
        records.append(dict(id=slug,chapter=chapter.relative_to(root).as_posix(),topic=topic,title=title,body=[words(node) for node in paragraphs]))
assert len(set(record['id'] for record in records))==len(list((root/'read').glob('*.html')))==len(records)
(root/'assets/library.json').write_text(json.dumps(records,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
base='https://'+(root/'CNAME').read_text().strip()+'/'
paths=['','about.html','chat.html','game.html','web.html']+[item.relative_to(root).as_posix() for item in chapters]+['read/'+record['id']+'.html' for record in records]
sitemap=ElementTree.Element('urlset',xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
for path in paths:
    ElementTree.SubElement(ElementTree.SubElement(sitemap,'url'),'loc').text=urljoin(base,path)
ElementTree.indent(sitemap)
ElementTree.ElementTree(sitemap).write(root/'sitemap.xml',encoding='utf-8',xml_declaration=True)
with Image.open(root/'space.png') as sky:
    sky.save(root/'assets/sky.webp',quality=84,method=6)
print('Articles:',len(records),'indexed URLs:',len(paths),'hero bytes:',(root/'assets/sky.webp').stat().st_size,'library:',(root/'assets/library.json').stat().st_size)
