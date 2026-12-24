function withinRange(d){
 const f=viewFilters().range||{}
 return d.kcal>=(f.lo||0)&&d.kcal<=(f.hi??Infinity)&&d.minutes>=(f.from||0)&&d.minutes<=(f.to??Infinity)
}
function orderBy(field){
 const f=viewFilters()
 f.order=f.order===field?'-'+field:f.order==='-'+field?'':field
 limit=24;save();draw()
}
function rankBar(pool){
 const f=viewFilters(),order=f.order||''
 if(order){const key=order.replace('-','');pool.sort((a,b)=>(a[key]-b[key])*(order.startsWith('-')?-1:1))}
 const button=(key,name)=>btn(name+(order===key?' ↑':order==='-'+key?' ↓':' ⇅'),"orderBy('"+key+"')",order.endsWith(key)?'green':'small',name+'排序')
 return '<div class="bar rank"><small>'+pool.length+' 道</small>'+button('kcal','热量')+button('minutes','用时')+(page===0?clothButton():'')+avoidanceButton()+'</div>'
}
function rangeSheet(){
 const f=viewFilters().range||{}
 function field(key){return '<input type="number" min="0" step="1" inputmode="numeric" placeholder="不限" value="'+(f[key]??'')+'" class="grow" id="bound'+key+'">'}
 modal('热量与用时','<p class="note space">按单道菜卡片显示的数值筛选，留空表示不限。</p><h3 class="space">热量（大卡）</h3><div class="row space">'+field('lo')+' 至 '+field('hi')+'</div><h3 class="space">用时（分钟）</h3><div class="row space">'+field('from')+' 至 '+field('to')+'</div><p class="note space">同时开启快手菜时，只保留 20 分钟内的菜。</p><div class="row space">'+btn('清空范围','applyRange(true)','cta light')+btn('应用','applyRange(false)','cta')+'</div>')
}
function applyRange(clear){
 const obj={}
 if(!clear){
  for(const k of ['lo','hi','from','to']){
   const el=$('#bound'+k)
   if(!el.validity.valid)return notify('请输入非负整数')
   if(el.value!=='')obj[k]=Number(el.value)
  }
  if(obj.lo>obj.hi||obj.from>obj.to)return notify('下限不能高于上限')
 }
 viewFilters().range=obj;closeSheet();newFilter()
}
function rangeSummary(){
 const r=viewFilters().range||{},s=[]
 if(r.lo!=null||r.hi!=null)s.push((r.lo??0)+'–'+(r.hi??'不限')+' 大卡')
 if(r.from!=null||r.to!=null)s.push((r.from??0)+'–'+(r.to??'不限')+' 分钟')
 return s.length?btn(s.join(' · ')+'　×','applyRange(true)','pill rangeTag'):''
}
function energyGuide(people,total){
 const low=people*600,high=people*700
 const hint=total>high?'多 '+(total-high)+' 大卡':total<low?'少 '+(low-total)+' 大卡':'在范围内'
 return '<div class="energyNote">'+people+' 人示例 '+low+'–'+high+' 大卡，'+hint+'。仅计所选菜品。</div>'
}
function avoidOne(i){
 const pos=suggest.indexOf(i)
 if(pos<0)return
 state.skip=[...new Set([...state.skip,i])]
 const options=dishes.filter(d=>d.cat===dishes[i].cat&&included(d.id)&&allowed(d.id)&&matchesFilters(d)&&!suggest.includes(d.id)&&(!state.ready||(!state.pick.includes(d.id)&&fitsTable(d.id,[...state.pick,...suggest.filter(j=>j!==i)]))))
 if(options.length)suggest[pos]=options[Math.floor(Math.random()*options.length)].id
 else suggest.splice(pos,1)
 save();draw();notify('已避开，可在「忌口」中恢复')
}
function suggestionCard(i){
 const d=dishes[i],on=state.pick.includes(i)
 return '<div class="recCard">'+btn(dish(i)+'<b>'+d.name+'</b><small>'+timeStr(d.minutes)+' · '+d.kcal+' 大卡</small>','detail('+i+')','recView')+
 '<div class="recActions">'+btn('不爱吃','avoidOne('+i+')','reject','不爱吃'+d.name)+btn(on?'✓ 已安排':'安排！','manualPick('+i+')',on?'picked':'single',(on?'移除':'单独加入')+d.name)+'</div></div>'
}
function recBody(){
 const title=mode===1?'今晚推荐':['食签 · 开胃大吉','食签 · 有滋有味','食签 · 好事成双','食签 · 一桌欢喜'][fortune]
 const short=suggest.length<state.meat+state.veg+state.soup
 return rangeSummary()+'<div class="box rec"><div class="bar"><h3>'+title+'</h3>'+btn(state.meat+' 荤 '+state.veg+' 素 '+state.soup+' 汤 ⌄','settings()')+'</div>'+
 btn(summaryBox(suggest,state.people,true),"modal('热量与用时',summaryBox(suggest,state.people))",'mealStats wide','查看热量、用时和估算依据')+(short?'<p class="note">符合条件的菜不足，已按现有菜品搭配。</p>':'')+
 '<div class="grid">'+join(suggest,suggestionCard)+'</div><p class="note center space">整桌加入后还缺 '+list([...new Set([...state.pick,...suggest])]).filter(a=>a.need).length+' 样食材</p>'+
 '<div class="row recTools">'+btn(mode===1?'换一套':'再抽一签','roll();draw()','cta light')+btn('计划这一桌','schedule(suggest)','cta planAction')+btn('整桌加入','accept()','cta')+'</div></div>'
}

