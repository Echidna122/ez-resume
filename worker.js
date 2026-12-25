import {unpackFormat} from './unpack.js'
import {compile} from './engine.js'

async function unpack({pack,index}){
 const response=await fetch(pack)
 if(!response.ok)throw Error('TeX assets unavailable')
 const bytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 let offset=0
 const result={}
 for(const [name,length] of index){
  result[name]=bytes.slice(offset,offset+length)
  offset+=length
 }
 if(offset!==bytes.length)throw Error('Incomplete TeX archive')
 result['latex.fmt']=unpackFormat(result['latex.fmt'])
 return result
}

let queue=Promise.resolve()
onmessage=({data:{assets,source,id,photo,archive}})=>{
 queue=queue.then(async()=>{
  if(archive){
   try{assets=await unpack(archive)}
   catch(e){postMessage({id,loadError:e.message});return}
  }
  try{const out=await compile(assets,source,photo);postMessage({id,...out},[out.pdf.buffer])}
  catch(e){postMessage({id,error:e.message})}
 })
}

