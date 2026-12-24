const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

function loadApp(){
  const elements = {'main':{}, 'footer':{}, '#overlay':{}, '#toast':{}}
  const saved = {}
  const ctx = vm.createContext({
    window:{scrollTo(){}}, scrollY:0,
    document:{body:{style:{}}, querySelector:s=>elements[s] || null},
    localStorage:{getItem:k=>saved[k], setItem:(k,v)=>saved[k]=v},
    setTimeout(){}, clearTimeout(){}
  })
  const read = name=>fs.readFileSync(path.join(__dirname,'../assets',name),'utf8')
  for(const [,name] of read('index.html').matchAll(/<script src="([^"]+)"/g)){
    vm.runInContext(read(name),ctx,{filename:name})
  }
  return {run:code=>vm.runInContext(code,ctx), saved, elements}
}

test('支持别名和空格，完整名称优先，排除调料和待核对项',()=>{
  const {run} = loadApp()
  assert.equal(run("materials[stockMatches(' 西红 柿 ')[0]].n"),'番茄')
  assert.equal(run("materials[stockMatches('马铃薯')[0]].n"),'土豆')
  assert.ok(run("stockMatches('').every(k=>materials[k].g<5&&!isSpice(materials[k].n))"))
  assert.match(run("stockOptions('不存在的食材')"),/没有匹配/)
  assert.match(run("stockOptions('鸡蛋')"),/个/)
  assert.match(run("stockOptions('鸡蛋')"),/克/)
})

test('按单位保存，库存变更重新计算买菜缺额并取消原勾选',()=>{
  const {run,saved,elements} = loadApp()
  run(`const egg=unit=>stockMatches('鸡蛋').find(k=>materials[k].n==='鸡蛋'&&materials[k].unit===unit)
       const k=egg('个'), grams=egg('克')
       state.pick=[dishes.find(d=>d.name==='番茄炒蛋').id]
       const row=()=>list().find(a=>a.k===k), before=row().need
       check(k,before)`)
  assert.ok(run('row().done'))
  run('stock(grams,50)')
  assert.ok(run('row().done'))
  run('editStock();')
  assert.match(elements['#overlay'].innerHTML,/搜索食材/)
  run('editStock(k);stock(k,1)')
  assert.ok(run('row().need===before-1&&!row().done'))
  assert.equal(JSON.parse(saved.dinner1).stock[run('grams')],50)
  assert.match(run("stockOptions('鸡蛋')"),/已有 1 个/)
  run('stock(k,0)')
  assert.ok(run('row().need===before'))
})

test('分类和搜索可叠加，切换时回到结果顶部',()=>{
  const {run,elements} = loadApp()
  elements['#stockQuery']={value:'西红柿'}
  elements['#stockGroup']={value:'0'}
  const results=elements['#stockResults']={scrollTop:300}
  run('filterStock()')
  assert.match(results.innerHTML,/没有匹配/)
  assert.equal(results.scrollTop,0)
  elements['#stockGroup'].value='1'
  run('filterStock()')
  assert.match(results.innerHTML,/番茄/)
})

test('已有食材按人数、调料、忌口和已选用量判定，默认置顶',()=>{
 const {run,elements}=loadApp()
 run(`function supply(i){
   for(const a of list([i])){
     if(isSpice(a.n))state.pantry.push(a.n)
     else state.stock[a.k]=a.total
   }
 }
 supply(1);draw()`)
 assert.ok(run('canCook(1)'))
 assert.match(elements.main.innerHTML.split('<article')[1],/番茄炒蛋/)
 assert.equal(run('state.people=3;canCook(1)'),false)
 assert.equal(run("state.people=2;state.temp=['鸡蛋'];canCook(1)"),false)
 assert.equal(run("state.temp=[];state.pantry=[];canCook(1)"),false)
 assert.equal(run('supply(1);canCook(54)'),false)
 assert.equal(run('canCook(1,[1])'),true)
 assert.equal(run('const other=dishes.find(d=>d.id!==1&&d.items.some(([k])=>materials[k].n==="鸡蛋"&&materials[k].unit==="个"));canCook(1,[other.id])'),false)
 run('fromFridge()')
 assert.ok(run('state.ready'))
 assert.doesNotMatch(elements.main.innerHTML,/宫保鸡丁做法/)
 assert.match(elements.main.innerHTML,/可直接做/)
})

