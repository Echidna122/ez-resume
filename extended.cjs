const {chromium}=require('playwright-core')
;(async()=>{let b=await chromium.launch({channel:'chrome',headless:true});try{
let p=await b.newPage({viewport:{width:1400,height:960},offline:true})
p.on('pageerror',e=>{console.log(e.message.slice(0,500));process.exitCode=1});p.on('console',e=>console.log(e.text().slice(-500)))
await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href)
await p.waitForTimeout(2000)
console.log(await p.locator('#status').textContent(),await p.locator('#count').textContent())
await p.screenshot({path:'shot.png'})
console.log(await p.evaluate(async()=>{let doc=await (await lib).getDocument({data:backup.slice()}).promise,page=await doc.getPage(1);return [(await page.getTextContent()).items.map(x=>x.str).join('').slice(0,450),(await page.getAnnotations()).map(a=>a.url)]}))
p.setDefaultTimeout(15000)
let act=async a=>p.locator((await p.locator('dialog').isVisible()?'dialog ':'')+'[data-act="'+a+'"]:visible').first().click(),field=(k,v)=>p.locator('[data-path="'+k+'"]').fill(v),ready=async()=>{await p.waitForFunction(()=>!document.querySelector('#pdf').disabled);console.log(await p.locator('#count').textContent())}
if(await p.title()!=='ezresume')throw Error('title mismatch')
for(let t of ['Check','Files','Settings','LaTeX','Content']){await act('tab:'+t);if(!await p.locator('.panelTitle').isVisible())throw Error(t)}
await act('open:0');await act('fold:0')
if(await p.locator('.entry').first().locator('.fields').isVisible())throw Error('collapse')
await act('fold:0');await act('open:-1')
await p.locator('#photofile').setInputFiles('shot.png')
await act('applyPhoto');await ready()
await p.screenshot({path:'photo.png'})
console.log('jpeg',await p.evaluate(()=>new TextDecoder('latin1').decode(backup).includes('/DCTDecode')))
await p.locator('[data-path=side]').selectOption('Left');await p.locator('[data-path=portraitSize]').selectOption('29');await ready()
await act('file');let [zip]=await Promise.all([p.waitForEvent('download'),act('tex')]);await zip.saveAs('photo.zip')
await act('togglePhoto');await ready();await act('removePhoto');await ready()
await act('file');await act('library');await act('clone');await ready()
await act('file');await act('library');await act('switch:0');await ready()
await act('theme');await act('tab:Layout');await act('style:Editorial');await ready();await p.screenshot({path:'dark.png'})
await act('style:Compact');await ready();await act('check');await act('close')
await act('style:Classic');await ready();await act('theme');await act('tab:Content')
await act('open:0');await act('duplicate:0');await ready()
await act('tab:Layout');await p.locator('[data-path=size]').selectOption('12');await p.locator('[data-path=margin]').selectOption('20');await ready()
if(await p.locator('#count').innerText()!=='2 pages')throw Error('fixture should be two pages')
await act('autoFit')

await p.waitForFunction(()=>!fitting);await ready();console.log('fit',await p.locator('dialog').innerText());await act('close');await act('file');await act('sample');await ready()


await act('reading')
if(!await p.locator('#plain').getByText(/Alex Morgan/).count())throw Error('Text preview empty')
await act('preview');await act('open:0')
await act('duplicate:0');await act('fall:0:0')
let ta=p.locator('textarea').first();await ta.selectText();await act('format:italic')
if(!(await ta.inputValue()).startsWith('*'))throw Error('format failed')
await ready()
await act('tab:Layout');await p.screenshot({path:'layout.png'})
await act('tab:Content')
await p.setViewportSize({width:390,height:844})
if(!await p.locator('#file b:first-child svg').isVisible()) throw Error('File icon missing'); await p.screenshot({path:'mobile.png'})
await p.setViewportSize({width:1400,height:960})


await act('file');await act('blank');await ready()
await field('name','Tushyaansh Pal');await field('email','alex_pal@example.com');await act('add');await act('new:Experience');await field('sections.0.items.0.0','Software Engineer');await field('sections.0.items.0.4.0','**Built** [a tool](https://example.com) & improved performance by 20%.');await ready()
await act('entry');await act('earlier:1');await act('remove:0');await act('add');await act('new:Custom');await field('sections.1.title','Awards');await act('up');await act('undo');await act('redo');await ready()
await act('add');await act('new:Summary');await field('sections.2.items.0.0','I build software.');await ready();await act('tab:Layout');await act('style:Modern');await ready()
for(let a of ['pdf','json','tex']){if(a!=='pdf')await act('file');let [dl]=await Promise.all([p.waitForEvent('download'),act(a)]);await dl.saveAs('result.'+a);console.log(a,require('fs').statSync('result.'+a).size)}
await p.locator('#texfile').setInputFiles('result.tex');await act('loadTex');await ready();await p.reload();await ready();console.log(await p.locator('[data-path=name]').inputValue())
await p.locator('#import').setInputFiles('result.json');await ready()
await p.setViewportSize({width:390,height:840});await act('full');await p.waitForTimeout(300);console.log(await p.evaluate(()=>[document.body.scrollWidth,document.querySelector('canvas').clientWidth]))
await act('full');await act('file');await act('sample');await ready()
await act('open:0');await field('sections.0.items.0.4.0','Long example with multiple lines. '.repeat(180));await ready()

await act('tab:Layout');let before=await p.evaluate(()=>JSON.stringify(d));await act('autoFit')
await p.waitForFunction(()=>!fitting,null,{timeout:60000});await ready()
if(await p.evaluate(()=>JSON.stringify(d))!==before)throw Error('settings not restored')
await act('close')
await p.locator('#texfile').setInputFiles({name:'external.tex',mimeType:'text/plain',buffer:Buffer.from(String.raw`\section{Projects}\subsection{Demo}\begin{itemize}\item Built a tool\end{itemize}`)})
await act('loadTex');await ready()
if(await p.evaluate(()=>d.sections[0].items[0][4][0])!=='Built a tool')throw Error('external file import')

}finally{await b.close()}})().catch(e=>{console.log(e.message.slice(-500));process.exitCode=1})







