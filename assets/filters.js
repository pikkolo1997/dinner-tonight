const houseKcal={3:150,4:2120,6:510,7:415,8:780,11:410,15:565}
for(const d of dishes){
 const meta=d.source?stats[d.source.name]:null
 d.minutes=meta?meta[0]:Number(d.time)
 d.kcal=meta?meta[1]:houseKcal[d.id]
 d.light=d.kcal<=400&&/^(荤菜|素菜|汤羹|主食|早餐)$/.test(d.cat==='更多'?d.sub:d.cat)&&!/炸|红烧|糖醋|拔丝|甜辣|油泼|油焖|火锅|干锅|干煸|糖拌|黄油|猪油|辣油|水煮鱼|水煮肉片|油酥|油条|酥肉|油煎/.test(d.name)
}
function timeStr(n){return n<120?n+' 分钟':Math.floor(n/60)+' 小时'+(n%60?n%60+' 分':'')}
function matchesFilters(d){return withinRange(d)&&(!viewFilters().fast||d.minutes<=20)&&(!viewFilters().style||(viewFilters().style===1?d.light:mealType(d)==='家常菜'))}
// 先预留已选菜的用量。原谱中的待核对项只有已备调料可自动满足。
function canCook(i,menu=state.pick){
 const d=dishes[i]
 if(!allowed(i)||!d.items.length)return false
 // 避免为缺少主料的菜逐一生成整份清单。
 if(d.items.some(([k])=>!state.stock[k]&&!haveSpice(materials[k].n)))return false
 const keys=new Set(d.items.map(([k])=>k))
 const shared=menu.filter(j=>j!==i&&dishes[j].items.some(([k])=>keys.has(k)))
 return list([...shared,i]).every(a=>!keys.has(a.k)||!a.need)
}
const mealStyles=['全部餐型','轻食参考','家常菜']
function filters(){
 const f=viewFilters(),count=Number(!!f.stage)+Number(!!f.fast)+Number(!!Object.keys(f.range||{}).length)
 const pill=active=>'pill '+(active?'chosen':'')
 return '<div class="filters">'+btn((f.ready?'✓ ':'')+'已有食材','toggleReady()',pill(f.ready))+
 btn(mealStyles[f.style]+' ⌄','styleSheet()',pill(f.style))+
 btn('筛选'+(count?' · '+count:'')+' ⌄','filterSheet()',pill(count))+'</div>'
}
function styleSheet(){
 modal('选择餐型','<div class="space">'+join(mealStyles,(name,i)=>btn('<b class="grow">'+name+'</b>'+(viewFilters().style===i?icon('tick'):''),'changeStyle('+i+')','row line '+(viewFilters().style===i?'green':'')))+'</div>')
}
function filterSheet(){
 const f=viewFilters()
 modal('筛选菜谱','<h3 class="space">熟练度</h3>'+stageBar()+
 '<div class="filterTools space">'+btn('20 分钟内','fastToggle()','pill '+(f.fast?'chosen':''))+btn('热量与用时 ›','rangeSheet()')+avoidanceButton()+'</div>'+
 '<div class="row space">'+btn('重置','closeSheet();'+(page===5?'resetFav()':'resetFilters()'),'cta light')+btn('完成','closeSheet()','cta')+'</div>')
}
function toggleReady(){viewFilters().ready=!viewFilters().ready;newFilter()}
function fromFridge(){resetFilters(true)}
function fastToggle(){viewFilters().fast=!viewFilters().fast;newFilter();filterSheet()}
function changeStyle(s){viewFilters().style=s;closeSheet();newFilter()}
function newFilter(){suggest=[];limit=24;save();draw()}
function resetFilters(ready=false){state.ready=ready;state.range={};state.order='';state.stage=state.style=0;state.fast=false;suggest=[];save();browse()}
function readyEmpty(){
 return '<div class="box center"><h3>暂时没有符合条件的菜</h3><p class="note space">试试往冰箱里记几样主料，或放宽当前筛选。缺少调料也能找到相关菜谱。</p><div class="row space">'+btn('去冰箱','go(2)','cta light')+btn('查看全部','toggleReady()','cta')+'</div></div>'
}
function infoLabel(d){
 return '<small>'+icon('time')+timeStr(d.minutes)+'</small><small class="kcal">约 '+d.kcal+' 大卡</small>'
}
function mealType(d){return d.light?'轻食参考':d.cat==='更多'?d.sub:'家常菜'}
function dishFacts(d){
 const t=d.source?'HowToCook 原谱估值，份量因菜谱而异，不按就餐人数折算。':'按家常版两人份整道菜粗估。'
 return '<div class="facts"><b>'+timeStr(d.minutes)+'</b><b>约 '+d.kcal+' 大卡</b><b>'+mealType(d)+'</b></div><details class="estimate"><summary>估算口径与餐型说明</summary>'+t+' 不是每人热量。用时参考备菜到出锅，区间取较长时间，模糊或缺失时长按做法估计。解冻、泡发等准备请看步骤。轻食参考按菜谱热量不超过 400 大卡筛选主菜、汤、主食或早餐，并排除部分重油甜味做法，仅供选菜。'+(d.source&&!d.original?' 下方家常简版的用量、时间可能与原谱不同。':'')+'</details>'
}
function badge(d){return '<span class="kind '+(!allowed(d.id)?'alert':d.light?'lite':'')+'">'+(!allowed(d.id)?'已避开':canCook(d.id)?'✓ 可直接做':mealType(d))+'</span>'}