test('搭配和抽签不会让两道菜共用一份库存',()=>{
 const {run}=loadApp()
 run(`state.ready=true
 state.meat=state.soup=0;state.veg=2
 const pair=dishes.filter(d=>!d.original&&d.cat==='素菜').slice(0,2)
 for(const d of pair)for(const a of list([d.id])){
  if(isSpice(a.n))state.pantry.push(a.n)
  else state.stock[a.k]=Math.max(a.total,state.stock[a.k]||0)
 }
 state.skip=dishes.filter(d=>!pair.includes(d)).map(d=>d.id)`)
 assert.ok(run('pair.every(d=>canCook(d.id))'))
 for(const mode of [1,2]){
  run('mode='+mode+';roll()')
  assert.ok(run('suggest.length>0&&list(suggest).every(a=>!a.need)'))
 }
})

test('餐型和筛选用应用内弹层，收藏筛选独立',()=>{
 const {run,elements}=loadApp()
 assert.doesNotMatch(elements.main.innerHTML,/<select|class="stages"|class="scroll"/)
 run('styleSheet()')
 assert.match(elements['#overlay'].innerHTML,/轻食参考/)
 run('changeStyle(1);state.fav=[1];go(5);changeStyle(2)')
 assert.ok(run('state.style===1&&state.favFilters.style===2'))
 run('filterSheet()')
 assert.match(elements['#overlay'].innerHTML,/熟练度/)
})

test('插画读取失败会调用 Android 资源接口',()=>{
 const {run}=loadApp()
 assert.equal(run(`window.Dinner={illustration:id=>'test-'+id}
 const image={dataset:{art:'52'}}
 recoverArt(image);image.src`),'test-52')
})

test('买菜勾选不能代替入库，备齐后可以直接看做法',()=>{
 const {run,elements}=loadApp()
 run('state.pick=[1];for(const a of list())state.checked[a.k]=a.need;draw()')
 assert.doesNotMatch(elements.footer.innerHTML,/开始做/)
 run('for(const a of list())if(isSpice(a.n))state.pantry.push(a.n);else state.stock[a.k]=a.total;update()')
 assert.match(elements.footer.innerHTML,/开始做/)
 run('startCooking()')
 assert.match(elements['#overlay'].innerHTML,/番茄炒蛋/)
 assert.equal(run('state.log.length'),0)
})

test('转盘按菜名位置选菜，卡片保留原插画恢复路径',()=>{
 const {run,elements}=loadApp()
 assert.match(elements.main.innerHTML,/turntable/)
 run('wheelAt=5;draw()')
 assert.match(elements.main.innerHTML.split('<article')[1],/啤酒鸭/)
 run("portraits.set(5,{rim:2,photo:'data:image/jpeg;base64,AA=='});state.fav=[5];go(5)")
 assert.match(elements.main.innerHTML,/porcelain rim2/)
 assert.match(run("dish(5,'stamp')"),/rim2 stamp/)
 run('portraits.delete(5);draw()')
 assert.match(elements.main.innerHTML,/dish d5/)
})

test('分类下的全部菜按热量、用时排序并回到第一道',()=>{
 const {run,elements}=loadApp()
 run("filter('荤菜')")
 assert.ok(run('wheelIds.length>24&&wheelIds.length===dishes.filter(d=>d.cat==="荤菜").length'))
 for(const key of ['kcal','minutes']){
  for(const direction of [1,-1,0]){
   run("wheelAt=9;orderBy('"+key+"')")
   assert.equal(run('wheelAt'),0)
   if(direction)assert.ok(run('wheelIds.every((id,j)=>!j||(dishes[id].'+key+'-dishes[wheelIds[j-1]].'+key+')*'+direction+'>=0)'))
  }
 }
 assert.doesNotMatch(elements.main.innerHTML,/自己挑/)
 run("wheelAt=4;filter('素菜')")
 assert.equal(run('wheelAt'),0)
})

test('换桌布会保存选择，保持当前菜品和排序',()=>{
 const {run,saved,elements}=loadApp()
 run("orderBy('minutes');wheelAt=4;const keepId=wheelIds[4];setCloth(4)")
 assert.ok(run("wheelIds[wheelAt]===keepId&&state.order==='minutes'"))
 assert.equal(JSON.parse(saved.dinner1).fabric,4)
 assert.match(elements.main.innerHTML,/cloth fabric4/)
})

