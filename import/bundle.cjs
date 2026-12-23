const fs=require('fs'),root='src/assets/'
let html=fs.readFileSync(root+'index.html','utf8')
const uri=f=>'data:image/'+(f.endsWith('.png')?'png':'webp')+';base64,'+fs.readFileSync(root+f,'base64')
const pics=Object.fromEntries(fs.readdirSync(root+'img').filter(n=>n.endsWith('.webp')).map(n=>[n.split('.')[0],uri('img/'+n)]))
html=html.replace('dishes.png',()=>uri('dishes.png')).replace('<script src="recipes.js">',()=>'<script>window.offlinePics='+JSON.stringify(pics)+'</script><script src="recipes.js">')
html=html.replace(/<script src="(\w+.js)"><\/script>/g,(_,file)=>'<script>'+fs.readFileSync(root+file,'utf8')+'</script>')
const photos=Object.fromEntries(fs.readdirSync(root+'photos').map(n=>[n,'data:image/webp;base64,'+fs.readFileSync('compressed/'+n+'.webp','base64')]))
fs.writeFileSync('../outputs/Dinner.html',html.replace('</body>',()=>'<script>window.previewPhotos='+JSON.stringify(photos)+'</script></body>'))


