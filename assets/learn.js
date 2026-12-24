const stages=['全部','已学会','没做过','练习中']
let limit=24
function stage(i){return state.known.includes(i)?1:state.log.some(l=>l.ids.includes(i))?3:2}
function included(i){return !viewFilters().stage||stage(i)===viewFilters().stage}
function learn(i,inSheet=false){
 state.known=toggle(state.known,i)
 save()
 if(state.stage)suggest=[]
 const y=$('.sheet')?.scrollTop
 draw()
 if(state.known.includes(i)&&!portraits.has(i))return editPlate(i,true)
 if(inSheet){detail(i);$('.sheet').scrollTop=y}
 notify(state.known.includes(i)?'学会了 · '+dishes[i].name:'已移到「'+stages[stage(i)]+'」')
}
function learnButton(i,inSheet=false){
 const known=stage(i)===1
 return btn(known?icon('tick')+'已学会':'我会做','learn('+i+','+inSheet+')','master '+(known?'mastered':''),(known?'取消学会':'标为已学会')+dishes[i].name)
}
let mineStage=1,mineLimit=12
function selectStage(v){
 if(page===3){mineStage=v;mineLimit=12;draw();return}
 if((page===0||page===5)&&$('.sheet')){viewFilters().stage=v;newFilter();filterSheet();return}
 state.stage=v;limit=24;suggest=[];save();go(0)
}
function stageBar(){
 const shown=page===5?state.fav.map(i=>dishes[i]):dishes
 const counts=[shown.length,0,0,0]
 shown.forEach(d=>counts[stage(d.id)]++)
 return '<div class="stages">'+join(stages,(s,j)=>btn(s+' <span>'+counts[j]+'</span>','selectStage('+j+')',(page===3?mineStage:viewFilters().stage)===j?'current':''))+'</div>'
}
function overview(){
 const pool=dishes.filter(d=>!mineStage||stage(d.id)===mineStage)
 const items=join(pool.slice(0,mineLimit),d=>btn(dish(d.id,'mini')+'<span>'+d.name+'</span>','detail('+d.id+')','skillDish'))
 const more=pool.length>mineLimit?btn('继续看 · 还剩 '+(pool.length-mineLimit)+' 道','mineLimit+=12;draw()','pill wide space'):''

 return '<div class="box"><div class="bar"><h3>我的拿手菜</h3>'+btn('批量标记 '+icon('arrow'),"bulk()",'green')+'</div><p class="note space">点「我会做」标为已学会，再点可撤销。记录过但还没标记的菜会放进「练习中」。</p>'+stageBar()+(items?'<div class="skills">'+items+'</div>'+more:'<p class="note center space">暂时没有「'+stages[mineStage]+'」的菜</p>')+'</div>'
}
function timeLabel(d){return d.original?d.sub+' · '+(d.source.level>0?('★'.repeat(Math.min(5,d.source.level))):'原谱'):icon('time')+d.time+' 分钟'}
function book(i){
 const d=dishes[i],r=d.source
 if(!r)return ''
 const rows=a=>join(a,s=>'<p>'+s+'</p>')
 return '<div class="source"><div class="label">HowToCook · '+r.name+'</div><details '+(d.original?'open':'')+'><summary>原谱食材、工具和用量</summary><p>'+r.raw.join('、')+'</p><h3>用量说明</h3>'+rows(r.amount)+'</details>'+
 (d.original?'':'<details><summary>原谱做法</summary>'+join(r.steps,(s,j)=>'<p>'+s+'</p>'+stepPictures(d,j+1))+'</details>')+
 (r.extra.length?'<details><summary>原谱补充说明</summary>'+rows(r.extra)+'</details>':'')+'</div>'
}
function originalInfo(menu=state.pick){
 let ids=menu.filter(i=>dishes[i].original)
 if(!ids.length)return ''
 return '<div class="note space">明确标注每人用量的定量食材随人数调整，其余按原谱一份。可识别的用量范围按下限计算，其他单位和可选项请核对。点菜名查看完整说明。</div>'+join(ids,i=>'<details class="source"><summary>'+dishes[i].name+' · 核对原谱用量</summary>'+join(dishes[i].source.amount,t=>'<p>'+t+'</p>')+'</details>')
}
function amountText(a){
 if(a.g!==5)return qty(a.k,a.need)
 return a.ids.map(i=>dishes[i].source.shopping[a.n]||'见原谱').join(' + ')
}
function pendingLabel(a){
 return a.g===5?a.ids.map(i=>dishes[i].name+' '+(dishes[i].source.shopping[a.n]||'见原谱')).join('、'):a.ids.map(i=>dishes[i].name).join('、')
}
function libraryDetails(d){
 return recipeSupplies(d)+'<div class="note space">明确的每人定量随人数调整，其余按原谱一份。用量范围按最低量计算，可选原料和替代项请按需取舍。</div>'+book(d.id)+gallery(d.id)+'<h3 class="space">做法</h3>'+join(d.steps,(s,j)=>'<div class="step"><b>'+String(j+1).padStart(2,'0')+'</b><span class="grow">'+s+stepPictures(d,j+1)+'</span></div>')
}
function stagesEmpty(){
 return '<div class="box center"><h3>'+(state.stage===1?'这里还没有拿手菜':state.stage===3?'这里还没有练习中的菜':'没有符合条件的菜')+'</h3><p class="note space">'+(state.stage===1?'在菜品上点「我会做」，或到「我的」批量标记。':state.stage===3?'记录做过的饭后，还没标为学会的菜会出现在这里。':'换个分类或搜索词试试。')+'</p>'+btn('查看全部菜谱','resetFilters()','pill chosen space')+'</div>'
}


