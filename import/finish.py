from compile import *
skip=set('带皮 密封袋 笊篱一个 注 后者价格略贵 厨房用夹 面包机 定时器 秒表 圆碟子 轻食机 用于开水去皮 避免损伤涂层 红亮 必须水油炒 火候过了发苦 不够发甜 蘸料碟 一个容量在 面包本体 大约 克数称 压汁器 研杵 凉白开 遇水发光冰块 手动压汁器 克称 量酒器 雪克瓶 捣药罐 带脚 小斧头 原则 馅料 炭火或燃气 汤匙 小料 姜各 蒜臼 &gt 粉碎机 必须材料 擦丝器 煲汤盅 所需原料 布 ③布 ⑤刮板 ⑦喷壶 亮丽 有光泽 没有安全问题 使用时要注意 如面筋等 直径 披萨石 菜类材料 蒸篦子 一般是 需带笼屉 从螺蛳 其中应该包含 一包 价格 两个塑料簸箕 可额外添加的材料 但口感也更佳！ 可根据口味选择增加 用于翻炒和按压西红柿 不加水融化会很慢 港式奶茶过滤袋 其余配菜例如马蹄 这里是意大利直面的标准 以上配料洗净备用 由于腊八粥的配方多样 烘焙是独立的美食制作门类 防止量取的原料偏少 因此可能受热不均 用于烤制脆皮和防粘 ⑨面板或硅胶垫 防止污染面团和其地方 使成品更加光鲜 使烤制的成品难以脱模 在吸水后会形成网格状结构 冷藏保质期可达到两周 而且送河粉炒料！ 出于家常菜考虑 不会影响到口味 需要分多次制作 分蛋器'.split())
aliases.update(dict(香菜一颗='香菜',鱼头一个='鱼头',新鲜鸡蛋='鸡蛋',生姜末='生姜',两片姜片='生姜',生姜片='生姜',八角三小片='八角',蒜片='大蒜',蒜蓉='大蒜',西红柿一个='番茄',耗油='蚝油',盐巴='盐',新鲜鸡翅中='鸡中翅',西蓝花='西兰花',小葱花='小葱',可口可乐='可乐',未过期的一袋速冻水饺='速冻水饺',未过期的一袋速冻馄饨='速冻馄饨'))
for d in data:
 a={}
 for key,v in d['shopping'].items():
  k=key.replace('[可选]','').replace('*','').split('(')[0].strip()
  if k in skip or not k or '?' in k:continue
  a[aliases.get(k,k)]=v
 if d['name']=='可乐鸡翅':a={'鸡中翅':'10～12只','可乐':'500ml','糖':'10克','生抽':'15克','老抽':'3克','盐':'2克','生姜':'2片','料酒':'20毫升','小葱':'','食用油':''}
 if d['name']=='杨枝甘露':a={'奇亚籽':'24g','牛奶':'50ml','冰块':'2小块','芒果':'1粒','葡萄柚':'1/2粒','椰奶':'150ml'}
 if d['name']=='螺蛳粉':a={'袋装螺蛳粉':'1包'}
 if d['name']=='基础牛奶面包':a={'高筋面粉':'','牛奶':'','鸡蛋':'','糖':'','盐':'','干酵母':'','黄油或玉米油':''}
 if d['name']=='炒青菜':a.update({'盐':'','食用油':''})
 if not a:print(d['name'],d['raw'])
 d['per']=[]
 one=any(re.search(r'一份(?:正好)?够1个?人(?:吃|食用)',t.replace(' ','')) for t in d['amount'])
 for row in d['amount']:
  line=row.replace(' ','').replace(chr(92),'').replace('（可选，','（')
  line=re.sub('（约[^）]+）','',line)
  label=r'([\u4e00-\u9fa5]{1,10}?)(?:的?(?:用量为|数量|量|用量|的用量))?'
  m=re.match('^'+label+r'[:：=]?('+amt+r')/人',line)
  personal=bool(m)
  m=m or re.fullmatch(label+r'[（=：:]?份数[*×]('+amt+r')(?:[）。]|（.*)?',line) or re.fullmatch(label+r'[=：:]?('+amt+r')[*×]份数[。]?',line)
  if m:n,v=m.groups()
  else:
   m=re.fullmatch('('+amt+')'+label+r'[*×]份数[。]?',line)
   if not m:continue
   v,n=m.groups()
  n=aliases.get(n,n)
  if n in ('水','饮用水','清水','热水'):continue
  if n not in a and n not in '糖 盐 食用油 大蒜 生姜 生抽 老抽 鸡蛋 胡椒粉 酱油 小葱'.split():continue
  a[n]=v
  if personal or one:d['per'].append(n)


 d['shopping']=a
assert len(data)==374 and all(d['shopping'] and d['steps'] for d in data)
print('quantities',sum(bool(v) for d in data for v in d['shopping'].values()))
Path('src/assets/library.js').write_text('const library = '+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')+'\n','utf8')



