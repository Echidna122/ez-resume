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
 return {load,first:measure.shift(),warm:measure,worker:times.slice(1,8),renameJobs:times.length-count}
 })
 console.log(JSON.stringify(r))
 }finally{await b.close()}
})().catch(e=>{console.log(e.message);process.exitCode=1}).finally(()=>server.close())
