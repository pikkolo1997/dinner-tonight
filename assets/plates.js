const portraits=new Map()
const rims=['青瓷','莓果点点','蓝印花','奶油白','焦糖格纹']
let plateDB,editing
function plated(i,c){
 const {photo,rim}=portraits.get(i)
 return '<span class="porcelain rim'+rim+' '+c+'"><img src="'+photo+'" alt="'+dishes[i].name+'实拍"></span>'
}
function openPlates(){
 if(!plateDB)plateDB=new Promise((resolve,reject)=>{
  const req=indexedDB.open('DinnerPhotos',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('plates')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>resolve(req.result)
 })
 return plateDB
}
async function loadPlates(){
 if(!window.indexedDB)return
 try{
  const db=await openPlates()
  const request=db.transaction('plates').objectStore('plates').openCursor()
  request.onsuccess=()=>{
   const row=request.result
   if(row){
    portraits.set(row.key,row.value)
    row.continue()
   }else if(portraits.size)draw()
  }
 }catch(e){notify('暂时无法读取本机贴纸')}
}
function plateAction(i,origin){
 const label=portraits.has(i)?'编辑餐盘贴纸':'拍照做贴纸'
 return btn(icon('camera')+label,"openDishPhoto("+i+",'"+origin+"')",'pill plateAction'+(origin==='meal'?'':' wide space'),dishes[i].name+label)
}
function openDishPhoto(i,origin){
 // Return to the same confirmation step without recording a meal or losing manual quantities.
 let resume=()=>detail(i)
 if(origin==='meal')resume=finishMeal
 if(origin==='finish'){
  const amounts=cooking.rows.map(a=>[a.k,$('#used'+a.k).value])
  resume=()=>{
   finishDish(i)
   for(const [k,value] of amounts){
    const input=$('#used'+k)
    if(input){input.value=value;remainder(k,state.stock[k])}
   }
  }
 }
 editPlate(i,false,resume)
}
function editPlate(i,justLearned=false,resume=null){
 const saved=portraits.get(i)
 editing={i,resume,rim:saved?.rim||0,photo:saved?.photo,zoom:1,x:0,y:0}
 modal(justLearned?'学会啦！留张纪念吧':'我的餐盘贴纸',`
 <div class="center space"><b>${dishes[i].name}</b></div>
 <div class="row space">
 ${btn('从相册选',"$('#album').click()",'pill grow')}
 ${btn('拍照',"$('#camera').click()",'pill grow')}
 </div>
 <input id="album" type="file" accept="image/*" hidden onchange="readPlate(this)">
 <input id="camera" type="file" accept="image/*" capture="environment" hidden onchange="readPlate(this)">
 <div class="linen"><div id="plateFace" class="porcelain rim${editing.rim}">
 <canvas width="640" height="640" id="crop" hidden></canvas>
 <div id="sample">${saved?'<img src="'+saved.photo+'" alt="已保存的照片">':dish(i)}</div></div></div>
 <div id="cropTools" hidden><small>拖动照片调整位置，双指或滑杆缩放</small>
 <input type="range" min="1" max="4" step="0.01" id="zoom" value="1" aria-label="缩放照片" class="wide" oninput="editing.zoom=+this.value;paintCrop()"></div>
 <div class="bar"><b>选个盘子</b><small id="rimName">${rims[editing.rim]}</small></div>
 <div class="rimList">${join(rims,(name,k)=>btn('','selectRim('+k+')','porcelain rim'+k+(editing.rim===k?' pickedRim':''),name))}</div>
 <p class="note">照片仅保存在本机。保存后会替换这道菜的插画。</p>
 ${saved?btn('恢复原插画','removePlate()','green space'):''}
 <div class="row space">${btn(justLearned?'以后再拍':'取消','closeSheet()','cta light')}<button class="cta" id="savePlate" onclick="storePlate()" ${saved?'':'disabled'}>保存贴纸</button></div>`)
}
function selectRim(k){
 editing.rim=k
 $('#plateFace').className='porcelain rim'+k
 $('#rimName').textContent=rims[k]
 Array.from($('.rimList').children).forEach((el,j)=>el.classList.toggle('pickedRim',k===j))
}
async function readPlate(input){
 const file=input.files[0],session=editing
 if(!file)return
 input.value=''
 const url=URL.createObjectURL(file)
 try{
  const img=new Image()
  img.src=url
  await img.decode()
  if(session!==editing||!input.isConnected)return
  Object.assign(session,{img,x:0,y:0,zoom:1})
  $('#sample').hidden=true
  const canvas=$('#crop')
  canvas.hidden=$('#cropTools').hidden=$('#savePlate').disabled=false
  $('#zoom').value=1
  const points=new Map()
  const distance=()=>{const [a,b]=points.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e)}
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>points.delete(e.pointerId)
  canvas.onpointermove=e=>{
   const prev=points.get(e.pointerId)
   if(!prev)return
   if(points.size===1){
    const ratio=canvas.width/canvas.clientWidth
    session.x+=(e.clientX-prev.clientX)*ratio
    session.y+=(e.clientY-prev.clientY)*ratio
    points.set(e.pointerId,e)
   }else{
    const old=distance()
    points.set(e.pointerId,e)
    if(old)session.zoom=Math.min(4,Math.max(1,session.zoom*distance()/old))
    $('#zoom').value=session.zoom
   }
   paintCrop()
  }
  paintCrop()
 }catch(e){notify('读不到这张照片，请换一张试试')}
 finally{URL.revokeObjectURL(url)}
}
function paintCrop(){
 const {img,zoom}=editing,canvas=$('#crop'),side=canvas.width
 const scale=side/Math.min(img.naturalWidth,img.naturalHeight)*zoom
 const w=img.naturalWidth*scale,h=img.naturalHeight*scale
 const clamp=(v,size)=>Math.min((size-side)/2,Math.max((side-size)/2,v))
 editing.x=clamp(editing.x,w);editing.y=clamp(editing.y,h)
 canvas.getContext('2d').drawImage(img,(side-w)/2+editing.x,(side-h)/2+editing.y,w,h)
}
function removePlate(){
 modal('恢复原插画？','<p class="space">将删除这道菜的本机贴纸，保留学会状态和做饭记录。</p><div class="row space">'+btn('取消','closeSheet()','cta light')+btn('确认恢复','storePlate(true)','cta')+'</div>')
}
async function storePlate(remove=false){
 const session=editing
 if(!session||session.busy)return
 session.busy=true
 try{
  const {i,rim}=session
  const value=remove?null:{rim,photo:session.img?$('#crop').toDataURL('image/jpeg',.89):session.photo}
  if(value&&!value.photo)throw Error()
  const db=await openPlates()
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('plates','readwrite'),store=tx.objectStore('plates')
   if(remove)store.delete(i);else store.put(value,i)
   tx.oncomplete=resolve;tx.onabort=reject
  })
  if(remove)portraits.delete(i);else portraits.set(i,value)
  if(session===editing)closeSheet()
  draw();notify(remove?'已恢复原插画':'贴纸已收进菜谱')
 }catch(e){notify('未能保存，请检查本机存储空间')}
 finally{session.busy=false}
}
function plateIds(){
 return [...new Set([...portraits.keys(),...state.known,...state.log.flatMap(l=>l.ids)])]
}
function plateShelf(){
 const ids=plateIds()
 return '<div class="box"><div class="bar"><h3>我的餐盘贴纸 · '+portraits.size+'</h3>'+
 (ids.length?btn('管理贴纸','managePlates()','green'):btn('去选菜','browse()','green'))+'</div>'+
 (portraits.size?'<div class="scroll space">'+join([...portraits.keys()],i=>btn(dish(i,'mini'),'editPlate('+i+')','row',dishes[i].name))+'</div>':
 '<p class="note space">做完菜，点「我已做完 → 拍照做贴纸」，也可以在这里给做过的菜补拍。</p>')+'</div>'
}
function managePlates(){
 const ids=plateIds()
 modal('我的餐盘贴纸',join(ids,i=>btn(dish(i,'mini')+'<b class="grow">'+dishes[i].name+'</b><small>'+(portraits.has(i)?'编辑贴纸':'添加照片')+'</small>'+icon('arrow'),'editPlate('+i+')','row line')))
}
