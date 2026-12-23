const urls=window.offlinePics||{}
function pic(id,c,alt=''){
 return '<img alt="'+alt+'" class="'+c+'" src="'+(urls[id]||'img/'+id+'.webp')+'">'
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
const baseSpices='盐 醋 生抽 老抽 蚝油 食用油 糖 料酒 香油 酱油 香醋 米醋 陈醋 白醋 淀粉 黑胡椒粉 白胡椒粉 鸡精 豆瓣酱 花椒 干辣椒 八角 冰糖 蒸鱼豉油 辣椒粉 孜然粉'.split(' ')
const spices=[...new Set([...baseSpices,...materials.map(m=>m.n).filter(n=>/盐|醋|酱|生抽|老抽|料酒|黄酒|糖$|味精|鸡精|鸡粉|香料|辣椒面|胡椒|五香粉|十三香|八角|桂皮|香叶|淀粉|生粉|椒盐|豉油|豆豉|孜然|食用油|花生油|玉米油|香油|菜籽油|芝麻油|橄榄油|辣椒油|花椒油|蚝油|味极鲜|鱼露|麻油|蜂蜜|味淋|胡椒粉|花椒|辣椒粉|火锅底料|调味料|腐乳/.test(n)&&!/果酱|咖啡|巧克力|糖浆|奶酪|酱牛肉|糖水|糖果/.test(n))])]
const isSpice=n=>spices.includes(n)
function haveSpice(n){return state.pantry.includes(n)||(state.pantry.includes('醋')&&['香醋','白醋','米醋','陈醋'].includes(n))}
function migratePantry(){
 if(state.spiceVersion)return
 materials.forEach((m,k)=>{if(isSpice(m.n)&&state.stock[k]){if(!state.pantry.includes(m.n))state.pantry.push(m.n);delete state.stock[k]}})
 state.spiceVersion=1;save()
}
function pantryButton(){return btn('调料柜 · '+state.pantry.length,'cupboard()','pill')}
function cupboard(){
 modal('家里的调料柜','<p class="note space">点选家里常备的调料，自动从待买和分享清单中划掉。做完饭不会扣减，用完再取消。选「醋」包含香醋、米醋、白醋和陈醋，也可以只选具体品种。</p><input class="wide space" id="findSpice" oninput="drawSpices()" placeholder="搜调料，如花椒、酱油"><div id="spiceList"></div>'+btn('完成','closeSheet()','cta wide space'))
 drawSpices()
}
function drawSpices(){
 const q=$('#findSpice').value.trim()
 let needed=new Set(list().filter(a=>isSpice(a.n)).map(a=>a.n))
 let all=spices.filter(n=>n.includes(q))
 let sections=q?[['搜索结果',all]]:[['这顿用到',all.filter(n=>needed.has(n))],['常用调料',all.filter(n=>!needed.has(n)&&baseSpices.includes(n))],['更多调料',all.filter(n=>!needed.has(n)&&!baseSpices.includes(n))]]
 $('#spiceList').innerHTML=join(sections,([title,arr])=>arr.length?'<h3 class="space">'+title+'</h3><div class="spicegrid">'+join(arr,n=>btn(foodIcon(n)+'<span>'+n+'</span><small>'+(haveSpice(n)?'✓ 家里有':'＋ 标记')+'</small>','setSpice('+spices.indexOf(n)+')','spice '+(haveSpice(n)?'stocked':'')))+'</div>':'')||'<p class="note space">没有匹配的调料，试试关键词。</p>'
}
function setSpice(j){
 const n=spices[j]
 if(haveSpice(n)&&n!=='醋'&&n.endsWith('醋')&&state.pantry.includes('醋')){
 state.pantry=[...new Set([...state.pantry,'香醋','白醋','陈醋','米醋'])].filter(x=>x!=='醋'&&x!==n)
 }else state.pantry=toggle(state.pantry,n)
 update();drawSpices()
}
function pantrySummary(){
 return '<div class="box"><div class="bar"><h3>调料柜 · '+state.pantry.length+'</h3>'+btn('管理调料','cupboard()')+'</div><div class="wrap space">'+(join(state.pantry,n=>'<span class="ingredients">'+foodIcon(n)+n+'</span>')||'<small>标记家里有的调料，下次不用重复买。</small>')+'</div></div>'
}
function stockSummary(all){
 const have=all.filter(a=>!a.need&&!a.pantry),ready=[...new Set(all.filter(a=>a.pantry).map(a=>a.n))]
 return (ready.length?'<div class="bar space"><h3>调料柜已有</h3>'+btn('管理','cupboard()','green')+'</div><div class="wrap space">'+join(ready,n=>'<span class="ingredients">'+foodIcon(n)+'✓ '+n+'</span>')+'</div>':'')+
 (have.length?'<div class="bar space"><h3>冰箱够用</h3>'+btn('调整库存','go(2)','green')+'</div><div class="wrap space">'+join(have,a=>ingredient(a.k,a.total))+'</div>':'')
}
function putAway(){
 list().filter(a=>a.done).forEach(a=>{
 if(isSpice(a.n)){if(!state.pantry.includes(a.n))state.pantry.push(a.n)}
 else if(a.g!==5)state.stock[a.k]=a.total
 })
 suggest=[];update();notify('已分别放入冰箱和调料柜')
}


