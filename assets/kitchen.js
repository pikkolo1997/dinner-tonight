const urls=window.offlinePics||{}
function pic(id,c,alt=''){
 return '<img data-art="'+id+'" onerror="recoverArt(this)" alt="'+alt+'" class="'+c+'" src="'+(urls[id]||'img/'+id+'.webp')+'">'
}
function recoverArt(img){
 const id=img.dataset.art
 if(!img.dataset.tried){
  img.dataset.tried='1'
  try{
   const data=window.Dinner?.illustration?.(id)
   if(data){img.src=data;return}
  }catch(e){/* Older Android builds have no illustration bridge. */}
 }
 if(img.dataset.tried!=='photo'&&/^\d+$/.test(id)){
  const photo=photosFor(Number(id))[0]
  if(photo){img.dataset.tried='photo';img.src=photoURL(photo[0]);return}
 }
 img.onerror=null
 const alt=document.createElement('span')
 alt.className=img.className+' missingArt'
 alt.innerHTML=icon('bowl')
 alt.setAttribute('aria-label',img.alt||'食材')
 img.replaceWith(alt)
}
const iconTypes=[
/番茄|西红柿/,/鸡蛋|蛋清|蛋黄|鸭蛋|^蛋$/,/黄瓜/,/^葱$|小葱|香葱|葱段|葱末|葱花|葱结/,/蒜瓣|蒜头|蒜泥|蒜片|大蒜/,/生姜|姜片|^姜/,/小米辣|红辣椒|辣椒|线椒|朝天椒/,/青椒|尖椒|青红椒/,/红椒|甜椒|彩椒/,/土豆|马铃薯/,/洋葱|红葱头/,/胡萝卜|红萝卜/,/玉米/,/青菜|菜心|叶菜|油麦|菠菜|生菜|空心菜/,/茄子/,/西兰花|西蓝花|花菜/,/香菜|芫荽|欧芹|芹菜/,/蘑菇|菇|菌/,/冬瓜/,/大葱|韭菜|蒜苗|蒜苔|蒜薹/,/鸡腿|鸡胸|鸡肉|鸭肉|鸡块|鸭腿/,/鸡翅|鸡中翅|鸡全翅/,/五花肉|猪肉|里脊肉|腊肉|培根|猪排/,/牛肉|牛里脊|牛排|牛腩|牛柳|牛腱|肥牛|羊肉/,/鱼|鳕|鳝|鳗/,/盐/,/糖/,/生抽|老抽|酱油|豉油|味极鲜/,/醋/,/油/,/蚝油|鱼露/,/酒/,/淀粉|面粉|生粉/,/胡椒/,/八角|大料/,/干辣椒/,/花生/,/花椒|麻椒/,/辣酱|豆瓣|酱/,/蜂蜜/,/虾/,/豆腐|豆干|香干/,/皮蛋|松花蛋/,/排骨|肋排/,/肉末|肉馅|肉糜|肉沫/,/米饭|大米|糯米|小米|剩饭|冷饭/,/面条|面饼|方便面|挂面|意面|米粉|粉丝|面$|河粉/,/白菜|包菜|娃娃菜/,/豌豆|青豆|毛豆|豆角/]
const extras=[/鸡精|鸡粉/,/香叶|月桂叶/,/牛奶|奶粉/,/桂皮|肉桂/,/味精/,/五香粉|十三香|香料粉|姜粉|蒜粉/,/柠檬$/, /^(熟|白|黑|熟白)?芝麻$/, /孜然|小茴香/,/冰块/,/火腿|香肠|腊肠/,/红枣/,/可乐/,/豆豉$/,/豆芽/,/酸奶/,/咖喱块/,/木耳/,/白萝卜/,/陈皮/,/蟹/,/鸭肉|鸭子/,/土豆块/,/菠菜/,/啤酒/]
function artFor(n){
 const extra=extras.findIndex(r=>r.test(n))
 if(extra>=0)return 50+extra
 for(const j of [42,44,43,35,37,33,27,28,30,31,32,38,39,29,26,25])if(iconTypes[j].test(n))return j
 const id=iconTypes.findIndex(x=>x.test(n));return id<0?49:id
}
const singles=new Set([0,1,2,3,4,6,7,8,9,10,11,12,13,14,17,19,20,21,24,34,40,42,56,60,68,70,71])
function foodIcon(n,num=1,unit=''){
 let id=artFor(n),many=singles.has(id)&&/^(个|根|瓣|颗|支|条|枚|只|棵|朵)$/.test(unit)&&num>1
 let count=many&&num<=6?num:1
 return '<span class="visual v'+count+'" aria-hidden="true">'+pic('i'+id,id>=50?'food medallion':'food').repeat(count)+(many&&num>6?'<strong>×'+num+'</strong>':'')+'</span>'
}
function ingredient(k,num,txt){
 let m=materials[k]
 return '<span class="ingredients">'+foodIcon(m.n,num,m.unit)+'<span>'+m.n+' '+(txt||qty(k,num))+'</span></span>'
}
const baseSpices='盐 醋 生抽 老抽 蚝油 食用油 糖 料酒 香油 酱油 辣椒酱 淀粉 黑胡椒粉 白胡椒粉 鸡精 花椒 干辣椒 八角 冰糖 蒸鱼豉油 辣椒粉 孜然粉'.split(' ')
const recipeSpices=[...new Set([...baseSpices,...materials.map(m=>m.n).filter(n=>/盐|醋|酱|生抽|老抽|料酒|黄酒|糖$|味精|鸡精|鸡粉|香料|辣椒面|胡椒|五香粉|十三香|八角|桂皮|香叶|淀粉|生粉|椒盐|豉油|豆豉|孜然|食用油|花生油|玉米油|香油|菜籽油|芝麻油|橄榄油|辣椒油|花椒油|蚝油|味极鲜|鱼露|麻油|蜂蜜|味淋|胡椒粉|花椒|辣椒粉|火锅底料|调味料|腐乳/.test(n)&&!/果酱|咖啡|巧克力|糖浆|奶酪|酱牛肉|糖水|糖果/.test(n))])]
// 原谱保留具体名称。调料柜按家庭常备品归并，购物入库也使用同一名称。
const spiceAliases=new Map([
 ['酱油','生抽'],['桂林辣椒酱','辣椒酱'],
 ...['香醋','米醋','陈醋','白醋','黑醋','白醋/米醋'].map(n=>[n,'醋'])
])
const hiddenSpices=new Set('黑胡椒粒 黑胡椒碎 番茄酱/黑胡椒酱 花椒or麻椒 黑椒混合牛排调味料 整形香料 颗粒香料 生抽/味极鲜 菜籽油或花生油 有盐牛油 喜欢的沙拉酱 全香料 水淀粉 料酒或花雕酒 豆瓣酱 郫县红油豆瓣酱'.split(' '))
const spiceName=n=>n.replace(/\s+/g,'').replace('蕃茄','番茄')
const pantryKey=n=>spiceAliases.get(spiceName(n))||n
const isSpice=n=>recipeSpices.includes(n)||hiddenSpices.has(spiceName(n))||spiceAliases.has(spiceName(n))
const spices=recipeSpices.filter(n=>!hiddenSpices.has(spiceName(n))&&(n==='酱油'||pantryKey(n)===n))
const canStore=a=>isSpice(a.n)?spices.includes(pantryKey(a.n)):a.g!==5
const alternatives=new Map([
 ['蚝油或者鸡精',['蚝油','鸡精']],['花椒or麻椒',['花椒','麻椒']],
 ['番茄酱/黑胡椒酱',['番茄酱','黑胡椒酱']],['生抽/味极鲜',['生抽','味极鲜']],
 ['菜籽油或花生油',['菜籽油','花生油']],['料酒或花雕酒',['料酒','花雕酒']]
])
function haveSpice(n){
 const keys=alternatives.get(spiceName(n))||[n]
 return keys.some(k=>state.pantry.includes(pantryKey(k)))
}
function migratePantry(){
 if(state.spiceVersion>=2)return
 if(!state.spiceVersion)materials.forEach((m,k)=>{
  if(isSpice(m.n)&&state.stock[k]){state.pantry.push(m.n);delete state.stock[k]}
 })
 state.pantry=[...new Set(state.pantry.map(pantryKey).filter(n=>spices.includes(n)))]
 state.spiceVersion=2;save()
}
function pantryButton(){return btn('调料柜 · '+state.pantry.length,'cupboard()','pill')}
function cupboard(){
 modal('家里的调料柜','<p class="note space">点一下加入调料柜，再点一下移除。常备调料不列入买菜清单，做饭时也不会扣减。生抽和酱油同步勾选，只算一份。各类醋统一记作「醋」。</p><input class="wide space" id="findSpice" oninput="drawSpices()" placeholder="搜调料，如花椒、酱油"><div id="spiceList"></div>'+btn('完成','closeSheet()','cta wide space'))
 drawSpices()
}
function drawSpices(){
 const q=$('#findSpice').value.trim()
 let needed=new Set((page===1?shoppingRows():list()).filter(a=>isSpice(a.n)).map(a=>pantryKey(a.n)))
 let all=spices.filter(n=>n.includes(q))
 let sections=q?[['搜索结果',all]]:[['这顿用到',all.filter(n=>needed.has(pantryKey(n)))],['常用调料',all.filter(n=>!needed.has(pantryKey(n))&&baseSpices.includes(n))],['更多调料',all.filter(n=>!needed.has(pantryKey(n))&&!baseSpices.includes(n))]]
 $('#spiceList').innerHTML=join(sections,([title,arr])=>arr.length?'<h3 class="space">'+title+'</h3><div class="spicegrid">'+join(arr,n=>btn(foodIcon(n)+'<span>'+n+'</span><small>'+(haveSpice(n)?'✓ 已备好':'加入调料柜')+'</small>','setSpice('+spices.indexOf(n)+')','spice '+(haveSpice(n)?'stocked':'')))+'</div>':'')||'<p class="note space">没有匹配的调料，试试关键词。</p>'
}
function setSpice(j){
 const n=pantryKey(spices[j])
 state.pantry=toggle(state.pantry,n)
 suggest=[];update();drawSpices()
}
function useUpSpice(j){
 const [name]=state.pantry.splice(j,1)
 if(!name)return
 suggest=[];update();notify(name+'已移出调料柜')
}
function pantrySummary(){
 return '<div class="box"><div class="bar"><h3>调料柜 · '+state.pantry.length+'</h3>'+btn('管理调料','cupboard()')+'</div><div class="wrap space">'+(join(state.pantry,(n,j)=>'<span class="ingredients pantryChip">'+foodIcon(n)+n+btn(icon('x'),'useUpSpice('+j+')','useUp',n+'用完了')+'</span>')||'<small>把家里有的调料加进来，买菜时自动跳过。</small>')+'</div></div>'
}
function stockSummary(all){
 const have=all.filter(a=>!a.need&&!a.pantry),ready=[...new Set(all.filter(a=>a.pantry).map(a=>pantryKey(a.n)))]
 return (ready.length?'<div class="bar space"><h3>调料柜已有</h3>'+btn('管理','cupboard()','green')+'</div><div class="wrap space">'+join(ready,n=>'<span class="ingredients">'+foodIcon(n)+'✓ '+n+'</span>')+'</div>':'')+
 (have.length?'<div class="bar space"><h3>冰箱够用</h3>'+btn('调整库存','go(2)','green')+'</div><div class="wrap space">'+join(have,a=>ingredient(a.k,a.total))+'</div>':'')
}
function putAway(){
 shoppingRows().filter(a=>a.done&&canStore(a)).forEach(a=>{
 if(isSpice(a.n)){if(!haveSpice(a.n))state.pantry.push(pantryKey(a.n))}
 else if(a.g!==5)state.stock[a.k]=a.total
 })
 suggest=[];update();notify('已分别放入冰箱和调料柜')
}