// 主料只用于找灵感，采购缺额和完成按钮仍依照实际单位与数量。
const supporting=/^(小葱|大葱|葱|葱花|蒜|大蒜|蒜瓣|姜|生姜|香菜|小米辣|水|清水|开水|食用油|白芝麻|葱姜蒜)$/
function mainMatches(i,stockNames){
 const d=dishes[i]
 if(!allowed(i))return 0
 if(canCook(i))return 1000
 const mains=[...new Set(d.items.map(([k])=>materials[k].n)
  .filter(n=>!isSpice(n)&&!supporting.test(n)).map(normalizeFood))]
 const hits=mains.filter(n=>stockNames.has(n))
 if(!hits.length)return 0
 if(hits.length===1&&(mains.length>2||!normalizeFood(d.name).includes(hits[0])&&hits[0]!==mains[0]))return 0
 return hits.length*20+hits.length/mains.length*10+hits.filter(n=>normalizeFood(d.name).includes(n)).length
}
function stockIdeas(pool){
 const names=new Set(materials.filter((m,k)=>state.stock[k]>0&&!isSpice(m.n)).map(m=>normalizeFood(m.n)))
 return pool.map(d=>({d,score:mainMatches(d.id,names)})).filter(x=>x.score)
  .sort((a,b)=>b.score-a.score).map(x=>x.d)
}
function missingFor(i){
 const items=list([i]),missing=[],uncertain=[]
 for(const a of items.filter(a=>a.need)){
  if(a.g===5||!a.have&&materials.some((m,k)=>state.stock[k]>0&&normalizeFood(m.n)===normalizeFood(a.n))){
   uncertain.push(a.n)
  }else missing.push(a.n+' '+qty(a.k,a.need)+(a.have?'（已有 '+qty(a.k,a.have)+'）':''))
 }
 const shared=list([...new Set([...state.pick,i])]).some(a=>a.need&&items.some(b=>a.k===b.k&&!b.need))
 const lines=[]
 if(missing.length)lines.push('还缺：'+missing.join('、'))
 if(uncertain.length)lines.push('用量看菜谱：'+uncertain.join('、'))
 if(!lines.length)lines.push('这道菜的食材够了')
 if(shared)lines.push('整桌一起做还要补货，详见买菜清单')
 return lines.join('<br>')
}

// 推荐一桌时允许缺少调味料，但不重复分配定量主料。
function fitsTable(i,menu){
 if(!allowed(i))return false
 const keys=new Set(dishes[i].items.map(([k])=>k))
 const mains=list([...new Set([...menu,i])]).filter(a=>keys.has(a.k)&&!isSpice(a.n)&&!supporting.test(a.n))
 return mains.length?mains.every(a=>!a.need):canCook(i,menu)
}
