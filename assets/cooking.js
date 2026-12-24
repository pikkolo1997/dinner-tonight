function startCooking(){
 if(state.pick.length===1)return detail(state.pick[0])
 modal('先做哪道菜？','<p class="note space">点菜名看做法，做完后再确认扣减库存。</p>'+
  join(state.pick,i=>btn(dish(i,'mini')+'<b class="grow">'+dishes[i].name+'</b>'+icon('arrow'),'detail('+i+')','row line'))+
  btn('查看整桌清单','go(1)','cta light wide space'))
}
function cookActions(i){
 const inMenu=state.pick.includes(i),already=dayLogs(todayKey()).some(l=>l.ids.includes(i))
 return '<div class="cookBar">'+btn(inMenu?'移出菜单':'加入菜单','manualPick('+i+')','cta light')+btn(icon('tick')+(already?'今天已做':'我已做完'),'finishDish('+i+')','cta')+'</div>'
}
let cooking=null
function finishDish(i){
 const repeated=dayLogs(todayKey()).some(l=>l.ids.includes(i))
 const rows=list([i]).filter(a=>a.g!==5&&!isSpice(a.n)&&a.have>0)
 cooking={i,rows}
 modal(repeated?'今天已记录过这道菜':'我已做完',
 '<div class="row space">'+dish(i,'mini')+'<b class="grow">'+dishes[i].name+'</b>'+btn(state.people+' 人份 ⌄','cookSize()')+'</div>'+
 plateAction(i,'finish')+
 (repeated?'<p class="alert why">再次确认会新增一次做饭记录，并再扣一次库存。</p>':'')+
 '<p class="note space">只记录这道菜，按实际用量扣库存。调料柜和其他未做的菜保留。</p>'+
 (rows.length?'<div class="bar space"><h3>冰箱库存</h3><small>中间填实际用量</small></div>'+
 join(rows,a=>'<div class="consume"><div>'+foodIcon(a.n)+'<b>'+a.n+'</b></div><div class="row"><span>'+a.have+'</span> − <input type="number" step="1" min="0" max="99999" inputmode="numeric" aria-label="'+a.n+'实际用量" value="'+a.total+'" id="used'+a.k+'" oninput="remainder('+a.k+','+a.have+')"> = <strong id="left'+a.k+'">'+Math.max(0,a.have-a.total)+'</strong> '+a.unit+'</div></div>')+
 '<p class="note">库存不足时最低扣至 0，不生成负数。</p>':'<p class="why note">没有可扣的定量库存，这次只记到日历。</p>')+
 (state.undoMeal?.ids.includes(i)?btn('撤销上次完成','undoCook()','green space'):'')+
 btn(repeated?'确认又做了一次':'确认完成并记录','commitDish()','cta wide space'))
}
function cookSize(){
 const i=cooking.i
 modal('这次做了几人份？','<p class="note space">同步调整本餐人数和剩余买菜清单。</p><div class="wrap space">'+join(Array.from({length:10},(_,j)=>j+1),n=>btn(n+' 人','state.people='+n+';suggest=[];update();finishDish('+i+')','pill '+(n===state.people?'chosen':'')))+'</div>')
}
function remainder(k,n){$('#left'+k).textContent=Math.max(0,n-Number($('#used'+k).value))}
function commitDish(){
 if(!cooking||!$('.sheet'))return
 const {i,rows}=cooking,usage=[]
 for(const a of rows){
  const el=$('#used'+a.k)
  if(!el||!el.validity.valid||el.value==='')return notify('请填写非负整数用量')
  usage.push([a.k,Number(el.value)])
 }
 cooking=null
 completeMeal([i],usage,state.pick.includes(i)&&state.pick.length===1)
}
function completeMeal(ids,usage,end,people=state.people){
 if(!ids.length)return
 const date=todayKey(),token=Date.now(),used={}
 for(const [k,n] of usage){
  used[k]=Math.min(state.stock[k]||0,n)
  state.stock[k]=(state.stock[k]||0)-used[k]
 }
 const plan=state.plans[date]
 state.undoMeal={token,ids,used,date,menu:state.pick.slice(),autoPick:state.autoPick?.slice(),plan:plan?{ids:plan.ids.slice(),people:plan.people}:null,temp:end?state.temp.slice():[],checks:{...state.checked}}
 removeCooked(date,ids)
 state.log.unshift({ids:ids.slice(),date,people,token})
 state.pick=state.pick.filter(i=>!ids.includes(i))
 if(end)state.temp=[]
 calDay=date;suggest=[];closeSheet();page=4;update();window.scrollTo(0,0)
 notify('已记入今天的日历')
}
function undoCook(){
 const a=state.undoMeal
 if(!a||!state.log.some(l=>l.token===a.token))return notify('记录已修改，无法撤销')
 state.log=state.log.filter(l=>l.token!==a.token)
 Object.entries(a.used).forEach(([k,n])=>state.stock[k]=(state.stock[k]||0)+n)
 state.pick=[...new Set([...a.menu.filter(i=>a.ids.includes(i)||state.pick.includes(i)),...state.pick])]
 if(a.plan){
  if(a.date===todayKey())state.autoPick=[...new Set([...(state.autoPick||[]),...(a.autoPick||[])])]
  const p=state.plans[a.date]
  const restore=a.plan.ids.filter(i=>a.ids.includes(i))
  if(restore.length)state.plans[a.date]={people:p?.people||a.plan.people,ids:[...new Set([...(p?.ids||[]),...restore])]}
 }
 state.temp=[...new Set([...a.temp,...state.temp])].filter(n=>!state.always.includes(n))
 state.checked={...a.checks,...state.checked}
 state.undoMeal=null;calDay=a.date;suggest=[];closeSheet();page=4;update();window.scrollTo(0,0);notify('已撤销并恢复扣除的库存')
}
function undoEntry(){
 const a=state.undoMeal
 if(!a||a.date!==calDay||!state.log.some(l=>l.token===a.token))return ''
 return '<div class="bar undoMeal"><small>最近完成 · '+dishes[a.ids[0]].name+(a.ids.length>1?'等 '+a.ids.length+' 道':'')+'</small>'+btn('撤销并恢复库存','undoCook()','green')+'</div>'
}

