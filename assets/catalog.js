// 保留第一版菜品与库存编号，重名的原谱附在家常版下方。
cats.荤菜.push('羊肉','其他水产','其他荤菜')
cats.素菜.push('菌菇','其他素菜')
cats.汤羹.push('清汤','粥品')
cats.更多=['主食','早餐','甜品','饮品','调料','半成品']
groups.push('主食及其他','用量待核对')
const extraCats={staple:'主食',breakfast:'早餐',dessert:'甜品',drink:'饮品',condiment:'调料','semi-finished':'半成品'}
const merged={宫保鸡丁:0,西红柿炒鸡蛋:1,清蒸鲈鱼:2,啤酒鸭:5,凉拌黄瓜:9,酸辣土豆丝:10,玉米排骨汤:12,西红柿鸡蛋汤:13,紫菜蛋花汤:14}
function classify(r){
 let n=r.name,f=r.folder,a=Object.keys(r.shopping).join(' ')
 if(extraCats[f])return [extraCats[f],{staple:11,breakfast:12,dessert:13,drink:14,condiment:15,'semi-finished':11}[f]]
 if(f==='soup'||n.includes('汤羹'))return [/粥/.test(n)?'粥品':/蛋花|鸡蛋/.test(n)?'蛋花汤':/排骨|肉|鱼|鸡|乳鸽/.test(n)?'肉汤':'清汤',10]
 if(f==='aquatic'||/鱼|鱔|虾|田螺/.test(n)&&!n.includes('鱼香'))return /虾/.test(n)?['虾类',3]:/鱼|鱔|鳝/.test(n)?['鱼肉',2]:['其他水产',3]
 if(f==='meat_dish'||/五花肉|肉末|火腿|猪肉|肉沫|腊肠|午餐肉/.test(a)){
  if(/鸡|全翅/.test(n.replace('鸡蛋','')))return ['鸡肉',0]
  if(/鸭/.test(n))return ['鸭肉',1]
  if(/牛(?!蛙)/.test(n))return ['牛肉',5]
  if(/羊/.test(n))return ['羊肉',5]
  if(/排骨|肘子|猪|肉|里脊|腊肠|蹄花/.test(n)&&!n.includes('兔')||/猪肉|五花肉|肉末|肉沫|猪里脊|排骨/.test(a))return ['猪肉',4]
  if(/鸡肉|鸡腿|鸡胸/.test(a))return ['鸡肉',0]
  return ['其他荤菜',4]
 }
 if(/豆腐/.test(n))return ['豆制品',8]
 if(/蛋/.test(n))return ['蛋类',7]
 if(/菇|木耳/.test(n))return ['菌菇',9]
 if(/瓜|茄|玉米|柿|椒|豆角|毛豆/.test(n))return ['瓜果',9]
 if(/土豆|藕|莴笋|萝卜|洋葱/.test(n))return ['根茎',9]
 if(/菜|包心|兰花|蒿/.test(n))return ['叶菜',6]
 return ['其他素菜',6]
}
function groupFor(n){
 let old=materials.find(a=>a.n===n&&a.g!==5)
 if(old)return old.g
 if(/鸡精|蚝油|酱|粉|油|糖|醋|盐|酒|汁|香料|胡椒|八角|生抽|老抽|淀粉/.test(n))return 3
 if(/猪|鸡(?!蛋)|鸭|肉|牛(?!奶)|羊|鱼|虾|蟹|排骨|火腿|鲈|培根/.test(n))return 0
 if(/菜|椒|葱|蒜|姜|萝卜|洋葱|土豆|瓜|菇|笋|梨|苹果|番茄|柠檬|茄子|红薯|香菜/.test(n))return 1
 if(/豆腐|奶|蛋|芝士/.test(n))return 2
 return 4
}
for(const r of library){
 if(Object.prototype.hasOwnProperty.call(merged,r.name)){dishes[merged[r.name]].source=r;continue}
 const [sub,art]=classify(r)
 let items=Object.entries(r.shopping).map(([n,value])=>{
  const m=value.match(/^(\d+)(毫升|ml|ML|克|g|G|个|枚|只|条|根|瓣|片|块|袋|包|盒|颗|粒|罐|瓶|张|棵|段|斤|支|朵)$/)
  const num=m&&+m[1]>0?+m[1]:0
  const unit=num?({ml:'毫升',ML:'毫升',g:'克',G:'克',枚:'个'}[m[2]]||m[2]):'待核对'
  let k=materials.findIndex(x=>x.n===n&&x.unit===unit)
  if(k===-1)k=materials.push({n,unit,g:num?groupFor(n):5})-1
  return [k,num||1]
 })
 dishes.push({id:dishes.length,name:r.name,cat:Object.keys(cats).find(c=>cats[c].includes(sub)),sub,items,art,source:r,original:true,steps:r.steps})
}
// 保留旧版食材索引，避免升级后本机库存指向别的食材。
for(const d of dishes.filter(d=>d.original)){
 const r=d.source
 if(r.name==='西红柿鸡蛋挂面'){
  // 原谱为一人份，西红柿用量只写在说明中。
  r.shopping.番茄='1个'
  r.shopping.挂面='50-100g'
  r.per=Object.keys(r.shopping)
 }
 d.items=d.items.map(([k,n])=>{
  const m=materials[k]
  if(m.g!==5)return [k,n]
  const name=r.name==='西红柿鸡蛋挂面'&&m.n==='挂面或者鲜面条也行'?'挂面':m.n
  const value=r.shopping[name]
  const range=value.match(/^(\d+)\s*[-~～至–—]\s*(\d+)\s*(克|g|毫升|ml|个|枚|只|条|根|瓣|片|块|颗|粒|张|棵|斤|段)$/i)
  const count=range&&+range[1]>0&&+range[1]<=+range[2]?+range[1]:value==='1个'?1:0
  if(!count)return [k,n]
  const raw=range?range[3].toLowerCase():'个'
  const unit=({ml:'毫升',g:'克',枚:'个'})[raw]||raw
  let key=materials.findIndex(x=>x.n===name&&x.unit===unit)
  if(key<0)key=materials.push({n:name,unit,g:groupFor(name)})-1
  return [key,count]
 })
}
const sticker=(d,c)=>pic(d.id,'sticker '+c,d.name)