test('用完调料后重新计入买菜清单，常用食材均可编辑',()=>{
 const {run,saved,elements}=loadApp()
 run("state.pick=[1];state.pantry=['盐','糖'];go(2)")
 assert.ok(run("list().find(a=>a.n==='盐').need===0"))
 assert.match(elements.main.innerHTML,/盐用完了/)
 assert.doesNotMatch(elements.main.innerHTML,/editStock\(undefined\)/)
 assert.equal(elements.main.innerHTML.match(/class="quickFood"/g).length,7)
 run('useUpSpice(0)')
 assert.ok(run("list().find(a=>a.n==='盐').need>0"))
 assert.deepEqual(JSON.parse(saved.dinner1).pantry,['糖'])
})

test('常用食材与买菜清单使用相同的图片',()=>{
 const {run}=loadApp()
 assert.ok(run('staples.every(n=>commonFoods().includes(foodIcon(n)))'))
 assert.match(run("commonFoods()"),/img\/i1.webp/)
})
test('未学会也可以在完成时拍照，取消时保留用量，不扣库存',()=>{
 const {run,elements}=loadApp()
 run("const eggKey=materials.findIndex(m=>m.n==='鸡蛋'&&m.unit==='个');state.stock[eggKey]=8;finishDish(1)")
 const key=run('eggKey')
 elements['#used'+key]={value:'2'}
 elements['#left'+key]={}
 assert.match(elements['#overlay'].innerHTML,/拍照做贴纸/)
 run("openDishPhoto(1,'finish')")
 assert.match(elements['#overlay'].innerHTML,/从相册选/)
 elements['#used'+key].value='3'
 run('closeSheet()')
 assert.match(elements['#overlay'].innerHTML,/确认完成并记录/)
 assert.equal(elements['#used'+key].value,'2')
 assert.ok(run('state.stock[eggKey]===8&&!state.log.length&&!state.known.length'))
})
test('整桌可逐道拍照，做过的菜支持补拍',()=>{
 const {run,elements}=loadApp()
 run("state.pick=[0,1];finishMeal();openDishPhoto(0,'meal');closeSheet()")
 assert.equal(elements['#overlay'].innerHTML.match(/class="pill plateAction"/g).length,2)
 run("state.log=[{ids:[0,1]}];managePlates()")
 assert.match(elements['#overlay'].innerHTML,/番茄炒蛋/)
})

test('只有番茄和鸡蛋仍优先列出炒蛋和蛋花汤，缺料不能直接开做',()=>{
 const {run,elements}=loadApp()
 run(`for(const name of ['番茄','鸡蛋'])state.stock[materials.findIndex(m=>m.n===name)]=1
 fromFridge()`)
 assert.ok(run('wheelIds.includes(1)&&wheelIds.includes(13)&&!canCook(1)'))
 assert.match(elements.main.innerHTML,/还缺：/)
 run("state.always=['鸡蛋'];draw()")
 assert.ok(run('!stockIdeas(dishes).some(d=>d.id===1||d.id===13)'))
})
test('转盘避开菜名和忌口后，搭配和抽签及单菜替换都不会选中',()=>{
 const {run,elements}=loadApp()
 assert.match(elements.main.innerHTML,/不爱吃/)
 run("flipDish(0);state.always=['鸡蛋'];state.temp=['大蒜']")
 for(const m of [1,2]){
  run('mode='+m+';roll()')
  assert.ok(run('suggest.length&&suggest.every(i=>i!==0&&!matchesFood(i,"鸡蛋")&&!matchesFood(i,"大蒜"))'))
  run('avoidOne(suggest[0])')
  assert.ok(run('suggest.every(allowed)'))
 }
})
test('计划按日期自动进入买菜清单，合并去重并在改期后保留手选菜',()=>{
 const {run,elements}=loadApp()
 elements['#planDate']={value:run('todayKey()')}
 run('state.pick=[0,1];scheduleIds=[1,13];saveSchedule();go(1)')
 assert.ok(run("state.pick.join()==='0,1,13'"))
 assert.match(elements.main.innerHTML,/番茄蛋花汤/)
 elements['#planDate'].value='2099-12-25'
 run("moving=todayKey();saveSchedule();go(1)")
 assert.ok(run("state.pick.join()==='0,1'"))
 run("go(1,'2099-12-25');const item=shoppingRows().find(a=>a.need);check(item.k,item.need)")
 assert.ok(run("shoppingRows().some(a=>a.done)&&!Object.keys(state.checked).length"))
 assert.match(elements.main.innerHTML,/番茄蛋花汤/)
 assert.doesNotMatch(elements.main.innerHTML,/宫保鸡丁/)
})
test('我的拿手菜原地切换，历史菜单同时列出每个菜名',()=>{
 const {run,elements}=loadApp()
 run("state.known=[1];state.log=[{ids:[1,13],date:todayKey(),people:2}];go(3);selectStage(1)")
 assert.ok(run("page===3&&mineStage===1"))
 assert.match(elements.main.innerHTML,/skillDish.*番茄炒蛋/)
 assert.match(elements.main.innerHTML,/番茄炒蛋、番茄蛋花汤/)
})

