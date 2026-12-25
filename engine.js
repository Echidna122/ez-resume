import {bundleFS} from './node_modules/@lsd-cat/tstex/dist/platform/browser.js'
import {loadFormat} from './node_modules/@lsd-cat/tstex/dist/format.js'
import {compileRuns} from './node_modules/@lsd-cat/tstex/dist/compile.js'
import index from './i.json'
let format,assets
export async function compile(data,source,photo){
 if(data){assets=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v instanceof Uint8Array?v:Uint8Array.from(atob(v),c=>c.charCodeAt(0))]));format=await loadFormat(assets['latex.fmt']);delete assets['latex.fmt']}
 let fs=bundleFS(index,p=>assets[p.split('/').pop()]??(console.warn('missing',p),null),new Map([['main.tex',new TextEncoder().encode(source)],...(photo?[['portrait.jpg',Uint8Array.from(atob(photo),c=>c.charCodeAt(0))]]:[])]))
 let {engine:e}=await compileRuns({fs,format,file:'main.tex',runs:1})
 if(!e.pdf||e.history>1)throw Error(e.log.match(/Unicode character .{1,60}/u)?.[0]||e.log.slice(-1200))
 return {pdf:e.pdf,overflow:e.log.includes("Overfull \\hbox")}
}

