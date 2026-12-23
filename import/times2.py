from pathlib import Path
import re,json
a={}
for p in Path('cookbook/dishes').rglob('*.md'):
 if 'template' in p.parts:continue
 s=p.read_text('utf8').split('## 必备')[0]
 s=re.sub(r'!\[.*?\]\(.*?\)','',s)
 k=int(re.search('预估卡路里： *([0-9]+)',s)[1])
 t=re.findall(r'(\d+(?:\.\d+)?)\s*个?\s*(小时|分钟|天|秒)',s)
 if len(t)!=1 or re.search(r'半|过夜|提前|隔夜|浸泡|腌制|冷藏',s):
  print(p.stem, re.sub(r'\s','',s.split('预估烹饪')[0])[-35:])
 a[p.stem]=[k,t]
Path('stats2.json').write_text(json.dumps(a,ensure_ascii=False),'utf8')
