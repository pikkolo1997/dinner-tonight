// 排除项由一次晚餐、长期食材和单道菜三个独立集合组成。
const normalizeFood=s=>s.toLowerCase().replace(/\s+/g,'').replace(/芫荽|香菜叶|胡荽/g,'香菜').replace(/松花蛋|变蛋/g,'皮蛋').replace(/西红柿/g,'番茄').replace(/洋芋|马铃薯/g,'土豆').replace(/花生米/g,'花生').replace(/西蓝花/g,'西兰花').replace(/小米椒/g,'小米辣')
const specials={辣椒:'辣椒|小米辣|朝天椒|辣酱|干辣|泡椒|辣油|辣粉|剁椒',牛肉:'牛肉|牛腩|牛排|牛里脊|牛腱|肥牛|牛柳|牛肩|牛肋',猪肉:'猪肉|五花肉|猪蹄|猪里脊|排骨|梅头肉|猪肘|猪油|培根',鸡肉:'鸡胸|鸡腿|鸡肉|鸡翅|鸡中翅|整鸡|全鸡|仔鸡|鸡爪',鸡蛋:'鸡蛋|蛋黄|蛋白液|蛋清|荷包蛋|煎蛋|蒸蛋|蛋花|蛋羹|炒蛋',大蒜:'蒜',生姜:'姜',海鲜:'海鲜|虾|蟹|鱿鱼|带鱼|鳕鱼|海参|蛏|生蚝|贝类|扇贝|海鱼'}
const foodText=dishes.map(d=>normalizeFood([d.name,d.sub,...d.items.map(([k])=>materials[k].n),...(d.source?.raw||[]),...(d.source?.amount||[]),...d.steps].join('|')))
function matchesFood(i,name){
 const t=normalizeFood(name),text=foodText[i]
 return Object.prototype.hasOwnProperty.call(specials,t)?new RegExp(specials[t]).test(text):text.includes(t)
}
function reasons(i){
 const foods=[...state.temp,...state.always].filter(n=>matchesFood(i,n))
 const skipped=state.skip.some(id=>id===i||foodText[i].includes(normalizeFood(dishes[id].name)))
 return skipped?['不爱吃',...foods]:foods
}
function allowed(i){return !reasons(i).length}
function avoidanceButton(){
 let n=state.temp.length+state.always.length+state.skip.length
 return btn('忌口'+(n?' · '+n:''),'avoidance()','pill avoid '+(n?'alert':''))
}
function flipDish(i,where){
 state.skip=toggle(state.skip,i)
 // 移到底部时，留在原来的位置继续浏览下一道。
 if(wheelIds[wheelAt]===i)keepSeat=true
 suggest=[];save();draw()
 if(where==='sheet')detail(i)
 if(where==='manage')avoidance('skip')
 notify(state.skip.includes(i)?'搭配和抽签将跳过这道菜':'已恢复这道菜')
}
function exclusionControls(i){
 return '<div class="bar space">'+btn(state.skip.includes(i)?'✓ 不爱吃 · 撤销':'不爱吃',"flipDish("+i+",'sheet')",'pill '+(state.skip.includes(i)?'alert':''))+avoidanceButton()+'</div>'+(!allowed(i)?'<p class="alert why">搭配和抽签已跳过 · '+reasons(i).join('、')+'</p>':'')
}
const quickAvoid=['香菜','皮蛋','葱','大蒜','生姜','辣椒','花生','牛肉','猪肉','羊肉','鸡蛋','鱼','虾','海鲜','牛奶','芹菜','蘑菇','豆腐']
let avoidTab='temp'
function avoidance(tab=avoidTab){
 avoidTab=tab
 const buttons=join([['temp','仅这顿'],['always','长期'],['skip','不爱吃']],([key,title])=>btn(title+' '+state[key].length,"avoidance('"+key+"')",key===tab?'active':''))
 const items=state[tab]
 let body=''
 if(tab==='skip'){
  body='<p class="note">在转盘点划线爱心，或在菜谱详情点「不爱吃」，这道菜就不会出现在推荐或食签里。</p>'+join(items,i=>'<div class="bar line">'+dish(i,'mini')+'<b class="grow">'+dishes[i].name+'</b>'+btn('恢复',"flipDish("+i+",'manage')")+'</div>')
 }else{
  body='<p class="note">'+(tab==='temp'?'记录这顿饭后自动清空，关掉应用再回来仍保留。':'每次搭配、抽签都会避开，移除后恢复。')+'</p>'+
  '<div class="wrap space">'+join(items,(n,i)=>btn(n+' ×','dropAvoid('+i+')','pill alert'))+'</div>'+
  '<form class="row space" onsubmit="event.preventDefault();addAvoid()"><input class="grow" id="avoidInput" maxlength="80" placeholder="输入食材，多个用逗号分开"><button class="pill chosen">添加</button></form>'+
  '<div class="wrap space">'+join(quickAvoid,(n,i)=>btn(n,"quickToggle("+i+")",'pill '+(items.includes(n)?'chosen':'')))+'</div>'+
  (tab==='temp'&&items.length?btn('清空这顿的忌口','state.temp=[];refreshAvoid()','green space'):'')
 }
 modal('饮食偏好','<div class="mode">'+buttons+'</div>'+body+'<p class="note space">自动搭配和食签会避开已标记的菜。手动选菜时仍可查看。按菜名、食材和步骤匹配，可能有遗漏，请核对配料。</p>'+btn('完成','finishAvoid()','cta wide space'))
}
function finishAvoid(){if($('#avoidInput')?.value.trim()&&!addAvoid())return;closeSheet()}
function dropAvoid(i){state[avoidTab].splice(i,1);refreshAvoid()}
function quickToggle(i){
 const n=quickAvoid[i],a=state[avoidTab]
 if(a.includes(n))return dropAvoid(a.indexOf(n))
 addAvoid(n)
}
function addAvoid(text){
 const parts=(text||$('#avoidInput').value).trim().split(/[，,、；;\s]+/).filter(Boolean)
 if(!parts.length||parts.some(n=>!/^[-a-zA-Z0-9\u3400-\u9fff]{1,20}$/.test(n)))return notify('请输入简短的食材名称')
 const target=state[avoidTab]
 let absent=[]
 for(let n of parts){
  n=normalizeFood(n)
  if(avoidTab==='temp'&&state.always.includes(n)){absent.push(n+'已长期避开');continue}
  if(avoidTab==='always')state.temp=state.temp.filter(x=>x!==n)
  if(!target.includes(n))target.push(n)
  if(!dishes.some(d=>matchesFood(d.id,n)))absent.push(n+'未匹配到菜谱')
 }
 refreshAvoid()
 if(absent.length)notify(absent[0])
 return true
}
function refreshAvoid(){suggest=[];save();draw();avoidance()}
function conflicts(ids=state.pick){
 let bad=ids.filter(i=>!allowed(i))
 return bad.length?'<div class="why alert"><b>有 '+bad.length+' 道菜与偏好冲突</b>'+join(bad,i=>'<div>'+dishes[i].name+' · '+reasons(i).join('、')+'</div>')+'</div>':''
}
function manualPick(i){
 if(state.pick.includes(i)||allowed(i))return pick(i)
 modal('这道菜已被避开',conflicts([i])+'<div class="row space">'+btn('返回','closeSheet()','cta light')+btn('仍要加入','pick('+i+')','cta')+'</div>')
}
function repeatMenu(j){
 const ids=state.log[j].ids,keep=ids.filter(allowed)
 if(ids.length!==keep.length){
  modal('已跳过冲突菜品',conflicts(ids)+(keep.length?btn('加入其余 '+keep.length+' 道','addMenu(['+keep.join(',')+'])','cta wide space'):btn('重新选菜','browse()','cta wide space')))
 }else addMenu(keep)
}
function addMenu(ids){state.pick=[...new Set([...state.pick,...ids.filter(allowed)])];suggest=[];update();go(1)}

