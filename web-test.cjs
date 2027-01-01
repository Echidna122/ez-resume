const assert=require('node:assert/strict')
const fs=require('node:fs'), http=require('node:http')
const {chromium}=require('playwright-core')
const requests=[]
let failOnce=false
const server=http.createServer((req,res)=>{
 const name=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^(index\.html|sw\.js|static\/[\w.-]+)$/.test(name)||!fs.existsSync('dist/'+name)){res.writeHead(404);res.end();return}
 if(failOnce&&name.includes('tex-')){failOnce=false;res.writeHead(503);res.end();return}
 const data=fs.readFileSync('dist/'+name)
 requests.push({name,size:data.length})
 res.writeHead(200,{'Content-Type':{html:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',woff2:'font/woff2',png:'image/png',webp:'image/webp',pdf:'application/pdf'}[name.split('.').at(-1)]||'application/octet-stream','Cache-Control':name==='index.html'?'no-cache':'public, max-age=31536000, immutable'})
 res.end(data)
})
const heavy=()=>requests.filter(x=>/\/(compiler|pdf|tex|renderer)-/.test(x.name))
const bytes=()=>requests.reduce((s,x)=>s+x.size,0)
async function test(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
 for(const mobile of [false,true]){
  requests.length=0
  const p=await browser.newPage({viewport:mobile?{width:390,height:820}:{width:1400,height:920}})
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{console.error(e);process.exitCode=1})
  p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,200))})
  await p.goto(url,{waitUntil:'networkidle'})
  assert.equal(await p.title(),'ezresume')
  assert.equal(await p.locator('#status').textContent(),'Example')
  assert.equal(heavy().length,0)
  assert.equal(await p.locator('#pages .pdfLink').count(),4);assert.ok(bytes()<350000)
  console.log(mobile?'mobile':'desktop','initial bytes',bytes(),requests.map(r=>r.name))
  if(!mobile){
   const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#pdf')])
   assert.equal(fs.readFileSync(await dl.path()).subarray(0,5).toString(),'%PDF-')
   assert.equal(heavy().length,0)
  }
  await p.fill('[data-path=name]','Test Person')
  if(mobile){
   await p.waitForTimeout(600)
   assert.equal(heavy().length,0)
   await p.click('[data-act=full].mobile')
  }
  const ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent==='Compiled')
  await ready()
  assert.ok((await p.locator('#plain').textContent()).includes('Test Person'))
  assert.ok(heavy().reduce((s,x)=>s+x.size,0)<4000000);assert.equal(heavy().length,4)
  console.log('on demand bytes',heavy().reduce((s,x)=>s+x.size,0))
  if(mobile)await p.click('[data-act=full].mobile')
  await p.fill('[data-path=name]','New Name')
  await ready()
  assert.ok(heavy().reduce((s,x)=>s+x.size,0)<4000000);assert.equal(heavy().length,4)
  await p.reload({waitUntil:'networkidle'})
  if(mobile){
   const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#pdf')])
   assert.ok((await dl.suggestedFilename()).endsWith('.pdf'))
  }
  await ready()
  assert.equal(heavy().length,4,'Runtime should be cached across reloads')
  assert.ok((await p.locator('#plain').textContent()).includes('New Name'))
  await p.close()
 }
 const page=await browser.newPage()
 await page.goto(url)
 failOnce=true
 await page.fill('[data-path=name]','Check recovery')
 await page.click('[data-act=retry]',{timeout:8000})
 await page.waitForFunction(()=>document.querySelector('#status').textContent==='Compiled')
 console.log('Retry passed')
 const context=await browser.newContext()
 const run=await context.newPage()
 run.setDefaultTimeout(14000)
 run.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
 await run.addInitScript(()=>{
  const post=Worker.prototype.postMessage
  window.jobs=0
  Worker.prototype.postMessage=function(m,...other){
   if(m?.id&&m.source)jobs++
   return post.call(this,m,...other)
  }
 })
 await run.goto(url)
 const act=a=>run.locator('[data-act="'+a+'"]:visible').first().click()
 const ready=async()=>{
  await run.waitForFunction(()=>!document.querySelector('#pdf').disabled||!document.querySelector('#error').hidden)
  if(await run.locator('#error').isVisible())throw Error(await run.locator('#error').innerText())
 }
 const fill=v=>run.fill('[data-path=name]',v)
 await fill('José García Müller')
 await run.fill('[data-path=location]','₹50,000 · C++ · R&D · Python → FastAPI')
 await ready()
 const extracted=await run.locator('#plain').textContent()
 console.log('Characters:',extracted.slice(0,135))
 assert.ok(extracted.includes('INR 50,000')&&extracted.includes('C++')&&extracted.includes('R&D')&&extracted.includes('→'))
 await act('tab:Check')
 const notes=await run.locator('.checks').innerText()
 assert.ok(notes.includes('email, phone')&&notes.includes('example bullets'))
 await act('tab:Content')
 await run.fill('[data-path=email]','first_last@example.com')
 await act('open:0')
 const amount='Saved $50,000 on a $2M budget'
 const metrics='C# & C++ | <5ms >90% ≤10 ≥5 ≈3× ↑25% ↓5% → data_id'
 const chars='a_b ~5% ^2 {x} "test" C:\\code β ≠ π ± 10μs'
 const bullets=run.locator('.rich')
 await bullets.first().fill(amount)
 await bullets.first().selectText()
 await act('mark:italic')
 await bullets.nth(1).fill(metrics)
 await bullets.nth(2).fill(chars)
 await ready()
 assert.equal(await bullets.first().locator('i').innerText(),amount)
 await act('tab:Layout')
 for(const style of ['Modern','Editorial','Compact','Classic']){
  await act('style:'+style)
  await ready()
  const text=await run.locator('#plain').textContent()
  for(const expected of [amount,metrics,chars,'first_last@example.com']){
   assert.ok(text.includes(expected),style+' PDF must preserve '+expected)
  }
  assert.ok(await run.locator('a[href="mailto:first_last@example.com"]').count())
 }
 await act('tab:Content')
 await bullets.nth(1).fill('90°C | 10m² | CO₂ | 10² | © ® ™ | ½ | ✓ | 30\u2009ms | zero\u200bwidth')
 await ready()
 const converted=await run.locator('#plain').textContent()
 for(const value of ['90°C','10m²','CO₂','10²','30 ms','zerowidth'])assert.ok(converted.includes(value),value)
 await bullets.nth(1).fill('Unsupported 中')
 await run.waitForSelector('[data-act=locate]')
 assert.ok((await run.locator('#error').innerText()).includes('U+4E2D'))
 await act('removeChar')
 await ready()
 assert.equal((await bullets.nth(1).innerText()).trim(),'Unsupported')
 await act('open:-1')
 console.log('Currency, punctuation, contact links, units and Unicode recovery passed')
 const total=await run.evaluate(()=>jobs)
 await run.evaluate(()=>{d.title='Changed title';update()})
 await run.waitForTimeout(450)
 assert.equal(await run.evaluate(()=>jobs),total)
 await run.evaluate(()=>{
  const el=document.querySelector('[data-path=name]')
  for(let i=0;i<60;i++){el.value='Rapid '+i;el.dispatchEvent(new Event('input',{bubbles:true}))}
 })
 await ready()
 assert.equal(await run.evaluate(()=>jobs),total+1)
 assert.ok((await run.locator('#plain').textContent()).includes('Rapid 59'))
 // The last few previews are reusable only when both source and image match.
 await run.evaluate(()=>{record();d.name='Reversible change';update()})
 await ready()
 const afterChange=await run.evaluate(()=>jobs)
 for(const [action,name] of [['undo','Rapid 59'],['redo','Reversible change']]){
  await act(action);await ready()
  assert.equal(await run.evaluate(()=>jobs),afterChange)
  assert.ok((await run.locator('#plain').textContent()).includes(name))
 }
 const photo=async color=>{
  await run.evaluate(color=>{
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=32
   const ctx=canvas.getContext('2d')
   ctx.fillStyle=color;ctx.fillRect(0,0,32,32)
   record();d.photo=canvas.toDataURL('image/jpeg').split(',')[1];update()
  },color)
  await ready()
 }
 await photo('red')
 await run.evaluate(()=>{window.redPDF=backup})
 await photo('blue')
 assert.equal(await run.evaluate(()=>jobs),afterChange+2)
 assert.ok(await run.evaluate(()=>backup!==redPDF))
 await act('undo');await ready()
 assert.ok(await run.evaluate(()=>backup===redPDF))
 await act('undo');await ready()
 assert.equal(await run.evaluate(()=>jobs),afterChange+2)
 assert.ok(await run.evaluate(()=>!d.photo&&recentPDFs.length===3))
 console.log('Undo, redo and portrait cache isolation passed')
 // Simulate a slow worker while a stream of later input arrives.
 await run.evaluate(()=>{
  const deliver=worker.onmessage
  worker.onmessage=e=>setTimeout(()=>deliver(e),600)
  d.name='In flight';update()
 })
 await run.waitForFunction(()=>active!==0)
 const started=await run.evaluate(()=>jobs)
 for(let i=0;i<6;i++){
  await run.evaluate(i=>{d.name='Pending '+i;update()},i)
  await run.waitForTimeout(40)
 }
 await ready()
 assert.equal(await run.evaluate(()=>jobs),started+1)
 assert.ok((await run.locator('#plain').textContent()).includes('Pending 5'))
 await run.evaluate(()=>{worker.onmessage=onResult;d.name='Recover after crash';update()})
 await run.waitForFunction(()=>active!==0)
 await run.evaluate(()=>{worker.terminate();worker.onerror(new Event('error'))})
 await ready()
 assert.ok((await run.locator('#plain').textContent()).includes('Recover after crash'))
 await run.evaluate(()=>{record();d.sections[0].items[0][4][0]='x'.repeat(160001);update()})
 assert.ok((await run.locator('#error').innerText()).includes('too large'))
 await act('undo');await ready()
 console.log('In-flight coalescing, automatic crash restart and oversized input passed')


 await fill('Crash recovery')
 await ready()
 assert.ok((await run.locator('#plain').textContent()).includes('Crash recovery'))
 await fill('A🚀B')
 await act('removeChar');await ready()
 assert.equal(await run.locator('[data-path=name]').inputValue(),'AB')
 console.log('Rapid input, rename, character removal and worker recovery passed')
 await act('tab:Settings');await act('offline');await act('enableOffline')
 await run.waitForFunction(()=>document.querySelector('dialog').innerText.includes('Ready to use offline'))
 await run.context().setOffline(true)
 await run.reload()
 await ready()
 await fill('Offline edit');await ready()
 assert.ok((await run.locator('#plain').textContent()).includes('Offline edit'))
 const [offlinePDF]=await Promise.all([run.waitForEvent('download'),act('pdf')])
 assert.equal(offlinePDF.suggestedFilename(),'Offline_edit_Resume.pdf')
 await run.context().setOffline(false)
 await act('tab:Settings');await act('offline');await act('disableOffline')
 await run.waitForFunction(()=>document.querySelector('dialog').innerText.includes('Offline files removed'))
 assert.equal(await run.evaluate(async()=> (await caches.keys()).filter(k=>k.startsWith('ezresume-')).length),0)
 console.log('Offline opt-in, disconnected reload, edit, PDF and opt-out passed')

 // A second tab must not replace the current draft with an older copy.
 await act('close')
 await act('tab:Content')
 const other=await context.newPage()
 await other.goto(url)
 await other.setViewportSize({width:375,height:812})
 await fill('Newest draft')
 await other.fill('[data-path=name]','Independent edits')
 await other.waitForSelector('#saveNotice',{timeout:3000})
 assert.equal(await other.evaluate(()=>JSON.parse(localStorage.getItem(key)).name),'Newest draft')
 const [edits]=await Promise.all([other.waitForEvent('download'),other.click('#saveNotice [data-act=json]')])
 assert.equal(JSON.parse(fs.readFileSync(await edits.path(),'utf8')).name,'Independent edits')
 await other.close()
 await ready()
 await act('tab:Files')
 await act('clone')
 assert.equal(await run.evaluate(()=>recentPDFs.length),0)
 await fill('Separate copy')
 await act('tab:Files')
 const snapshot=()=>run.evaluate(()=>[localStorage.getItem(key),localStorage.getItem(libraryKey)])
 const beforeSwitch=await snapshot()
 // Simulate the second localStorage write failing after a file is selected.
 await run.evaluate(()=>{
  const original=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){
   if(k===key){Storage.prototype.setItem=original;throw new DOMException('Storage full','QuotaExceededError')}
   return original.call(this,k,v)
  }
 })
 await act('switch:0')
 assert.ok((await run.locator('dialog').innerText()).includes('Could not switch'))
 assert.deepEqual(await snapshot(),beforeSwitch)
 await act('close')
 await act('switch:0')
 assert.equal(await run.inputValue('[data-path=name]'),'Newest draft')
 assert.ok(await run.isDisabled('#undo'))
 await run.reload()
 assert.equal(await run.inputValue('[data-path=name]'),'Newest draft')
 assert.equal(JSON.parse((await snapshot())[1])[0].name,'Separate copy')
 await run.evaluate(()=>{localStorage.setItem(key,'incomplete');localStorage.setItem(libraryKey,'bad list')})
 await run.reload()
 await run.waitForSelector('#saveNotice')
 await act('tab:Files')
 assert.ok(await run.locator('[data-act=recoverLibrary]').isVisible())
 assert.deepEqual(await snapshot(),['incomplete','bad list'])
 console.log('Tab conflicts, mobile backup, failed switches and damaged storage passed')


 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())


