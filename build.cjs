const fs=require('fs'),es=require('esbuild')
const assets=Object.fromEntries(fs.readdirSync('assets').map(k=>[k,fs.readFileSync('assets/'+k,'base64')]))
const bundle=(file,format='iife')=>es.buildSync({entryPoints:[file],bundle:true,write:false,minify:true,format,platform:'browser'}).outputFiles[0].text
const code=k=>fs.readFileSync(k,'utf8')
let app=code('resume.js')+'\n'+code('app.js')+'\n'+code('extras.js'),lucide=require('lucide'),icons={}
for(let k of new Set((app+code('shell.html')).match(/[A-Z][a-zA-Z0-9]+/g)))if(Array.isArray(lucide[k]))icons[k]=lucide[k].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([a,v])=>a+'="'+v+'"').join(' ')+'/>').join('')
const pre='let assets='+JSON.stringify(assets)+',icons='+JSON.stringify(icons)+',workerCode='+JSON.stringify(bundle('worker.js'))+',pdfCode='+JSON.stringify(code('node_modules/pdfjs-dist/build/pdf.min.mjs'))+',pdfWorker='+JSON.stringify(code('node_modules/pdfjs-dist/build/pdf.worker.min.mjs'))+';\n'
fs.writeFileSync('index.html',code('shell.html').replaceAll('LOGODATA','data:image/png;base64,'+fs.readFileSync('ez.png','base64')).replace('THEMECSS',code('theme.css')).replace('FONTDATA',fs.readFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2','base64')).replace('APPDATA',()=>(pre+app).replace(/<\/script/gi,'<\\/script')))

