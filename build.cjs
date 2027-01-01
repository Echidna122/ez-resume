const fs=require('node:fs'), es=require('esbuild')
const {gzipSync}=require('node:zlib')
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
const read=path=>fs.readFileSync(path)
const code=path=>read(path).toString('utf8').replace(/\r/g,'')
const web=process.argv.includes('--web')
const names=fs.readdirSync('assets').sort()
const files=Object.fromEntries(names.map(name=>[name,read('assets/'+name)]))
// Retain the mappings for the actual Type 1 fonts shipped with the editor.
const fonts=new Set(names.filter(n=>n.endsWith('.pfb')).map(n=>n.slice(0,-4)))
files['pdftex.map']=Buffer.from(files['pdftex.map'].toString().split(/\r?\n/).filter(line=>fonts.has(line.split(/\s+/)[0])).join('\n')+'\n')
// Only ship Unicode mappings for glyphs encoded in the bundled Type 1 fonts.
const glyphs=new Set()
for(const font of fonts){
 const header=files[font+'.pfb'].toString('latin1').split('currentfile eexec')[0]
 for(const [,name] of header.matchAll(/dup\s+\d+\s+\/(\S+)\s+put/g))glyphs.add(name)
}
files['glyphtounicode.tex']=Buffer.from(code('assets/glyphtounicode.tex').split('\n').filter(line=>{
 const match=line.match(/^\\pdfglyphtounicode\{([^}]+)\}/)
 return !match||glyphs.has(match[1])
}).join('\n'))
const app=['resume.js','editor.js','app.js','extras.js'].map(code).join('\n')
const icons={}, lucide=require('lucide')
for(const k of new Set((app+code('shell.html')).match(/[A-Z][a-zA-Z0-9]+/g))){
 if(Array.isArray(lucide[k]))icons[k]=lucide[k].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([a,v])=>a+'="'+v+'"').join(' ')+'/>').join('')
}
const compiler=es.buildSync({entryPoints:['worker.js'],bundle:true,write:false,minify:true,format:'iife',platform:'browser'}).outputFiles[0].text
const pdf=read('node_modules/pdfjs-dist/build/pdf.min.mjs')
const renderer=read('node_modules/pdfjs-dist/build/pdf.worker.min.mjs')
const font=read('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')
const logo=read('ez-small.png')
const [start,rest]=code('shell.html').split('<style>')
const [styles,end]=rest.split('</style>')
const css=styles.replace('THEMECSS',code('theme.css')).replace('@font-face{','@font-face{font-display:swap;')
const inline=(mime,bytes)=>'data:'+mime+';base64,'+bytes.toString('base64')
const emitted=[]
function emit(name,ext,bytes){
 const path='static/'+name+'-'+hash(bytes).slice(0,16)+'.'+ext
 emitted.push('./'+path);fs.writeFileSync('dist/'+path,bytes)
 return './'+path
}
if(web){
 fs.mkdirSync('dist/static',{recursive:true})
 // Binary package avoids base64 inflation. Each table entry identifies a contiguous byte range.
 const pack=require('./pack.cjs')
 files['latex.fmt']=pack(files['latex.fmt'])
 const scriptPack=(name,data)=>emit(name,'bin',gzipSync(data,{level:9}))
 const index=Object.entries(files).map(([key,value])=>[key,value.length])
 const archive=gzipSync(Buffer.concat(Object.values(files)),{level:9,memLevel:6})
 const runtime={index,pack:emit('tex','bin',archive),compiler:scriptPack('compiler',compiler),
  pdf:scriptPack('pdf',pdf),renderer:scriptPack('renderer',renderer)}
 if(fs.existsSync('sample/version')&&code('sample/version').trim()===hash(code('resume.js'))){
  runtime.sample={image:emit('example','webp',read('sample/preview.webp')),pdf:emit('example','pdf',read('sample/resume.pdf')),report:JSON.parse(code('sample/text.json'))}
 }
 const script='const runtime='+JSON.stringify(runtime)+',icons='+JSON.stringify(icons)+';\nlet assets=null;\n'+app
 const js=emit('editor','js',es.transformSync(script,{minifyWhitespace:true,minifySyntax:true,target:'es2022'}).code)
 const face=emit('inter','woff2',font)
 const sheet=emit('editor','css',es.transformSync(css.replace('data:font/woff2;base64,FONTDATA','./'+face.split('/').pop()),{loader:'css',minify:true}).code)
 const html=start+'<link rel="stylesheet" href="'+sheet+'">'+end.replace('<script>APPDATA</script>','<script src="'+js+'"></script>')
 const page=html.replaceAll('LOGODATA',emit('ez','png',logo))
 fs.writeFileSync('dist/index.html',page)
 const sw=code('offline-worker.js')
 const version=hash(page+sw).slice(0,16)
 fs.writeFileSync('dist/sw.js','const CACHE="ezresume-'+version+'", FILES='+JSON.stringify(['./',...emitted])+';\n'+sw)
}else{
 const encoded=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,v.toString('base64')]))
 const pre='const runtime=null,icons='+JSON.stringify(icons)+';\nlet assets='+JSON.stringify(encoded)+',workerCode='+JSON.stringify(compiler)+',pdfCode='+JSON.stringify(pdf.toString())+',pdfWorker='+JSON.stringify(renderer.toString())+';\n'
 const html=start+'<style>'+css.replace('FONTDATA',font.toString('base64'))+'</style>'+end
 fs.writeFileSync('index.html',html.replaceAll('LOGODATA',inline('image/png',logo)).replace('APPDATA',()=>(pre+app).replace(/<\/script/gi,'<\\/script')))
}
