const assert=require('node:assert/strict'),fs=require('fs'),{chromium}=require('playwright-core')
const http=require('http')
const server=http.createServer((req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^(index\.html|static\/[\w.-]+)$/.test(file)||!fs.existsSync('dist/'+file)){res.writeHead(404);res.end();return}
 const ext=file.split('.').pop()
 res.setHeader('Content-Type',({js:'application/javascript',mjs:'application/javascript',css:'text/css',html:'text/html',woff2:'font/woff2',webp:'image/webp'})[ext]||'application/octet-stream')
 res.end(fs.readFileSync('dist/'+file))
})
;(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
 const p=await b.newPage({viewport:{width:1366,height:900}})
 p.on('pageerror',e=>console.log(e.message))
 await p.addInitScript(()=>{
 window.times=[]
 const post=Worker.prototype.postMessage
 Worker.prototype.postMessage=function(m,...rest){
 if(m?.source&&m?.id){
 const t=performance.now()
 const listen=e=>{if(e.data?.id===m.id){times.push(Math.round(performance.now()-t));this.removeEventListener('message',listen)}}
 this.addEventListener('message',listen)
 }
 return post.call(this,m,...rest)
 }
 })
 await p.goto('http://127.0.0.1:'+server.address().port)
 const r=await p.evaluate(async()=>{
 const delay=ms=>new Promise(r=>setTimeout(r,ms))
 let load=Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd),measure=[]
 for(let n=0;n<8;n++){
  const input=document.querySelector('[data-path=name]'),start=performance.now()
  input.value='Alex Morgan '+n;input.dispatchEvent(new Event('input',{bubbles:true}))
  while(document.querySelector('#pdf').disabled){if(performance.now()-start>12000)throw Error(document.querySelector('#error').innerText);await delay(10)}
  measure.push(Math.round(performance.now()-start))
 }
 const count=times.length
 document.querySelector('#title').click();document.querySelector('dialog').close()
 d.title='New title';update()
 await delay(1100)
 const renameJobs=times.length-count
 const settled=async()=>{
  const start=performance.now()
  while(fitting||document.querySelector('#pdf').disabled){
   if(performance.now()-start>15000||!document.querySelector('#error').hidden)throw Error('Preview did not settle')
   await delay(5)
  }
 }
 // Record the last edit as a separate undo step even on a very fast device.
 record();d.name='Reversible change';update();await settled()
 const beforeUndo=times.length,undoStart=performance.now()
 document.querySelector('#undo').click();await settled()
 const undo=Math.round(performance.now()-undoStart),undoJobs=times.length-beforeUndo
 if(!report.text.includes('Alex Morgan 7'))throw Error('Stale preview after undo')
 d.sections[0].items.push(structuredClone(d.sections[0].items[0]))
 d.size=12;d.margin=20;update();await settled()
 if(report.pages!==2)throw Error('Expected two pages before fitting')
 const beforeFit=times.length,fitStart=performance.now()
 startFit();await settled()
 if(report.pages!==1)throw Error('Failed to fit resume')
 const fit=Math.round(performance.now()-fitStart),fitJobs=times.length-beforeFit
 return {load,first:measure.shift(),warm:measure,worker:times.slice(1,8),renameJobs,undo,undoJobs,fit,fitJobs}
 })
 assert.equal(r.renameJobs,0)
 console.log(JSON.stringify(r))
 }finally{await b.close()}
})().catch(e=>{console.log(e.message);process.exitCode=1}).finally(()=>server.close())
