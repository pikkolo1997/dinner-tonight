// 家常版按两人份缩放。原谱标出每人用量时按人数做，其他按一次制作。
function mealEstimate(ids,people){
 let minutes=0,total=0
 for(let i of ids){
  const d=dishes[i]
  minutes+=d.minutes
  total+=d.kcal*(!d.original?people/2:d.source.per.includes(materials[d.items[0][0]].n)?people:1)
 }
 return {total:Math.round(total),per:Math.round(total/people),minutes}
}
function summaryBox(ids,people,compact=false){
 const e=mealEstimate(ids,people)
 const stats='<div class="estimateBox"><div><small>'+people+' 人总热量</small><b>'+e.total+' 大卡</b></div><div><small>人均热量</small><b>'+e.per+' 大卡</b></div><div><small>预计总用时</small><b>'+timeStr(e.minutes)+'</b></div></div>'
 if(compact)return stats
 return stats+energyGuide(people,e.total)+
 '<details class="estimate"><summary>估算依据</summary>对比示例采用每天 2000 大卡、晚间占 30%–35% 的假设（参考上海虹口区政府《一日三餐这样吃》，2022 年 10 月）。个人需求各异。按菜卡热量粗估。家常版按两人份等比换算，首项食材注明每人用量时按人数制作，其余按原谱做一次后均分。各份量有差异，未计未选的主食或饮品。用时按逐道做相加，同时烹饪通常更快。'+join(ids,i=>'<div class="bar"><span>'+dishes[i].name+'</span><span>'+mealEstimate([i],people).per+' 大卡/人 · '+timeStr(dishes[i].minutes)+'</span></div>')+'</details>'
}
function searchMatch(d,q){
 const t=normalizeFood(q)
 return !t||[d.name,d.source?.name||'',...d.items.map(([k])=>materials[k].n)].some(n=>normalizeFood(n).includes(t))
}
const favChoice=()=>state.favFilters
function viewFilters(){return page===5?favChoice():state}
function favorites(){
 return '<div class="bar"><div class="row">'+btn(icon('arrow'),'go(3)','round prev','回到我的')+'<h2>我的收藏 · '+state.fav.length+'</h2></div>'+btn('清除筛选','resetFav()','green')+'</div>'+
 (state.fav.length?filters()+catalogView(true):empty('还没有收藏的菜'))
}
function resetFav(){
 state.favFilters={fast:false,style:0,stage:0,cat:'全部',sub:'全部',query:''}
 limit=24;save();go(5)
}
function catalogView(favs=false){
 const view=favs?favChoice():{cat,sub,query}
 const {cat:c,sub:s,query:q}=view
 let pool=(favs?state.fav.map(i=>dishes[i]):dishes).filter(d=>included(d.id)&&matchesFilters(d)&&(c==='全部'||d.cat===c)&&(s==='全部'||d.sub===s)&&searchMatch(d,q))
 const f=viewFilters()
 if(f.ready)pool=stockIdeas(pool)
 else if(!f.order){
  const ready=[],pantry=[],rest=[]
  for(const d of pool){
   if(!canCook(d.id))rest.push(d)
   else if(d.items.some(([k])=>state.stock[k]))ready.push(d)
   else pantry.push(d)
  }
  pool=ready.concat(pantry,rest)
 }
 const controls=rankBar(pool)+rangeSummary()
 const options=c==='全部'?Object.values(cats).flat():cats[c]
 return '<div class="tabs">'+join(['全部',...Object.keys(cats)],t=>btn(t,"filter('"+t+"')",c===t?'active':''))+btn(icon('search'),'search()','','搜索')+'</div>'+(c==='全部'&&s==='全部'?'':'<div class="scroll">'+join(['全部',...options],t=>btn(t,"filter('"+c+"','"+t+"')",'pill '+(s===t?'chosen':'')))+'</div>')+
 controls+(q?btn('清除搜索 ×',"setQuery('')",'pill space'):'')+
 (pool.length?!favs?wheelView(pool):'<div class="grid">'+join(pool.slice(0,limit),d=>card(d.id))+'</div>'+(limit<pool.length?btn('继续看 · 还剩 '+(pool.length-limit)+' 道','limit+=24;draw()','cta light wide space'):''):f.ready?readyEmpty():favs?'<div class="box center">没有符合条件的收藏菜品'+btn('清除筛选','resetFav()','cta wide space')+'</div>':stagesEmpty())
}
function setQuery(q){
 if(page===5){favChoice().query=q;save()}else query=q
 closeSheet();limit=24;draw()
}

