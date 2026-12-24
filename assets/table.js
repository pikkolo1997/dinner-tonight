// 每个菜名占一格，格高与当前字号同步。
let wheelIds=[], wheelAt=0, wheelFilter='', keepSeat=false
let seatHeight=46
function chefCat(){
 return `<svg class="chef" viewBox="0 0 120 90" fill="#fff9e8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6" aria-hidden="true">
 <path d="M14 23l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM100 9l1 4 5 2-5 2-1 5-2-5-4-2 4-2z" fill="#efbf63"/>
 <g transform="rotate(-7 60 50)"><path d="M31 54Q25 47 31 26L47 36Q57 32 69 36L84 25Q91 44 85 55Q79 69 59 69T31 54Z"/>
 <path d="M44 33L43 25C27 22 37 6 48 12C51 1 68 4 68 12C84 6 87 25 75 26L74 34Q59 30 44 33ZM53 31L51 25M65 31L67 24"/>
 <path d="M47 46v2m21-2v2M53 51q2 5 5 0 3 5 5 0M36 48l-11-4m11 9-12 1m56-6 12-4m-12 9 12 2"/>
 <path d="M39 53h5m28 0h5" stroke="#df8866" stroke-width="4"/></g>
 <path d="M83 69l18-30m-1 2c-9-8 3-17 9-13 7 5-1 18-9 13" fill="#e7ba78"/>
 <path d="M26 63Q52 59 92 63Q89 77 76 81L75 85H45L44 81Q31 77 26 63Z" fill="#bcd2b2"/>
 <path d="M37 70q19 4 44-1M41 65Q38 57 46 58T54 65M66 64Q67 56 74 57T79 64"/>
 </svg>`
}
function chooseMode(i){
 mode=i;suggest=[];limit=24;draw()
}
function dishLabel(d){
 const mark=state.skip.includes(d.id)?'<span class="dislike" role="img" aria-label="不爱吃">'+icon('dislike')+'</span>':
  state.fav.includes(d.id)?'<span class="love" role="img" aria-label="喜欢">'+icon('heart')+'</span>':''
 return '<span class="dishTitle">'+d.name+'</span>'+mark
}
function wheelView(pool){
 const skipped=new Set(state.skip)
 if(skipped.size)pool.sort((a,b)=>Number(skipped.has(a.id))-Number(skipped.has(b.id)))
 // Only keep the current dish on unrelated redraws, such as a favorite or cloth change.
 const criteria=JSON.stringify([cat,sub,query,state.order,state.range,state.stage,state.fast,state.ready,state.style])
 const last=wheelAt&&criteria===wheelFilter?wheelIds[wheelAt]:undefined
 wheelFilter=criteria
 wheelIds=pool.map(d=>d.id)
 wheelAt=keepSeat&&last!==undefined?Math.min(wheelAt,pool.length-1):Math.max(0,wheelIds.indexOf(last))
 keepSeat=false
 return '<div class="turntable"><div class="names" aria-label="上下滑动选菜" onscroll="moveTable(this)">'+
 join(pool,(d,j)=>btn(dishLabel(d),'seat('+j+')',j===wheelAt?'focusDish':''))+
 '</div><div class="swipeNote"><svg viewBox="0 0 110 56" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 39Q47 5 86 22L78 12M86 22L73 25M91 33L95 44 105 46 95 48 92 55 90 48 82 45 89 43Z"/><path fill="#efb977" d="M25 4l3 7 7 3-7 2-3 6-2-6-7-2 7-3z"/></svg>上下滑，选道菜</div><div class="cloth fabric'+(state.fabric||0)+'" aria-hidden="true"></div><div class="plates"></div></div><article id="seatInfo">'+seatInfo(wheelIds[wheelAt])+'</article>'
}
function seatInfo(i){
 const on=state.pick.includes(i),d=dishes[i]
 return '<div class="bar"><div class="grow"><h3>'+d.name+'</h3><small>'+(canCook(i)?'可直接做 · ':!allowed(i)?'已避开 · ':'')+timeStr(d.minutes)+' · 约 '+d.kcal+' 大卡</small></div>'+
 btn(icon('dislike'),'flipDish('+i+')','round dislike '+(state.skip.includes(i)?'avoided':''),state.skip.includes(i)?'撤销不爱吃':'不爱吃')+
 btn(icon('heart'),'favorite('+i+')','round '+(state.fav.includes(i)?'love':''),'收藏')+
 btn('看做法','detail('+i+')')+'</div>'+
 (state.ready&&!canCook(i)?'<div class="shortfall">'+missingFor(i)+'</div>':'')+
 '<div class="row space">'+
 btn(stage(i)===1?'我的贴纸':'我会做',stage(i)===1?'editPlate('+i+')':'learn('+i+')','cta light')+
 btn(on?'移出菜单':'＋ 加入菜单','manualPick('+i+')','cta')+'</div>'
}
function seat(j){
 const names=$('.names')
 if(j===wheelAt)return detail(wheelIds[j])
 names.scrollTo({top:j*seatHeight,behavior:'smooth'})
}
function mountTable(){
 const names=$('.names')
 if(!names)return
 seatHeight=names.firstElementChild.offsetHeight || (state.largeText?66:46)
 // Mouse dragging supplements native touch scrolling and the mouse wheel.
 let drag
 names.onpointerdown=e=>{
  if(e.pointerType==='mouse'&&e.button===0)drag={y:e.clientY,top:names.scrollTop}
 }
 names.onpointermove=e=>{
  if(!drag||!e.buttons)return
  const dy=drag.y-e.clientY
  if(!drag.moved&&Math.abs(dy)<5)return
  drag.moved=true
  names.setPointerCapture(e.pointerId)
  names.style.scrollSnapType='none'
  names.scrollTop=drag.top+dy
 }
 names.onpointerup=names.onpointercancel=()=>{
  if(drag?.moved)names.style.scrollSnapType=''
  drag=null
 }
 names.scrollTop=wheelAt*seatHeight
 moveTable(names)
}
function moveTable(names){
 if(!names.isConnected)return
 const pos=Math.max(0,Math.min(wheelIds.length-1,names.scrollTop/seatHeight))
 const j=Math.round(pos)
 if(j!==wheelAt){
  names.children[wheelAt].className=''
  names.children[j].className='focusDish'
  wheelAt=j
  $('#seatInfo').innerHTML=seatInfo(wheelIds[j])
 }
 $('.swipeNote').style.opacity=Math.max(0,1-pos)
 const tray=$('.plates')
 if(tray.dataset.at!==String(j)){
  tray.dataset.at=j
  tray.innerHTML=join(wheelIds.slice(Math.max(0,j-2),j+3),(i,k)=>{
   const index=Math.max(0,j-2)+k
   return btn(dish(i),'seat('+index+')','seat',dishes[i].name)
  })
 }
 $('.cloth').style.transform='rotate('+(pos*66)+'deg)'
 Array.from(tray.children).forEach((el,k)=>{
  const delta=Math.max(0,j-2)+k-pos
  el.style.transform='rotate('+(-delta*66)+'deg) translateX(-81%) rotate('+(delta*52)+'deg) scale('+(1-.18*Math.min(1,Math.abs(delta)))+')'
 })
}

const fabrics=['暖阳格纹','抹茶小格','樱桃波点','海盐条纹','雏菊花园','月光亚麻']
function clothButton(){
 return btn('<span class="swatch fabric'+(state.fabric||0)+'"></span>桌布','clothSheet()','clothButton','换桌布')
}
function clothSheet(){
 modal('换一块桌布','<div class="clothChoices space">'+join(fabrics,(name,i)=>
  btn('<span class="swatch fabric'+i+'"></span>'+((state.fabric||0)===i?'✓ ':'')+name,'setCloth('+i+')',(state.fabric||0)===i?'green':''))+'</div>')
}
function setCloth(i){
 state.fabric=i;save();closeSheet();draw()
}
