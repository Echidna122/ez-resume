import {unpackFormat} from './unpack.js'
import {initialize,compile} from './engine.js'

async function unpack({pack,index}){
 const response=await fetch(pack)
 if(!response.ok)throw Error('TeX assets unavailable')
 const bytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 let offset=0
 const result={}
 for(const [name,length] of index){
  // The format is unpacked immediately. Avoid making a second 14 MB copy.
  result[name]=name==='latex.fmt'?bytes.subarray(offset,offset+length):bytes.slice(offset,offset+length)
  offset+=length
 }
 if(offset!==bytes.length)throw Error('Incomplete TeX archive')
 result['latex.fmt']=unpackFormat(result['latex.fmt'])
 return result
}

let queue=Promise.resolve()
onmessage=({data:{assets,source,id,photo,archive,fit}})=>{
 queue=queue.then(async()=>{
  if(archive||assets){
   try{await initialize(archive?await unpack(archive):assets)}
   catch(e){postMessage({id,loadError:e.message});return}
  }
  try{const out=await compile(source,photo,fit);postMessage({id,...out},out.pdf?[out.pdf.buffer]:[])}
  catch(e){postMessage({id,error:e.message})}
 })
}

