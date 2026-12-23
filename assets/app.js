const $=s=>document.querySelector(s),join=(arr,fn)=>arr.map(fn).join('')
const paths={
calendar:'M4 5h16v16H4ZM8 3v4M16 3v4M4 10h16m-12 4h1m3 0h1m3 0h1m-9 3h1m3 0h1',
heart:'M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z',
plus:'M5 12h14M12 5v14',minus:'M5 12h14',tick:'m4 12 5 5 11-11',x:'m6 6 12 12M6 18 18 6',
person:'M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21v-2a8 6 0 0 1 16 0v2Z',
time:'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2',
bag:'M5 8h14l2 13H3ZM8 10V7a4 4 0 0 1 8 0v3',
fridge:'M5 10h14M8 6v1M8 13v3M7 2h10q2 0 2 2v15q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM8 21v1m8-1v1',
bowl:'M2 11h20c-1 12-19 12-20 0ZM8 21h8M7 8c2-2-2-3 0-5M12 7c2-2-2-3 0-5M17 8c2-2-2-3 0-5',
arrow:'m9 5 7 7-7 7',share:'M5 14v6h14v-6M12 15V2m-5 5 5-5 5 5',
search:'M10 3a7 7 0 1 0 .01 0M15 15l6 6',book:'M4 3h16v18H4ZM9 3v18m3-13h5m-5 4h4'}
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'}
const btn=(label,action,cls='pill',aria='')=>`<button class="${cls}" onclick="${action}" ${aria?'aria-label="'+aria+'"':''}>${label}</button>`
const dish=(i,c='')=>dishes[i].original?sticker(dishes[i],c):`<span role="img" aria-label="${dishes[i].name}" class="dish d${i} ${c}" style="background-position:${[.48,33.5,66.25,99.15][i%4]}% ${[4.8,34.8,64.4,95.1][Math.floor(i/4)]}%"></span>`
const state=Object.assign({plans:{},favFilters:{stage:0,fast:false,style:0,cat:'全部',sub:'全部',query:''},fast:false,style:0,skip:[],temp:[],always:[],pantry:[],stage:0,known:[],people:2,pick:[],fav:[],stock:{},checked:{},log:[],meat:1,veg:2,soup:1},JSON.parse(localStorage.getItem('dinner1')||'{}'))
const save=()=>localStorage.setItem('dinner1',JSON.stringify(state))
let page=0,mode=0,cat='全部',sub='全部',query='',suggest=[],timer,fortune=0
const names=['选菜','买菜','冰箱','我的','日历'],modes=['自己挑','帮我搭配','抽支食签']
const toggle=(a,i)=>a.includes(i)?a.filter(x=>x!==i):a.concat(i)
function notify(t){clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',1800)}
function modal(title,body){
 $('#overlay').innerHTML=`<section class="sheet"><div class="bar"><h2>${title}</h2>${btn(icon('x'),'closeSheet()','round','关闭')}</div>${body}</section>`
 document.body.style.overflow='hidden';document.querySelector("#toast").textContent=''
}
function closeSheet(){$('#overlay').innerHTML='';document.body.style.overflow=''}
$('#overlay').onclick=e=>{if(e.target===$('#overlay'))closeSheet()}
function goBack(){if($('#viewer'))exitPhoto();else if($('.sheet'))closeSheet();else if(page===5)go(3);else if(page)go(0);else if(mode||cat!='全部'||sub!='全部'||query){mode=0;filter('全部')}else if(state.stage)selectStage(0);else return false;return true}
document.onkeydown=e=>{if(e.key==='Escape')goBack()}
function go(i){closeSheet();page=i;draw();window.scrollTo(0,0)}
function browse(){limit=24;mode=0;cat=sub='全部';query='';go(0)}
function qty(k,n){return n+' '+materials[k].unit}
function scale(k,n,people=state.people){return Math.ceil(n*people/2)}
function list(ids=state.pick,people=state.people){
 let t={}
 ids.forEach(i=>dishes[i].items.forEach(([k,n])=>{let a=t[k]||(t[k]={k,n:0,ids:[]});if(dishes[i].original)a.fixed=(a.fixed||0)+n*(materials[k].g!==5&&dishes[i].source.per.includes(materials[k].n)?people:1);else a.n+=n;a.ids.push(i)}))
 return Object.values(t).map(a=>{let k=a.k,total=scale(k,a.n,people)+(a.fixed||0),have=materials[k].g===5?0:state.stock[k]||0,pantry=haveSpice(materials[k].n),need=pantry?0:Math.max(0,total-have)
 return {...a,...materials[k],total,have,need,pantry,done:need>0&&state.checked[k]===(materials[k].g===5?a.ids.join(','):need)}})
}
function update(){const keep={};list().filter(a=>a.done).forEach(a=>keep[a.k]=state.checked[a.k]);state.checked=keep;save();draw()}
function pick(i){state.pick=toggle(state.pick,i);closeSheet();update()}
function favorite(i){state.fav=toggle(state.fav,i);save();draw()}
function header(title,tag,side=''){
 return `<div class="bar"><div><div class="label">${tag}</div><h1>${title}</h1></div>${side||btn(icon('person')+state.people+' 人食 ⌄','settings()')}</div>`
}
function draw(){
 let y=scrollY
 $('main').innerHTML=[home,shopping,fridge,mine,calendar,favorites][page]()
 const count=list().filter(a=>a.need&&!a.done).length
 $('footer').innerHTML=(state.pick.length&&page!==1?btn(`<span class="row">${icon('bag')}已选 ${state.pick.length} 道 <small>待买 ${count} 样</small></span><span class="row">买菜清单 ${icon('arrow')}</span>`,'go(1)','bar basket'):page===1&&list().some(a=>a.done&&(a.g!==5||isSpice(a.n)))?btn('买好了，分类入库（'+list().filter(a=>a.done&&(a.g!==5||isSpice(a.n))).length+'）','putAway()','basket'):'')+`<nav>${join([0,1,4,2,3],i=>btn(icon(['bowl','bag','fridge','book','calendar'][i])+names[i],i===4?'calDay=todayKey();go(4)':'go('+i+')',i===(page===5?3:page)?'active':''))}</nav>`
 let sc=$('.scroll .chosen');if(sc)sc.parentElement.scrollLeft=Math.max(0,sc.offsetLeft-sc.parentElement.clientWidth/2)
 window.scrollTo(0,y)
}
function card(i){
 let d=dishes[i],on=state.pick.includes(i),fav=state.fav.includes(i)
 return `<article class="card ${on?'selected':''}">${btn(dish(i),'detail('+i+')','photo',d.name+'做法')}${btn(icon('heart'),'favorite('+i+')','heart '+(fav?'love':''),fav?'取消收藏':'收藏')}<div class="bar info">${badge(d)}${btn(d.name+infoLabel(d),'detail('+i+')','')}${btn(icon(on?'tick':'plus'),'manualPick('+i+')','round plus',(on?'移除':'添加')+d.name)}</div>${learnButton(i)}</article>`
}
function filter(c,s='全部'){limit=24;if(page===5){Object.assign(favChoice(),{cat:c,sub:s,query:''});save()}else{cat=c;sub=s;query=''}draw()}
function search(){
 modal('找一道菜',`<form class="row space" onsubmit="event.preventDefault();setQuery($('#q').value.trim())"><input class="grow" id="q" placeholder="菜名或食材，例如鸡蛋" maxlength="20"><button class="pill chosen">搜索</button></form><button onclick="bulk()" class="green space">批量标记我会做的菜 ›</button>`)
 $('#q').focus()
}
function home(){
 const today=new Date()
 let head=header('今晚<em>吃什么</em>？',today.getMonth()+1+' 月 '+today.getDate()+' 日　星期'+'日一二三四五六'[today.getDay()])+
 `<div class="mode">${join(modes,(n,i)=>btn(n,'mode='+i+';suggest=[];draw()',i===mode?'active':''))}</div>`
 head+=stageBar()+filters();if(mode)return head+recommend()
 return head+catalogView()
}
function empty(t){return `<div class="empty"><div class="row" style="justify-content:center">${dish(1,'mini')}</div><h3>${t}</h3>${btn('去选菜','browse()','pill chosen')}</div>`}
function detail(i){
 const d=dishes[i]
 modal(d.name,`<div style="max-width:245px;margin:auto;justify-content:center" class="row center">${dish(i,'pop')}</div>${dishFacts(d)}${btn(icon("calendar")+" 计划哪天吃","schedule(["+i+"])","pill planAction wide")}<div class="bar"><b class="green">${stage(i)===1?'我的拿手菜':stages[stage(i)]}</b>${learnButton(i,true)}</div>${exclusionControls(i)}${d.original?libraryDetails(d):`<div class="bar space"><h3>${state.people} 人份食材</h3><small>${d.sub} · 简版约 ${d.time} 分钟</small></div><div class="wrap space">${join(d.items,([k,n])=>ingredient(k,scale(k,n)))}</div>${gallery(i)}<h3 class="space">做法</h3>${join(d.steps,(s,j)=>'<div class="step"><b>0'+(j+1)+'</b>'+s+'</div>')}${book(i)}`}${cookActions(i)}`)
}
function settings(){
 modal('这顿怎么吃',`<div class="note space">人数用于家常版用量换算，原谱只换算明确的每人定量，下面的搭配用于推荐和抽签。</div>${join([['people','用餐人数',1,10],['meat','荤菜',0,4],['veg','素菜（含蛋）',0,4],['soup','汤羹',0,1]],([k,n,min,max])=>`<div class="bar line"><b>${n}</b><div class="row">${btn(icon('minus'),"adjust('"+k+"',-1,"+min+","+max+")",'round','减少'+n)}<b style="width:32px;text-align:center">${state[k]}</b>${btn(icon('plus'),"adjust('"+k+"',1,"+min+","+max+")",'round','增加'+n)}</div></div>`)}${btn('好了','closeSheet()','cta wide space')}`)
}
function adjust(k,delta,min,max){
 if(k!=='people'&&delta<0&&state[k]&&state.meat+state.veg+state.soup===1)return notify('至少留一道菜')
 state[k]=Math.max(min,Math.min(max,state[k]+delta));suggest=[];update();settings()
}
function roll(){
 const prev=suggest.join()
 for(let t=0;t<8;t++){
 suggest=[]
 Object.keys(cats).slice(0,3).forEach((c,j)=>{
 let pool=dishes.filter(d=>d.cat===c&&included(d.id)&&allowed(d.id)&&matchesFilters(d)).map(d=>({id:d.id,score:Math.random()+(mode===1?list([d.id]).filter(a=>a.have&&a.g<3).length*.5:0)}))
 suggest.push(...pool.sort((a,b)=>b.score-a.score).slice(0,[state.meat,state.veg,state.soup][j]).map(d=>d.id))
 })
 if(suggest.join()!=prev)break
 }
 fortune=(fortune+1+Math.floor(Math.random()*3))%4
}
function recommend(){
 if(!suggest.length)roll()
 if(!suggest.length)return rangeSummary()+'<div class="box"><h3>当前条件下没有可搭配的菜</h3><p class="note space">搭配只选荤菜、素菜和汤羹。试试调整荤素数量或筛选条件，忌口仍会保留。</p>'+btn('调整搭配','settings()','pill space')+btn('重置筛选','resetFilters()','pill space')+'</div>'
 return recBody()
}
function accept(){addMenu(suggest)}
function shopping(){
 let all=list(),buy=all.filter(a=>a.need),done=buy.filter(a=>a.done).length
 const head=header('买菜清单','今晚的菜单 · '+state.pick.length+' 道菜')+conflicts()+`<div class="bar space">${pantryButton()}${avoidanceButton()}</div>`
 if(!all.length)return head+empty('选好菜，这里就有清单了')
 return head+`<div class="box"><div class="bar"><h3>今晚吃这些</h3>${btn('＋ 加菜','browse()','green')}</div>${summaryBox(state.pick,state.people)}${btn(icon('calendar')+' 安排整桌到日历','schedule(state.pick)','pill planAction wide')}${join(state.pick,i=>`<div class="bar line">${btn(dish(i,'mini')+dishes[i].name,'detail('+i+')','row grow')}${btn(icon('x'),'manualPick('+i+')','round','移除'+dishes[i].name)}</div>`)}</div>
 ${originalInfo()}<div class="box"><div class="bar"><h2>${buy.length?'还要买 '+(buy.length-done)+' 样':'食材齐啦'}</h2>${buy.length>done?btn(icon('share')+'分享','share()'):''}</div>
 ${buy.length?`<progress value="${done}" max="${buy.length}"></progress><p class="note">已勾选 ${done} / ${buy.length}，已排除家中已有食材和调料</p>`:''}
 ${join(groups,(name,g)=>{let items=buy.filter(a=>a.g===g);return items.length?`<div class="label space">${name}</div>${g===5?'<p class="note">请核对原谱用量。勾选后可把调料放入调料柜，其余只标记已备。</p>':''}${join(items,a=>btn(`<span class="check ${a.done?'on':''}">${a.done?icon('tick'):''}</span>${foodIcon(a.n,a.need,a.unit)}<span class="grow"><b class="${a.done?'done':''}">${a.n}</b><br><small>${pendingLabel(a)}${a.have?' · 已有 '+qty(a.k,a.have):''}</small></span><b>${a.g===5?'核对':qty(a.k,a.need)}</b>`,'check('+a.k+','+a.need+')','row line'))}`:''})}
 ${stockSummary(all)}</div>
 ${btn('做好了，记录这顿饭','finishMeal()','cta wide space')}`
}
function check(k,n){state.checked[k]=state.checked[k]?0:materials[k].g===5?list().find(a=>a.k===k).ids.join(","):n;save();draw()}
function share(){
 let t='今晚吃什么 · '+state.people+' 人份\n'+state.pick.map(i=>dishes[i].name).join('、')+'\n'
 groups.forEach((g,i)=>{let rows=list().filter(a=>a.g===i&&a.need&&!a.done);if(rows.length)t+='\n【'+g+'】\n'+rows.map(a=>'□ '+a.n+' '+amountText(a)).join('\n')+'\n'})
 if(state.pick.some(i=>dishes[i].original))t+='\n原谱用量待核对的项目请参照对应菜谱。'
 if(window.Dinner)Dinner.share(t)
 else modal('分享买菜清单','<textarea readonly style="width:100%;height:45vh;font-size:16px">'+t+'</textarea>'+btn('复制清单',"$('textarea').select();document.execCommand('copy');notify('已复制')",'cta wide'))
}
function finishMeal(){
 modal('记下这顿饭？',`<p class="space">${state.pick.map(i=>dishes[i].name).join('、')}</p><p class="note space">将按用量扣除冰箱库存，保存本次菜单，清空清单和仅这顿的忌口。调料柜和长期偏好保留。缺少的食材按刚好用完处理。</p>${btn('确认做好了','record()','cta wide space')}`)
}
function record(){
 const usage=list().filter(a=>!isSpice(a.n)&&a.g!==5).map(a=>[a.k,a.total])
 completeMeal(state.pick.slice(),usage,true)
}
function fridge(){
 let stored=materials.map((m,k)=>k).filter(k=>state.stock[k])
 return header('我的冰箱','家里有 '+stored.length+' 样食材',btn('＋ 记食材','editStock()','pill chosen'))+pantrySummary()+`<p class="note space">买菜清单会自动减去这里的数量。点食材可修改库存。</p>`+
 (stored.length?join(groups,(n,g)=>{
 let keys=stored.filter(k=>materials[k].g===g)
 return keys.length?`<div class="box"><h3>${n}</h3>${join(keys,k=>btn(`${foodIcon(materials[k].n,state.stock[k],materials[k].unit)}<b class="grow">${materials[k].n}</b>${qty(k,state.stock[k])} ${icon('arrow')}`,'editStock('+k+')','row line'))}</div>`:''}):'<div class="box center">冰箱还是空的，先记下常用食材吧</div>')+
 `<div class="box"><h3>常用食材</h3><div class="wrap space">${join('鸡蛋 番茄 小葱 大蒜 黄瓜 土豆 鸡腿肉'.split(' '),n=>btn('＋ '+n,'editStock('+materials.findIndex(m=>m.n===n)+')'))}</div></div>`
}
function editStock(k=0){
 modal('冰箱现有数量',`<select class="wide space" id="ingredient" onchange="editStock(+this.value)">${join(groups.slice(0,5),(g,j)=>`<optgroup label="${g}">${join(materials,(m,l)=>m.g===j&&!isSpice(m.n)?`<option value="${l}" ${k===l?'selected':''}>${m.n}（${m.unit}）</option>`:'')}</optgroup>`)}</select>
 <div class="row space"><input id="amount" class="grow" type="number" inputmode="numeric" min="0" max="99999" placeholder="输入数量" value="${state.stock[k]||''}">${materials[k].unit}</div>
 <div class="row space">${state.stock[k]?btn('用完了','stock('+k+',0)','cta light'):''}${btn('保存数量','stock('+k+')','cta')}</div>`)
}
function stock(k,n){
 if(n===undefined)n=parseFloat($('#amount').value)
 if(!Number.isInteger(n)||n<0||n>99999)return notify('请输入 0 到 99999 的整数')
 state.stock[k]=n;suggest=[];closeSheet();update();notify('库存已更新')
}
function mine(){
 return header('我的晚餐','好好吃饭手账')+`<div class="bar space">${btn('忌口和不爱吃','avoidance()')}${pantryButton()}</div>`+`<div class="box"><div class="bar"><h3>收藏的菜 · ${state.fav.length}</h3>${btn('筛选收藏 '+icon('arrow'),'go(5)','green')}</div>${state.fav.length?'<div class="grid">'+join(state.fav.slice(0,2),card)+'</div>'+btn('查看全部收藏','go(5)','pill wide space'):'<p class="note space">点菜品右上角的爱心，就能收藏。</p>'}</div>${overview()}
 <div class="box"><div class="bar"><h3>做过的饭 · ${state.log.length}</h3>${btn('查看日历 '+icon('arrow'),'go(4)','green')}</div>${join(state.log.slice(0,3),(l,j)=>`<div class="bar line">${btn(dish(l.ids[0],'mini')+l.date,"showCalendar('"+legacyKey(l.date)+"')",'row grow')}${btn('再吃一次','again('+j+')')}</div>`)}</div><p class="note space">数据仅保存在本机。菜谱来源为 Anduin2017/HowToCook（Unlicense，版本 060a743），共 374 份。素菜分类含蛋类，具体食材请查看菜谱。</p>`
}
function again(j){repeatMenu(j)}
migratePantry()
draw()



