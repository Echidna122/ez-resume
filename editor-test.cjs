const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1400,height:920}})
  p.setDefaultTimeout(8000)
  p.on('pageerror',e=>{console.log(e.message);process.exitCode=1})
  const click=a=>p.locator('[data-act="'+a+'"]:visible').first().click()
  const ready=async()=>{await p.waitForFunction(()=>!document.querySelector('#pdf').disabled||!document.querySelector('#error').hidden);if(await p.locator('#pdf').isDisabled())throw Error(await p.locator('#error').innerText())}
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href)
  await ready();await click('privacy');await click('close')
  await p.fill('[data-path=name]','  Alex / Morgan  ');await ready()
  const [file]=await Promise.all([p.waitForEvent('download'),click('pdf')])
  assert.equal(file.suggestedFilename(),'Alex_Morgan_Resume.pdf')
  await p.fill('[data-path=name]','Alex Morgan');await click('open:0');await click('dates');await p.fill('#fromY','2026');await p.selectOption('#fromM','Feb');await p.check('#current');await click('applyDates')
  assert.equal(await p.locator('[data-dates] input').first().inputValue(),'Feb 2026 – Present')
  const rich=p.locator('.rich').first()
  await rich.fill('Faster checkout');await rich.selectText();await click('mark:bold');await ready()
  assert.equal(await rich.locator('b').innerText(),'Faster checkout')
  await rich.selectText();await click('mark:underline');await ready()
  await p.locator('.rich').nth(1).selectText();await p.locator('[data-act="mark:link"]').nth(1).click();await p.fill('#linkText','Demo');await p.fill('#linkURL','https://example.com');await click('saveLink');await ready()
  assert.ok((await p.evaluate(()=>latex(d))).includes('https://example.com'))
  await click('visibility:1');await ready()
  assert.ok(!(await p.locator('#plain').innerText()).includes('Airbnb'))
  await click('file')
  const [tex]=await Promise.all([p.waitForEvent('download'),click('tex')])
  assert.ok(!fs.readFileSync(await tex.path(),'utf8').includes('Airbnb'))
  await p.reload();await ready();await click('open:0')
  assert.ok(await rich.locator('u').count())
  await p.screenshot({path:'edit.png'})
  await click('visibility:1');await ready()
  assert.ok((await p.locator('#plain').innerText()).includes('Airbnb'))
  await p.setViewportSize({width:375,height:800})
  await rich.fill('Project 🚀');await click('locate')
  assert.equal(await p.evaluate(()=>getSelection().toString()),'🚀')
  await rich.fill('Project');await ready()
  await rich.scrollIntoViewIfNeeded();await p.screenshot({path:'editor-mobile.png'})
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await p.evaluate(()=>armWatch(version,1));await click('retry');await ready()
  await click('full');await p.waitForTimeout(200)
  assert.ok(await p.locator('canvas').first().isVisible())
  console.log('Editor, dates, visibility, privacy, mobile, PDF names, timeout and character recovery passed')
  // Check all combinations of bold, italic and underline against the compiled PDF.
  const example='Saved $2M ≥99% <5ms C# ~3× a_b & β ≠ π'
  for(const style of ['Classic','Modern','Editorial','Compact'])for(const size of [9,10,11,12]){
   await p.evaluate(({style,size,example})=>{
    const items=Array.from({length:8},(_,bits)=>{
     const url=bits===7?'https://example.com/a_b?price=$50':''
     return [runPrefix+JSON.stringify([[example,bits,url]])]
    })
    items.push(['30°C and 10², CO₂, 9m².'])
    d={...sample,style,size,name:'C# | R&D <5ms $50',email:'user_id@example.com',
     sections:[{type:'Summary',title:'Summary β ↑5% $1M',items}]}
    update()
   },{style,size,example})
   await ready()
   const {text,links,overflow}=await p.evaluate(()=>report)
   const label=style+' '+size+'pt'
   assert.equal(text.split(example).length-1,8,label)
   for(const value of ['C# | R&D <5ms $50','β ↑5% $1M','30°C and 10², CO₂, 9m².']){
    assert.ok(text.includes(value),label+' must preserve '+value)
   }
   for(const url of ['mailto:user_id@example.com','https://example.com/a_b?price=$50']){
    assert.ok(links.some(link=>link.url===url),label+' must preserve '+url)
   }
   assert.equal(overflow,false,label)
  }
  console.log('Formatting passed for all 4 templates, 4 sizes and 8 style combinations')
  const longURL='https://example.com/my--work/'+'a_b/'.repeat(36)+'?v=2&cost=$3#results'
  const longWord='WW'.repeat(80)
  await p.evaluate(({longURL,longWord})=>{
   d=structuredClone(sample)
   d.paper='A4';d.margin=24;d.size=12
   d.website='example.com/my--work'
   const entry=d.sections[0].items[0]
   entry[0]='A* Search and C* --release'
   entry[4]=[
    runPrefix+JSON.stringify([[longURL,7,longURL]]),
    longWord,'  ','Ｃ＋＋ ▸ ＄100 and 99％',
    runPrefix+JSON.stringify([['Project website',1,'https://example.com/🚀']])
   ]
   update()
  },{longURL,longWord})
  await ready()
  const layout=await p.evaluate(()=>report)
  assert.equal(layout.overflow,false)
  for(const value of ['A* Search and C* --release','example.com/my--work','C++ → $100 and 99%','Project website']){
   assert.ok(layout.text.includes(value),value)
  }
  for(const value of [longURL,longWord])assert.ok(layout.text.replace(/\s/g,'').includes(value))
  assert.ok(!layout.text.split('\n').some(line=>line.trim()==='•'))
  const wrapped=layout.links.filter(link=>link.url===longURL)
  assert.ok(wrapped.length>1)
  assert.ok(wrapped.every(link=>link.left>=0&&link.left+link.width<=100))
  assert.ok(layout.links.some(link=>link.url==='https://example.com/%F0%9F%9A%80'))
  console.log('Long URLs, underlined links, plain titles and pasted symbols passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,800));process.exitCode=1})

