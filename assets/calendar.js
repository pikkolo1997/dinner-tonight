// 全部日期用设备本地年月日，兼容 1.0–1.2 写入的中文日期。
const pad=n=>String(n).padStart(2,'0')
const dateKey=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const todayKey=()=>dateKey(new Date())
function legacyKey(value){
 const a=String(value).match(/\d+/g)
 return a&&a.length>=3?[a[0],pad(+a[1]),pad(+a[2])].join('-'):''
}
function dayDate(k){const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12)}
function dayText(k){let d=dayDate(k);return (d.getMonth()+1)+' 月 '+d.getDate()+' 日 · 周'+'日一二三四五六'[d.getDay()]}
let calDay=todayKey(),draft=null
function jumpDay(k){calDay=k;draw()}
function moveMonth(dir){
 const d=dayDate(calDay),next=new Date(d.getFullYear(),d.getMonth()+dir,1,12)
 jumpDay(dateKey(next).slice(0,7)===todayKey().slice(0,7)?todayKey():dateKey(next))
}
function dayLogs(k){return state.log.filter(l=>legacyKey(l.date)===k)}
function dayCell(key){
 const plan=state.plans[key]?.ids||[],done=dayLogs(key).flatMap(l=>l.ids)
 const both=plan.length&&done.length,show=both?[done[0],plan[0]]:[...done,...plan].slice(0,2)
 const total=done.length+plan.length
 return btn('<span class="daynum">'+(key===todayKey()?'今':+key.slice(-2))+(total>2?'<sup>+'+(total-2)+'</sup>':'')+'</span><span class="stickers">'+join(show,(id,j)=>dish(id,'stamp '+(!done.length||both&&j?'pending':'')))+'</span>',"jumpDay('"+key+"')",'day '+(both?'mixed':done.length?'cooked':plan.length?'planned':'blank')+(key===calDay?' focused':''),key+' 已做 '+done.length+' 道，计划 '+plan.length+' 道')
}
function calendar(){
 const d=dayDate(calDay),y=d.getFullYear(),m=d.getMonth(),prefix=calDay.slice(0,8)
 const keys=Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>prefix+pad(i+1))
 const n=keys.filter(k=>dayLogs(k).length).length,p=keys.filter(k=>state.plans[k]).length
 const logs=dayLogs(calDay),plan=state.plans[calDay],past=calDay<todayKey()
 return header('吃饭日历','已做 '+n+' 天 · 计划 '+p+' 天',btn('回到今天','jumpDay(todayKey())'))+
 '<section class="box month"><div class="bar">'+btn(icon('arrow'),'moveMonth(-1)','round prev','上个月')+'<h2>'+y+' 年 '+(m+1)+' 月</h2>'+btn(icon('arrow'),'moveMonth(1)','round','下个月')+'</div>'+
 '<div class="week">'+join([...('一二三四五六日')],x=>'<small>'+x+'</small>')+'<span></span>'.repeat((new Date(y,m,1).getDay()+6)%7)+join(keys,dayCell)+'</div>'+
 '<div class="legend"><i class="cooked"></i>已做<i class="planned"></i>计划中<i class="mixed"></i>当天都有</div></section>'+
 '<div class="bar space"><h3>'+dayText(calDay)+'</h3>'+btn(past?'＋ 补记一餐':plan?'编辑计划':'＋ 做计划',past?"openDraft('log',calDay)":"openDraft('plan',calDay)",'pill chosen')+'</div>'+
 undoEntry()+(plan?planPanel(plan):'')+
 join(logs,l=>'<div class="box"><div class="bar"><b class="green">✓ 已做 · '+l.people+' 人</b>'+btn('再吃一次','again('+state.log.indexOf(l)+')')+'</div>'+mealRows(l.ids)+'<div class="bar space">'+btn('修改记录',"editLog("+state.log.indexOf(l)+")",'green')+btn('删除记录','removeLog('+state.log.indexOf(l)+')','small')+'</div></div>')+
 (!logs.length&&!plan?'<div class="emptyDay">'+(past?'这天还没有记录，可以补记吃过的菜。':'这天还没有安排。点「做计划」选菜，或从菜谱详情指定日期。')+'</div>':'')+
 (calDay===todayKey()?btn('补记今天吃过的菜',"openDraft('log',calDay)",'wide space green'):'')
}
function mealRows(ids){
 return join(ids,i=>btn(dish(i,'mini')+'<b class="grow">'+dishes[i].name+'</b><small>'+timeStr(dishes[i].minutes)+'</small>'+icon('arrow'),'detail('+i+')','row line'))
}
function planPanel(plan){
 return '<div class="box planpanel"><div class="bar"><b>计划中 · '+plan.people+' 人</b><div class="row">'+btn('改期','changeDate()','green')+btn('取消计划','deletePlan()','small')+'</div></div>'+conflicts(plan.ids)+mealRows(plan.ids)+summaryBox(plan.ids,plan.people)+
 '<div class="row space">'+btn('生成清单','planShopping()','cta light')+(calDay<=todayKey()?btn('记为已做','completePlan()','cta'):btn('调整菜品',"openDraft('plan',calDay)",'cta'))+'</div></div>'
}
function openDraft(type,key,ids=[],index=-1){
 const meal=type==='plan'?state.plans[key]:state.log[index]
 draft={type,key,index,ids:[...new Set([...(meal?.ids||[]),...ids])],people:meal?.people||state.people,fav:false}
 const record=type==='log'
 modal(record?index>=0?'修改这顿饭':'补记一餐':'安排菜单',
 '<div class="bar space"><b>'+dayText(key)+'</b><div class="row">'+btn(icon('minus'),'draftSize(-1)','round','少一人')+'<b id="draftSize">'+draft.people+' 人</b>'+btn(icon('plus'),'draftSize(1)','round','多一人')+'</div></div>'+
 '<p class="note space">'+(record?'仅修改日历和做过的记录，不更改库存或买菜清单。':'计划不会修改今晚菜单或库存。点菜名选入，再点可移除。')+'</p><div id="draftPick"></div>'+
 '<div class="row space"><input type="search" class="grow" oninput="chooseRows()" id="draftSearch" placeholder="搜索菜名或食材">'+btn('只看收藏',"draft.fav=!draft.fav;this.classList.toggle('chosen');chooseRows()")+'</div><div id="draftRows"></div>'+
 btn(record?'保存记录':'保存计划','saveDraft()','cta wide space'))
 draftPicked();chooseRows()
}
function draftSize(delta){draft.people=Math.min(10,Math.max(1,draft.people+delta));$('#draftSize').textContent=draft.people+' 人'}
function draftPicked(){
 $('#draftPick').innerHTML='<div class="draftChips">'+join(draft.ids,i=>btn(dish(i,'tiny')+dishes[i].name+' ×','draftToggle('+i+')','pill'))+'</div>'+conflicts(draft.ids)
}
function draftToggle(i){
 draft.ids=toggle(draft.ids,i);draftPicked()
 let b=$('#dr'+i)
 if(b){b.classList.toggle('onpick',draft.ids.includes(i));b.lastElementChild.textContent=draft.ids.includes(i)?'✓':'＋'}
}
function chooseRows(){
 const q=$('#draftSearch').value.trim()
 const ids=draft.fav?state.fav:dishes.map(d=>d.id)
 const visible=ids.filter(i=>searchMatch(dishes[i],q))
 $('#draftRows').innerHTML=join(visible,i=>{
 const on=draft.ids.includes(i)
 return '<button id="dr'+i+'" class="row line '+(on?'onpick':'')+'" onclick="draftToggle('+i+')"><span class="grow">'+dishes[i].name+(!allowed(i)?' · 已避开':'')+'</span><small>'+timeStr(dishes[i].minutes)+'</small><b>'+(on?'✓':'＋')+'</b></button>'
 })||'<p class="note space">没有相符的菜</p>'
 $('#draftRows').scrollTop=0
}
function saveDraft(){
 const {ids,type,key,people,index}=draft
 if(!ids.length)return notify('请至少选一道菜')
 if(type==='plan')state.plans[key]={ids,people}
 else{
  const l={ids,people,date:key}
  if(index>=0)state.log[index]=l;else state.log.unshift(l)
  if(index<0)removeCooked(key,ids)
 }
 showCalendar(key)
}
function removeCooked(key,ids){
 const p=state.plans[key]
 if(!p)return
 p.ids=p.ids.filter(i=>!ids.includes(i))
 if(!p.ids.length)delete state.plans[key]
}
function showCalendar(k){
 calDay=k;suggest=[];draft=null;save();go(4)
}
function editLog(index){openDraft('log',calDay,[],index)}
function removeLog(index){
 modal('删除这顿饭？','<p class="note space">只删除这条记录，不恢复库存。</p>'+btn('确认删除','state.log.splice('+index+',1);showCalendar(calDay)','cta wide space'))
}
function deletePlan(){
 modal('取消当天的计划？','<p class="note space">'+dayText(calDay)+' · 已做记录和当前清单都会保留。</p>'+btn('确认取消','delete state.plans[calDay];showCalendar(calDay)','cta wide space'))
}
function completePlan(){
 if(calDay===todayKey()){
  modal('完成今天的计划','<p class="note space">按计划人数扣除冰箱里的定量食材，从当前菜单移除已做的菜。调料柜会保留。</p>'+btn('确认已做并扣库存','cookTodayPlan()','cta wide space')+btn('仅补记，不扣库存','logPlan()','pill wide space'))
  return
 }
 modal('确认这顿饭已做好？','<p class="note space">会把这份计划记到 '+dayText(calDay)+'。仅更新日历，不改库存和买菜清单。需要扣库存时，请从买菜清单记录这顿饭。</p>'+btn('确认已做','logPlan()','cta wide space'))
}
function cookTodayPlan(){
 const p=state.plans[calDay]
 const usage=list(p.ids,p.people).filter(a=>!isSpice(a.n)&&a.g!==5).map(a=>[a.k,a.total])
 completeMeal(p.ids.slice(),usage,state.pick.every(i=>p.ids.includes(i)),p.people)
}
function logPlan(){
 const meal=state.plans[calDay]
 state.log.unshift({...meal,date:calDay});delete state.plans[calDay];showCalendar(calDay)
}
function planShopping(){
 const p=state.plans[calDay]
 modal('加入买菜清单',conflicts(p.ids)+'<p class="note space">'+dayText(calDay)+' · '+p.people+' 人。将按计划人数计算整个菜单，保留原先已选的菜。做完当天的菜后，从清单记录会同步更新当天计划。</p>'+btn('确认加入','usePlan()','cta wide space'))
}
function usePlan(){
 const p=state.plans[calDay]
 state.people=p.people;state.pick=[...new Set([...state.pick,...p.ids])];suggest=[];update();go(1)
}
let scheduleIds=[],moving=''
function changeDate(){schedule(state.plans[calDay].ids,calDay)}
function schedule(ids,from=''){
 scheduleIds=ids.slice();moving=from
 const today=new Date(),sun=new Date(today)
 sun.setDate(today.getDate()+((7-today.getDay())%7||7))
 const next=new Date(today);next.setDate(today.getDate()+1)
 modal(from?'计划改期':'安排到日历',
 '<div class="wrap space">'+join(ids,i=>'<span class="ingredients">'+dish(i,'tiny')+dishes[i].name+'</span>')+'</div>'+
 '<div class="row space">'+join([['今天',today],['明天',next],['周日',sun]],([name,d])=>btn(name,"setPlanDate('"+dateKey(d)+"')"))+'</div>'+
 '<input aria-label="计划日期" type="date" class="wide space" id="planDate" min="'+todayKey()+'" onchange="previewDate()"><div class="note space" id="dateNote"></div>'+conflicts(ids)+btn('保存到日历','saveSchedule()','cta wide space'))
 setPlanDate(from&&from>=todayKey()?from:todayKey())
}
function setPlanDate(k){$('#planDate').value=k;previewDate()}
function previewDate(){
 const k=$('#planDate').value
 $('#dateNote').textContent=!k||k<todayKey()?'请选择今天或以后的日期':dayText(k)+(state.plans[k]&&moving!==k?' · 会合并到当天的计划，沿用当天人数。':' · 保留当前买菜清单。')
}
function saveSchedule(){
 const k=$('#planDate').value
 if(!k||k<todayKey())return notify('请选择今天或以后的日期')
 const target=state.plans[k]
 state.plans[k]={ids:[...new Set([...(target?.ids||[]),...scheduleIds])],people:target?.people||state.plans[moving]?.people||state.people}
 if(moving&&moving!==k)delete state.plans[moving]
 showCalendar(k)
}


