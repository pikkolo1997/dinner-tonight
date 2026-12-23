function photosFor(i){return photoIndex[dishes[i].source?.name]||[]}
function photoURL(file){return window.previewPhotos?.[file]||'photos/'+file}
function photoCaption(i,j){
 const [file,step]=photosFor(i)[j]
 return step?'第 '+step+' 步':'原谱实拍'
}
function photoButton(i,j,cls){
 const file=photosFor(i)[j][0]
 return btn('<img loading="lazy" src="'+photoURL(file)+'" alt="'+dishes[i].name+'实拍 '+(j+1)+'"><span>'+(j+1)+'</span>','viewPhoto('+i+','+j+')',cls)
}
function gallery(i){
 const photos=photosFor(i)
 if(!photos.length)return ''
 return '<section class="album"><div class="bar"><h3>实拍图 · '+photos.length+'</h3><small>点图放大'+(photos.length>1?' · 左右滑动':'')+'</small></div><div class="film" id="film">'+join(photos,(_,j)=>photoButton(i,j,'frame'))+'</div></section>'
}
function stepPictures(d,n){
 return join(photosFor(d.id),([file,k],j)=>k===n?photoButton(d.id,j,'stepThumb'):'')
}
let lightTouch=0
function viewPhoto(i,j){
 let viewer=$('#viewer')
 if(!viewer){viewer=document.createElement('div');viewer.id='viewer';document.body.append(viewer)}
 const photos=photosFor(i),len=photos.length
 const advance=step=>viewPhoto(i,(j+step+len)%len)
 viewer.innerHTML='<div class="bar"><b>'+dishes[i].name+'</b>'+btn(icon('x'),'exitPhoto()','round','关闭实拍图')+'</div><img class="fullPhoto" alt="'+dishes[i].name+'" src="'+photoURL(photos[j][0])+'"><div class="bar">'+(len>1?btn(icon('arrow'),'viewPhoto('+i+','+((j+len-1)%len)+')','round prev','上一张'):'')+'<span>'+photoCaption(i,j)+'　'+(j+1)+' / '+len+'</span>'+(len>1?btn(icon('arrow'),'viewPhoto('+i+','+((j+1)%len)+')','round','下一张'):'')+'</div>'
 viewer.ontouchstart=e=>lightTouch=e.touches.length===1?e.touches[0].clientX:null
 viewer.ontouchend=e=>{if(lightTouch===null||e.touches.length||len===1)return;const dx=e.changedTouches[0].clientX-lightTouch;if(Math.abs(dx)>45)advance(dx<0?1:-1)}
 viewer.onkeydown=e=>{if(e.key==='ArrowLeft')advance(-1);if(e.key==='ArrowRight')advance(1)}
 viewer.tabIndex=-1;viewer.focus({preventScroll:true})
}
function exitPhoto(){$('#viewer')?.remove()}

