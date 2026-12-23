const fs=require('fs'),sharp=require('sharp')
const root='src/assets/photos/'
fs.mkdirSync('compressed',{recursive:true})
;(async()=>{
const names=fs.readdirSync(root)
let done=0
async function worker(){
 while(names.length){
 let n=names.pop()
 const img=sharp(root+n)
 try{let meta=await img.metadata();if(!['jpeg','png','webp'].includes(meta.format))console.log(n,meta.format)
 await img.rotate().resize(960,960,{fit:'inside',withoutEnlargement:true}).webp({quality:80}).toFile('compressed/'+n+'.webp')
 done++
 }catch(e){console.log('error',n,e.message)}
 }}
 await Promise.all(Array.from({length:4},worker));console.log('photos',done)
})()