function fridgeDrawing(){
 return `<svg role="img" aria-label="小猫拉开冰箱门" viewBox="0 0 202 146" fill="#fff9e8" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
 <ellipse cx="115" cy="136" rx="88" ry="6" fill="#e3d8b9" stroke="none"/>
 <path d="M91 128V20Q91 10 103 10L159 10Q168 10 168 19V129Z" fill="#bbd4be"/>
 <path d="M99 128v5h12v-5m36 0v5h12v-5M91 48h77M101 22v15"/>
 <path d="M101 57h59v63h-59z" fill="#ffefd3"/>
 <path d="M101 86h59m-59 25h59"/>
 <path d="M106 84V70l5-7h11l5 7v14Z" fill="#fdfbf3"/>
 <path d="M106 70h21m-5-7-5 7v14M136 84V70h4v-7h7v7h4v14Z" fill="#edbb70"/>
 <path d="M110 109q-5-15 7-14 12 0 7 14Z" fill="#eb9374"/>
 <path d="m112 93 5 3 5-4M134 109q-8-18 6-10 3-14 9-5 10 4-1 15Z" fill="#a4c690"/>
 <path d="M91 49 57 34V114l34 15Z" fill="#c0dac7"/>
 <path d="M63 46l22 9v20l-22-9zm0 35 22 9v20l-22-9z" fill="#fff6d8"/>
 <path d="M63 60l22 9m-22 26 22 9"/>
 <g transform="translate(-15 0)"><path d="M57 126Q29 131 23 113C17 97 33 93 34 105Q34 118 56 114" fill="#efb579"/>
 <path d="M29 110l-6 2m14 5-6 6M63 84Q42 99 49 126q1 11 16 8l5-9 1 9q20 4 12-8l1-25 16-10q6-10-4-11L78 89Z"/>
 <path d="M48 71 43 47l18 9q8-3 18 1l15-11-3 21q6 23-18 26Q42 92 48 71Z"/>
 <path d="M45 49l16 8-12 11zm47 0L80 59l10 6z" fill="#ecae6d" stroke="none"/>
 <path d="M64 70v2m18-3v2m-13 6q3 5 6 0 4 4 6-1M55 74l-14-4m14 10-15 2m48-9 12-4m-11 9 12 1"/>
 <path d="M56 76h4m23-1h3" stroke="#ea9e7c" stroke-width="4"/>
 <path d="M58 91q10 6 20 1l-7 12z" fill="#dc8867"/>
 <path d="M87 90v21l6 2V87Z" fill="#c4dbc3"/>
 <path d="M65 110q3-8 13-10l9-4q11 1 5 9l-19 12"/>
 </g><path d="M31 28l3 8 8 3-8 3-3 8-3-8-8-3 8-3zm151-17 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#f1bf69"/>
 <path d="M59 41l-5-9m14 7 3-12m6 14 5-6"/>
 <path d="M128 21l0 17m-8-13 16 9m0-9-16 9" stroke="#557764"/>
 </svg>`
}
const staples='鸡蛋 番茄 小葱 大蒜 黄瓜 土豆 鸡腿肉'.split(' ')
function commonFoods(){
 return join(staples,n=>{
  const k=stockKeys.find(key=>materials[key].n===n)
  return btn(foodIcon(n)+'＋ '+n,'editStock('+k+')','quickFood','记'+n)
 })
}

