// Refresh the launch preview using only the built-in example in a fresh offline context.
const {chromium}=require('playwright-core')
const fs=require('node:fs')
async function capture(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try {
  const page=await browser.newPage({offline:true})
  await page.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href)
  await page.waitForFunction(()=>!!backup)
  const data=await page.evaluate(()=>{
   if(JSON.stringify(d)!==JSON.stringify(sample)||report.pages!==1)throw Error('Expected one built-in example page')
   const canvas=document.querySelector('#pages canvas')
   return {image:canvas.toDataURL('image/webp',.88).split(',')[1],pdf:Array.from(backup),report}
  })
  fs.mkdirSync('sample',{recursive:true})
  fs.writeFileSync('sample/preview.webp',Buffer.from(data.image,'base64'))
  fs.writeFileSync('sample/resume.pdf',Buffer.from(data.pdf))
  fs.writeFileSync('sample/text.json',JSON.stringify(data.report))
  fs.writeFileSync('sample/version',require('node:crypto').createHash('sha256').update(fs.readFileSync('resume.js','utf8').replace(/\r/g,'')).digest('hex'))
 }finally{await browser.close()}
}
capture().catch(e=>{console.error(e);process.exitCode=1})
