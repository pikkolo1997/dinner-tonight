const houseKcal={3:150,4:2120,6:510,7:415,8:780,11:410,15:565}
for(const d of dishes){
 const meta=d.source?stats[d.source.name]:null
 d.minutes=meta?meta[0]:Number(d.time)
 d.kcal=meta?meta[1]:houseKcal[d.id]
 d.light=d.kcal<=400&&/^(荤菜|素菜|汤羹|主食|早餐)$/.test(d.cat==='更多'?d.sub:d.cat)&&!/炸|红烧|糖醋|拔丝|甜辣|油泼|油焖|火锅|干锅|干煸|糖拌|黄油|猪油|辣油|水煮鱼|水煮肉片|油酥|油条|酥肉|油煎/.test(d.name)
}
function timeStr(n){return n<120?n+' 分钟':Math.floor(n/60)+' 小时'+(n%60?n%60+' 分':'')}
function matchesFilters(d){return withinRange(d)&&(!viewFilters().fast||d.minutes<=20)&&(!viewFilters().style||(viewFilters().style===1?d.light:mealType(d)==='家常菜'))}
function filters(){
 return '<div class="filters">'+btn('20 分钟内','fastToggle()','pill '+(viewFilters().fast?'chosen':''))+
 '<select aria-label="菜品类型" class="pill '+(viewFilters().style?'chosen':'')+'" onchange="changeStyle(+this.value)">'+join(['全部餐型','轻食参考','家常菜'],(s,i)=>'<option value="'+i+'" '+(viewFilters().style===i?'selected':'')+'>'+s+'</option>')+'</select>'+avoidanceButton()+'</div>'
}
function fastToggle(){viewFilters().fast=!viewFilters().fast;newFilter()}
function changeStyle(s){viewFilters().style=s;newFilter()}
function newFilter(){suggest=[];limit=24;save();draw()}
function resetFilters(){state.range={};state.order='';state.stage=state.style=0;state.fast=false;suggest=[];save();browse()}
function infoLabel(d){
 return '<small>'+icon('time')+timeStr(d.minutes)+'</small><small class="kcal">约 '+d.kcal+' 大卡</small>'
}
function mealType(d){return d.light?'轻食参考':d.cat==='更多'?d.sub:'家常菜'}
function dishFacts(d){
 const t=d.source?'HowToCook 原谱估值，份量因菜谱而异，不按就餐人数折算。':'按家常版两人份整道菜粗估。'
 return '<div class="facts"><b>'+timeStr(d.minutes)+'</b><b>约 '+d.kcal+' 大卡</b><b>'+mealType(d)+'</b></div><details class="estimate"><summary>估算口径与餐型说明</summary>'+t+' 不是每人热量。用时参考备菜到出锅，区间取较长时间，模糊或缺失时长按做法估计。解冻、泡发等准备请看步骤。轻食参考按菜谱热量不超过 400 大卡筛选主菜、汤、主食或早餐，并排除部分重油甜味做法，仅供选菜。'+(d.source&&!d.original?' 下方家常简版的用量、时间可能与原谱不同。':'')+'</details>'
}
function badge(d){return '<span class="kind '+(!allowed(d.id)?'alert':d.light?'lite':'')+'">'+(!allowed(d.id)?'已避开':mealType(d))+'</span>'}