test('跨天自动载入新计划，取消不影响原有手选菜',()=>{
 const {run}=loadApp()
 run(`state.pick=[9]
 state.plans[todayKey()]={people:2,ids:[1]};draw()
 const next='2099-08-01'
 state.plans[next]={people:4,ids:[13]}
 const realDate=Date
 Date=class extends realDate{constructor(...args){super(...(args.length?args:[2099,7,1,12]))}}
 draw()`)
 assert.ok(run("state.people===4&&state.pick.join()==='9,13'"))
 run('delete state.plans[next];draw()')
 assert.equal(run('state.pick.join()'),'9')
})
test('主料足够时搭配允许缺调料，缺额仍保留',()=>{
 const {run}=loadApp()
 run(`state.ready=true;state.meat=state.soup=0;state.veg=1
 for(const name of ['番茄','鸡蛋'])state.stock[materials.findIndex(m=>m.n===name)]=3
 state.skip=dishes.filter(d=>d.id!==1).map(d=>d.id);mode=1;roll()`)
 assert.ok(run('suggest.includes(1)&&list(suggest).some(a=>a.need)'))
})

test('单做番茄蛋花汤只提示小葱，整桌仍计算共享鸡蛋缺额',()=>{
 const {run}=loadApp()
 run("state.pick=[1];state.pantry=['食用油','盐','香油'];state.stock={9:4,10:2}")
 assert.match(run('missingFor(13)'),/小葱.*整桌/)
 assert.doesNotMatch(run('missingFor(13)'),/番茄|鸡蛋/)
 assert.equal(run('list([1,13]).find(a=>a.n==="鸡蛋").need'),3)
 run('state.stock[11]=1')
 assert.match(run('missingFor(13)'),/这道菜的食材够了/)
 assert.ok(run('!canCook(13)&&canCook(13,[])'))
})
test('日历三张贴纸，超过三道另标总数，混合计划显示状态',()=>{
 const {run}=loadApp()
 run("state.log=[{date:todayKey(),ids:[0,1,13],people:2}]")
 assert.equal(run("dayCell(todayKey()).match(/stamp/g).length"),3)
 assert.doesNotMatch(run("dayCell(todayKey())"),/sup|共3道/)
 run("state.plans[todayKey()]={ids:[9],people:2}")
 assert.match(run("dayCell(todayKey())"),/pending.*class="dayCount">4<\/small>/)
})
test('转盘偏好标记和各种排序下的不爱吃置底',()=>{
 const {run}=loadApp()
 run('state.fav=[1];state.skip=[0];go(0)')
 for(const order of ['','kcal','-kcal','minutes','-minutes']){
  run("state.order='"+order+"';draw()")
  assert.equal(run('wheelIds.at(-1)'),0)
 }
 assert.match(run('dishLabel(dishes[1])'),/喜欢/)
 assert.match(run('dishLabel(dishes[0])'),/不爱吃/)
 assert.match(run('suggestionCard(1)'),/安排！/)
})

