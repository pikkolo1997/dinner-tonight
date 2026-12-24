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
 const both=plan.length&&done.length,total=done.length+plan.length
 const cooked=done.slice(0,both?2:3)
 const show=cooked.concat(plan.slice(0,3-cooked.length))
 const count=total>3?'<small class="dayCount">'+total+'</small>':''
 const stamps=join(show,(id,j)=>dish(id,'stamp '+(j>=cooked.length?'pending':'')))
 return btn('<span class="daynum">'+(key===todayKey()?'今':+key.slice(-2))+'</span><span class="stickers '+(show.length===3?'trio':'')+'">'+stamps+count+'</span>',"jumpDay('"+key+"')",'day '+(both?'mixed':done.length?'cooked':plan.length?'planned':'blank')+(key===calDay?' focused':''),key+' 已做 '+done.length+' 道，计划 '+plan.length+' 道')
}
const diningCat=`<svg class="diningCat" aria-hidden="true" viewBox="0 0 92 74" fill="none" stroke="#354f43" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
 <path fill="#fff9e9" d="M19 31Q16 19 20 6L35 16Q44 13 52 16L68 5Q71 15 69 29C81 59 9 60 19 31Z"/>
 <path fill="#efac71" stroke="none" d="M22 11L30 17L21 20ZM65 11L58 17L67 20Z"/>
 <path d="M28 29q4-6 8 0m15 0q4-6 8 0M40 33q3 5 5 0q2 5 5 0M21 34l-10-2m10 7-9 2m54-8 10-3m-9 8 9 1"/>
 <path stroke="#e68b67" stroke-width="4" d="M27 35h4m26 0h4"/>
 <path d="M29 49q-1-8 6-7q4-6 9-2q6-5 10 1q8-1 8 8" fill="#fff"/>
 <path d="M22 48Q44 51 68 47Q65 60 55 63L54 68H35L34 64Q24 60 22 48Z" fill="#bcd2af"/>
 <path d="M29 54q15 3 31 0M63 46L85 18M69 48L89 25"/>
 <path fill="#fff9e9" d="M18 46c4-6 14-1 11 5s-15 2-11-5Zm43 2c1-6 12-8 11 0s-12 7-11 0Z"/>
 <path fill="#f7c26a" stroke-width="2" d="M8 14l2 6 5 2-5 2-2 6-2-6-5-2 5-2Z"/>
</svg>`
function calendar(){
 const d=dayDate(calDay),y=d.getFullYear(),m=d.getMonth(),prefix=calDay.slice(0,8)
 const keys=Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>prefix+pad(i+1))
 const n=keys.filter(k=>dayLogs(k).length).length,p=keys.filter(k=>state.plans[k]).length
 const logs=dayLogs(calDay),plan=state.plans[calDay],past=calDay<todayKey()
 return header('吃饭日历'+diningCat,'已做 '+n+' 天 · 计划 '+p+' 天',btn('回到今天','jumpDay(todayKey())'))+
 '<section class="box month"><div class="bar">'+btn(icon('arrow'),'moveMonth(-1)','round prev','上个月')+'<h2>'+y+' 年 '+(m+1)+' 月</h2>'+btn(icon('arrow'),'moveMonth(1)','round','下个月')+'</div>'+
 '<div class="week">'+join([...('一二三四五六日')],x=>'<small>'+x+'</small>')+'<span></span>'.repeat((new Date(y,m,1).getDay()+6)%7)+join(keys,dayCell)+'</div>'+
 '<div class="legend"><i class="cooked"></i>已做<i class="planned"></i>计划中<i class="mixed"></i>当天都有</div></section>'+
 '<div class="bar space"><h3>'+dayText(calDay)+'</h3>'+btn(past?'＋ 补记一餐':plan?'编辑计划':'＋ 做计划',past?"openDraft('log',calDay)":"openDraft('plan',calDay)",'pill chosen')+'</div>'+
 '<div class="dayMeals">'+undoEntry()+(plan?planPanel(plan):'')+
 join(logs,l=>'<div class="box"><div class="bar"><b class="green">✓ 已做 · '+l.people+' 人</b>'+btn('再吃一次','again('+state.log.indexOf(l)+')')+'</div>'+mealRows(l.ids)+'<div class="bar space">'+btn('修改记录',"editLog("+state.log.indexOf(l)+")",'green')+btn('删除记录','removeLog('+state.log.indexOf(l)+')','small')+'</div></div>')+
 (!logs.length&&!plan?'<div class="emptyDay">'+(past?'还没记录，可以补记吃过的菜。':'还没安排，点「做计划」选菜吧。')+'</div>':'')+
 (calDay===todayKey()?btn('补记今天吃过的菜',"openDraft('log',calDay)",'wide space green'):'')+'</div>'
}
function mealRows(ids){
 return join(ids,i=>btn(dish(i,'mini')+'<b class="grow">'+dishes[i].name+'</b><small>'+timeStr(dishes[i].minutes)+'</small>'+icon('arrow'),'detail('+i+')','row line'))
}
function planPanel(plan){
 return '<div class="box planpanel"><div class="bar"><b>计划中 · '+plan.people+' 人</b><div class="row">'+btn('改期','changeDate()','green')+btn('取消计划','deletePlan()','small')+'</div></div>'+conflicts(plan.ids)+mealRows(plan.ids)+summaryBox(plan.ids,plan.people)+
 '<div class="row space">'+btn('查看买菜清单','planShopping()','cta light')+(calDay<=todayKey()?btn('记为已做','completePlan()','cta'):btn('调整菜品',"openDraft('plan',calDay)",'cta'))+'</div></div>'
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
 modal('取消当天的计划？','<p class="note space">'+dayText(calDay)+' · 同步移除计划带入的买菜项，保留手选菜品和已做记录。</p>'+btn('确认取消','delete state.plans[calDay];showCalendar(calDay)','cta wide space'))
}
function completePlan(){
 if(calDay===todayKey()){
  modal('完成今天的计划','<p class="note space">按计划人数扣除冰箱里的定量食材，从当前菜单移除已做的菜。调料柜会保留。</p>'+btn('确认已做并扣库存','cookTodayPlan()','cta wide space')+btn('仅补记，不扣库存','logPlan()','pill wide space'))
  return
 }
 modal('确认这顿饭已做好？','<p class="note space">会把这份计划记到 '+dayText(calDay)+'。计划和对应的买菜项会一起结束，库存不变。需要扣库存时，请从买菜清单记录这顿饭。</p>'+btn('确认已做','logPlan()','cta wide space'))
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
// Only automatically added dishes follow a plan when it moves or is cancelled.
let shopDay=''
function syncTodayPlan(){
 const day=todayKey(),plan=state.plans[day]
 const key=day+'|'+(plan?plan.people+'|'+plan.ids.join(','):'')
 if(state.livePlan===key)return
 const manual=state.pick.filter(i=>!state.autoPick?.includes(i))
 state.autoPick=(plan?.ids||[]).filter(i=>!manual.includes(i))
 state.pick=manual.concat(state.autoPick)
 if(plan){
  state.people=plan.people
  if(plan.checks){Object.assign(state.checked,plan.checks);delete plan.checks}
 }
 state.livePlan=key
 suggest=[]
 pruneChecks()
 save()
}
function shoppingMenu(){
 const plan=shopDay&&shopDay!==todayKey()&&state.plans[shopDay]
 if(plan)return {ids:plan.ids,people:plan.people,checks:plan.checks||(plan.checks={}),date:shopDay}
 return {ids:state.pick,people:state.people,checks:state.checked,date:''}
}
function shoppingRows(){
 const {ids,people,checks}=shoppingMenu()
 return list(ids,people,checks)
}
function shoppingDates(){
 const today=todayKey(),days=Object.keys(state.plans).filter(k=>k>today||k===shopDay&&k!==today).sort()
 if(!days.length)return ''
 const selected=shoppingMenu().date||today
 return '<div class="scroll space">'+join([today,...days],k=>btn(k===today?'今天':dayText(k),"go(1,'"+k+"')",'pill '+(k===selected?'chosen':'')))+'</div>'
}
function planShopping(){go(1,calDay)}
function goToPlan(){showCalendar(shoppingMenu().date||todayKey())}
function removePlannedPick(i){
 removeCooked(todayKey(),[i])
 state.pick=state.pick.filter(j=>j!==i)
 closeSheet();update()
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
 $('#dateNote').textContent=!k||k<todayKey()?'请选择今天或以后的日期':dayText(k)+(state.plans[k]&&moving!==k?' · 会合并到当天的计划，沿用当天人数。':' · 自动列入当天的买菜清单。')
}
function saveSchedule(){
 const k=$('#planDate').value
 if(!k||k<todayKey())return notify('请选择今天或以后的日期')
 const target=state.plans[k]
 state.plans[k]={ids:[...new Set([...(target?.ids||[]),...scheduleIds])],people:target?.people||state.plans[moving]?.people||state.people}
 if(moving&&moving!==k)delete state.plans[moving]
 showCalendar(k);notify('已加入 '+dayText(k)+' 的买菜清单')
}


