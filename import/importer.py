from pathlib import Path
import re,json,html
root=Path('cookbook/dishes')
def clean(s):
 s=re.sub(r'!\[.*?\]\(.*?\)|<!--.*?-->|<[^>]*>', '',s,flags=re.S)
 s=re.sub(r'\[([^]]+)\]\([^)]+\)',r'\1',s).replace('**','').replace(chr(96),'')
 return [html.escape(re.sub(r'^(?:[-*+#]+|\d+[.、])\s*','',x.strip()).strip()) for x in s.splitlines() if x.strip() and not x.startswith('---')]
def parse(p):
 intro,raw,amount,steps,extra=re.split(r'^## (?:必备原料和工具|计算|操作|附加内容)\s*$',p.read_text('utf-8'),flags=re.M)
 items=clean(raw)
 title=p.stem
 level=intro.count('★')
 return dict(name=title,folder=p.relative_to(root).parts[0],level=level,raw=items,amount=clean(amount),steps=clean(steps),extra=clean(extra))
data=[parse(p) for p in sorted(root.rglob('*.md'),key=lambda p:p.as_posix()) if 'template' not in p.parts]
Path('data.json').write_text(json.dumps(data,ensure_ascii=False),'utf8')
for i,d in enumerate(data):
 if not d['raw'] or not d['steps'] or len(d['raw'])>23:print(i,d['name'],len(d['raw']),len(d['steps']))
print(len(data),sum(len(d['raw']) for d in data))

