import {bundleFS} from './node_modules/@lsd-cat/tstex/dist/platform/browser.js'
import {loadFormat} from './node_modules/@lsd-cat/tstex/dist/format.js'
import {compileRuns} from './node_modules/@lsd-cat/tstex/dist/compile.js'
import index from './i.json'

const encoder=new TextEncoder()
let format,assets
function bytes(data){
 if(data instanceof Uint8Array)return data
 return Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))
}

// tstex consumes and mutates format.fresh. Give each job its own copy of the
// pristine tables so it never sees a previous document's text or definitions.
// Slice the large integer arrays directly instead of serializing millions of
// individual numbers with structuredClone. Clone the rest as one object graph.
function freshFormat(){
 if(!format.fresh)return format
 const {info,link,font_info,hy,...tables}=format.fresh
 const {trie_link,trie_char,trie_op,...patterns}=hy
 const fresh=structuredClone({...tables,hy:patterns})
 fresh.info=info.slice()
 fresh.link=link.slice()
 fresh.font_info=font_info.slice()
 fresh.hy.trie_link=trie_link.slice()
 fresh.hy.trie_char=trie_char.slice()
 fresh.hy.trie_op=trie_op.slice()
 return {...format,fresh}
}

export async function initialize(data){
 assets=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,bytes(v)]))
 format=await loadFormat(assets['latex.fmt'])
 delete assets['latex.fmt']
 // Only the decoded template is needed when freshFormat supplies a new snapshot.
 if(format.fresh)format.data=new Uint8Array(0)
}

export async function compile(source,photo,fit){
 const files=new Map([['main.tex',encoder.encode(source)]])
 if(photo)files.set('portrait.jpg',bytes(photo))
 const fs=bundleFS(index,path=>assets[path.split('/').pop()]??null,files)
 const {engine}=await compileRuns({fs,format:freshFormat(),file:'main.tex',runs:1})
 const pageCount=engine.total_pages
 if(engine.history>1)throw Error(engine.log.match(/Unicode character .{1,60}/u)?.[0]||engine.log.match(/^! .+/m)?.[0]||'Compilation failed')
 // Failed fit attempts need only the page count, not a copy of the PDF.
 if(fit&&pageCount>1)return {pageCount}
 const pdf=engine.pdf
 if(!pdf?.length)throw Error('No PDF produced')
 return {pdf,pageCount,overflow:/Overfull \\[hv]box/.test(engine.log)}
}
