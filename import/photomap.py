from pathlib import Path,PurePosixPath
import json,zipfile,re,posixpath,urllib.parse,html,collections,hashlib
z=zipfile.ZipFile('cook.zip')
assert z.comment==b'060a7433067336951686c23c9c9c0cf0bc87a32b'
a={x.split('/',1)[1]:x for x in z.namelist() if x.startswith('HowToCook-master/dishes/') and not x.endswith('/')}
images={n:None for n in a if not n.endswith('.md') and '/template/' not in n}
base=Path('src/assets/photos');base.mkdir(exist_ok=True)
def clean(s):
 s=re.sub(r'!\[.*?\]\(.*?\)|<!--.*?-->|<[^>]*>','',s,flags=re.S)
 s=re.sub(r'\[([^]]+)\]\([^)]+\)',r'\1',s).replace('**','').replace(chr(96),'')
 return [html.escape(re.sub(r'^(?:[-*+#]+|\d+[.、])\s*','',x.strip()).strip()) for x in s.splitlines() if x.strip() and not x.startswith('---')]
book={}
for i,n in enumerate(images):
 b=z.read(a[n])
 name=str(i)+PurePosixPath(n).suffix.lower()
 images[n]=name
 (base/name).write_bytes(b)
for n,f in a.items():
 if not n.endswith('.md') or '/template/' in n:continue
 d=PurePosixPath(n)
 s=z.read(f).decode('utf8')
 order=[]
 for x in re.finditer(r'!\[([^\]]*)\]\(([^\n]+?)\)(?=\s*$)|<img[^>]*src="([^"]+)"',s,flags=re.M):
  raw=urllib.parse.unquote(x[2] or x[3])
  path=posixpath.normpath(posixpath.join(str(d.parent),raw))
  if path not in images:print('missing',n,raw);continue
  if any(t[0]==images[path] for t in order):continue
  parts=s[:x.start()].split('## 操作')
  at=0 if len(parts)==1 else len(clean(parts[-1].split('## 附加内容')[0]))
  order.append([images[path],at])
 if order:book[d.stem]=order
used=set(v[0] for g in book.values() for v in g)
for n,name in images.items():
 if name not in used: matches=[PurePosixPath(x).stem for x in a if x.endswith('.md') and posixpath.dirname(x)==posixpath.dirname(n)];assert len(matches)==1;book.setdefault(matches[0],[]).append([name,0]);used.add(name)
print(len(book),len(used),len(images))
Path('photo-map.json').write_text(json.dumps(images,ensure_ascii=False),'utf8')
Path('src/assets/photos.js').write_text('const photoIndex='+json.dumps(book,ensure_ascii=False)+';','utf8')