function bulk(){
 modal('批量标记', '<p class="note space">勾选会做的菜，取消勾选即可撤销。每次修改自动保存。</p><div class="row space"><input id="bulkQuery" class="grow" type="search" placeholder="搜菜名或食材" oninput="bulkRows()"><select id="bulkCat" onchange="bulkRows()"><option>全部</option>'+Object.keys(cats).map(c=>'<option>'+c+'</option>').join('')+'</select></div><div class="bar line"><b id="bulkCount"></b>'+btn('完成','finishBulk()','pill chosen')+'</div><div id="bulkRows" style="overflow:auto;height:52vh;overscroll-behavior:contain"></div>')
 bulkRows()
}
function bulkRows(){
 let q=$('#bulkQuery').value.trim().replaceAll('西红柿','番茄'),c=$('#bulkCat').value
 let rows=dishes.filter(d=>(c==='全部'||c===d.cat)&&(!q||d.name.replaceAll('西红柿','番茄').includes(q)||d.items.some(([k])=>materials[k].n.includes(q))))
 $('#bulkRows').innerHTML=join(rows,d=>'<button class="row line" onclick="toggleKnown('+d.id+',this)"><span class="grow">'+d.name+'</span><small>'+d.sub+'</small><span class="check '+(state.known.includes(d.id)?'on':'')+'">'+(state.known.includes(d.id)?icon('tick'):'')+'</span></button>')||'<p class="note space">没找到相符的菜</p>'
 $('#bulkRows').scrollTop=0
 $('#bulkCount').textContent='已学会 '+state.known.length+' 道'
}
function toggleKnown(i,el){
 state.known=toggle(state.known,i);suggest=[];save()
 let known=state.known.includes(i),check=el.querySelector('.check')
 check.classList.toggle('on',known);check.innerHTML=known?icon('tick'):''
 $('#bulkCount').textContent='已学会 '+state.known.length+' 道'
 draw()
}
function finishBulk(){closeSheet();if(page===3)return selectStage(1);mode=0;cat=sub='全部';query='';selectStage(state.known.length?1:0)}

