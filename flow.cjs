const {chromium}=require('playwright-core')
;(async()=>{let b=await chromium.launch({channel:'chrome',headless:true});try{
let p=await b.newPage({viewport:{width:1400,height:960},offline:true})
p.on('pageerror',e=>{console.log(e.message.slice(0,500));process.exitCode=1});p.on('console',e=>console.log(e.text().slice(-500)))
await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href)
await p.waitForTimeout(2000)
console.log(await p.locator('#status').textContent(),await p.locator('#count').textContent())
await p.screenshot({path:'shot.png'})
console.log(await p.evaluate(async()=>{let doc=await (await lib).getDocument({data:backup.slice()}).promise,page=await doc.getPage(1);return [(await page.getTextContent()).items.map(x=>x.str).join('').slice(0,450),(await page.getAnnotations()).map(a=>a.url)]}))
p.setDefaultTimeout(5000)
let act=async a=>p.locator((await p.locator('dialog').isVisible()?'dialog ':'')+'[data-act="'+a+'"]:visible').first().click(),field=(k,v)=>p.locator('[data-path="'+k+'"]').fill(v),ready=async()=>{await p.waitForFunction(()=>!document.querySelector('#pdf').disabled);console.log(await p.locator('#count').textContent())}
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
await p.reload();await ready();console.log(await p.locator('[data-path=name]').inputValue())
await p.locator('#import').setInputFiles('result.json');await ready()
await p.setViewportSize({width:390,height:840});await act('full');await p.waitForTimeout(300);console.log(await p.evaluate(()=>[document.body.scrollWidth,document.querySelector('canvas').clientWidth]))
await act('full');await act('file');await act('sample');await ready()
await act('open:0');await field('sections.0.items.0.4.0','Long example with multiple lines. '.repeat(180));await ready()

}finally{await b.close()}})().catch(e=>{console.log(e.message.slice(-500));process.exitCode=1})