test('挂面按每人一个蛋和一个番茄，西红柿酱按整锅两个番茄',()=>{
 const {run}=loadApp()
 run("state.stock={9:4,10:2};state.pantry=['鸡精'];state.people=2")
 assert.doesNotMatch(run('missingFor(306)'),/鸡蛋|番茄|单做|鸡精/)
 assert.match(run('missingFor(306)'),/挂面 100 克/)
 assert.doesNotMatch(run('missingFor(68)'),/番茄|单做/)
 assert.ok(run('list([306,68]).filter(a=>[9,10].includes(a.k)).every(a=>a.have===a.total&&a.need===0)'))
 run('state.people=3')
 assert.match(run('missingFor(306)'),/鸡蛋 1 个（已有 2 个）/)
 assert.equal(run('list([68]).find(a=>a.k===9).total'),2)
 assert.equal(run('list([306,68]).find(a=>a.k===9).need'),1)
})
test('收藏缩略图可进入详情，全部收藏仍保留',()=>{
 const {run,elements}=loadApp()
 run('state.fav=[0];go(3)')
 assert.match(elements.main.innerHTML,/favStrip.*detail\(0\).*宫保鸡丁/)
 run('go(5)')
 assert.match(elements.main.innerHTML,/宫保鸡丁/)
})

test('菜谱按食材和调料分组，区分已备、差额和单位待确认',()=>{
 const {run}=loadApp()
 run("state.stock={9:4,10:1};state.pantry=['盐']")
 const html=run("recipeSupplies(dishes[13])")
 assert.match(html,/食材 · .*番茄.*冰箱够用.*鸡蛋.*还差 1 个.*调料 · .*盐.*调料柜有/)
 run("state.stock={9:2,10:2}")
 assert.match(run("libraryDetails(dishes[306])"),/鸡蛋.*冰箱够用/)
 run("state.stock={[materials.findIndex(m=>m.n==='鸡蛋'&&m.unit==='克')]:80}")
 assert.match(run("recipeSupplies(dishes[13])"),/鸡蛋.*已有 80 克 · 核对用量/)
})

test('日历整页展开多餐记录，返回选菜恢复一屏布局',()=>{
 const {run,elements}=loadApp()
 run('state.log=[[0,1,13],[9,2]].map(ids=>({date:todayKey(),ids,people:2}));go(4)')
 assert.equal(run('document.body.className'),'dates')
 assert.equal((elements.main.innerHTML.match(/再吃一次/g)||[]).length,2)
 run('go(0)')
 assert.match(run('document.body.className'),/oneScreen/)
})

test('调料柜升级合并同类库存，删除的选项不会从购物入库回流',()=>{
 const {run}=loadApp()
 run("state.spiceVersion=1;state.pantry=['酱油','生抽','陈醋','香醋','米醋','桂林辣椒酱','黑胡椒粒','豆瓣酱'];migratePantry()")
 assert.equal(run('state.pantry.join()'),'生抽,醋,辣椒酱')
 assert.ok(run("['生抽','酱油','生抽 / 味极鲜','醋','白醋','米醋','香醋','陈醋','桂林辣椒酱','辣椒酱'].every(haveSpice)"))
 assert.ok(run("['生抽','酱油','醋','辣椒酱'].every(n=>spices.includes(n))"))
 assert.ok(run("['黑胡椒粒','黑胡椒碎','番茄酱 / 黑胡椒酱','花椒 or 麻椒','黑椒混合牛排调味料','整形香料','颗粒香料','生抽 / 味极鲜','菜籽油或花生油','有盐牛油','喜欢的沙拉酱','全香料','水淀粉','料酒或花雕酒','豆瓣酱','郫县红油豆瓣酱'].every(n=>!spices.includes(n)&&!canStore({n,g:3}))"))
 assert.ok(run("!spices.some(n=>['香醋','米醋','陈醋','白醋','桂林辣椒酱'].includes(n))"))
 run("useUpSpice(0)")
 assert.ok(run("!haveSpice('生抽')&&!haveSpice('酱油')&&!haveSpice('老抽')"))
})

test('我的和人数设置共享大字模式开关，字号偏好保存到本机',()=>{
 const {run,elements,saved}=loadApp()
 run('go(3)')
 assert.match(elements.main.innerHTML,/aria-label="大字模式" aria-checked="false"/)
 run('toggleTextSize();go(4)')
 assert.equal(run('document.body.className'),'large dates')
 assert.equal(JSON.parse(saved.dinner1).largeText,true)
 run('go(0);settings()')
 assert.match(elements['#overlay'].innerHTML,/aria-label="大字模式" aria-checked="true"/)
 run('toggleTextSize()')
 assert.equal(run('document.body.className'),'oneScreen picker')
 assert.equal(JSON.parse(saved.dinner1).largeText,false)
})
