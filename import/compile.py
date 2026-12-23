from importer import *
aliases={'西红柿':'番茄','食用盐':'盐','食盐':'盐','精盐':'盐','细盐':'盐','白糖':'糖','白砂糖':'糖','白砂':'糖','生抽酱油':'生抽','鸡翅中':'鸡中翅','蒜':'大蒜','蒜头':'大蒜','蒜瓣':'大蒜','大蒜头':'大蒜','蒜末':'大蒜','蒜泥':'大蒜','姜':'生姜','姜片':'生姜','姜末':'生姜','姜丝':'生姜','小米椒':'小米辣','香葱':'小葱','葱花':'小葱','油':'食用油','植物油':'食用油','生粉':'淀粉','芝麻油':'香油','猪肉馅':'猪肉末','胡箩卜':'胡萝卜','内脂豆腐':'内酯豆腐','鸡蛋🥚':'鸡蛋'}
tools=r'锅(?!底|巴|料|肉)|烤箱|微波炉|杯(?!子蛋糕)|刀|盘|模具|碗|勺|容器|筷|铲|搅拌|夹子|打蛋器|冰箱|纸|手套|烘焙机|烤架|筛|量具|滤网|工具|榨汁机|刷子|签子|烤炉|竹签|保鲜|蒸笼|盆|灶|锡箔|捣碎|剪|漏斗|刨|蒸箱|烤箱|绳子|砧板|擀面杖|破壁机|烤箱|烤网|电饼铛|秤|温度计|磨具|纱布|餐具|调理机|料理机|饭煲|打火机|牙签|冰格|吸管|滤勺|烤箱|蒸架|玻璃瓶'
unit=r'(?:毫升|千克|公斤|[kK]?[gG]|克|[mM][lL]|斤|两|只|颗|粒|个|条|枚|片|根|瓣|袋|盒|勺|块|瓶|罐|升|包|把|张|支|棵|段|克|朵|汤匙|茶匙|小勺|大勺|滴)'
amt=r'\d+(?:[./]\d+)?(?:\s*[-~至～]\s*\d+(?:\.\d+)?)?\s*'+unit
def extract(d):
 result={}
 for text in d['raw']:
  text=re.sub(r'（[^）]*）|\([^)]*\)','',text).strip()
  text=re.sub(r'^(?:必备|可选|主料|调味料?|调料|辅料|配料|原料|配菜|食材|香料|配料表|蔬菜类|酱料|主食材|配料类|工具|肉类)\s*[:：]','',text)
  for a in re.split('[、，,；;＋+]',text):
   a=re.sub('^'+amt,'',a.strip()).strip()
   a=re.split(r'[:：=。—]|\s*\d',a)[0].strip(' -，')
   if not a or len(a)>12 or re.search(tools,a) or re.search('食材|工具|可选原料|配料$|调料$|辅料$|主料$|配菜$|^原料|^注意|^例如|推荐|最好|即可|建议|可以|必备|^适量|^选用|^主菜|备选|^适当|^操作|^调味料|^调味品|^选配|^(热|清|纯净|温|凉|冷|饮用|开|冰|沸|常温|自来|凉白开|矿泉|冷开|凉开|白开)?水$|^可选|^少许|^少量|^如果|^备用|^其他|^或者|^主要|^也可|^调味|^比如|^若|^准备|^佐料|^最好|^用来',a):continue
   n=aliases.get(a,a)
   if n not in result:result[n]=''
   for row in d['amount']:
    line=row.replace(' ','')
    m=re.fullmatch(re.escape(a)+r'[：:=约]*('+amt+r')(?:[（(].*|[，,。].*)?',line) or re.fullmatch('('+amt+')'+re.escape(a),line)
    if m:result[n]=m[1];break
 for row in d['amount']:
  m=re.fullmatch(r'([\u4e00-\u9fa5]{1,7})[：:=]?('+amt+r')',row.replace(' ',''))
  if not m:continue
  a=m[1];n=aliases.get(a,a)
  if a not in '老抽 生抽 盐 食盐 酱油 白糖 糖 生姜 大蒜 小葱 鸡蛋 食用油 料酒 香醋 蚝油 淀粉 黄油 食用盐 香油 辣椒粉 胡椒粉 葱花'.split():continue
  if n not in result:result[n]=m[2]
 return result
for i,d in enumerate(data):
 d['shopping']=extract(d)
 if len(d['shopping'])<=1:print(i,d['name'],d['shopping'])
Path('temp.json').write_text(json.dumps(data,ensure_ascii=False),'utf8')