// 菜谱只核算当前菜品。整桌共用的食材在买菜页合并计算。
function recipeSupplies(d){
 const rows=list([d.id])
 function supply(a){
  const known=a.g!==5
  const amount=known?qty(a.k,a.total):d.source?.shopping[a.n]||''
  const stock=materials.flatMap((m,k)=>state.stock[k]>0&&normalizeFood(m.n)===normalizeFood(a.n)?[qty(k,state.stock[k])]:[])
  let status,kind
  if(a.pantry||!a.need){
   kind='stocked';status=a.pantry?'✓ 调料柜有':'✓ 冰箱够用'
  }else if(stock.length&&(!known||stock.length>Number(a.have>0))){
   kind='verify';status='已有 '+stock.join('、')+' · 核对用量'
  }else if(!known){
   kind='verify';status='需备 · 用量看原谱'
  }else{
   kind='buy';status=(a.have?'已有 '+qty(a.k,a.have)+' · 还差 ':'需买 ')+qty(a.k,a.need)
  }
  return '<div class="supply '+kind+'">'+foodIcon(a.n)+'<div><b>'+a.n+'</b> '+(amount?'<small>'+amount+'</small>':'')+'<div>'+status+'</div></div></div>'
 }
 function group(label,items){
  return items.length?'<section class="supplyGroup"><h3>'+label+' · '+items.length+'</h3><div>'+join(items,supply)+'</div></section>':''
 }
 const seasoning=a=>isSpice(a.n)||/^(干辣椒段|白芝麻|黑芝麻|青花椒|红花椒)$/.test(a.n)
 return '<div class="supplies">'+group('食材',rows.filter(a=>!seasoning(a)))+group('调料',rows.filter(seasoning))+'</div>'
}
