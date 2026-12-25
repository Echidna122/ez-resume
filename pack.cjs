const {gzipSync,gunzipSync}=require('node:zlib')
// Shuffle four-byte words into byte planes only where this improves gzip compression.
// A one-byte tag per block makes the transformation lossless for any TeX snapshot.
function packFormat(bytes){
 // Preserve a valid gzip frame for loadFormat, without recompressing in the browser.
 const input=gzipSync(gunzipSync(bytes),{level:0}),parts=[],size=32768
 for(let offset=0;offset<input.length;offset+=size){
  const raw=input.subarray(offset,offset+size)
  let best=raw,tag=0
  if(raw.length===size){
   const shuffled=Buffer.alloc(size)
   for(let i=0;i<size;i++)shuffled[(i&3)*(size/4)+(i>>2)]=raw[i]
   const cost=b=>gzipSync(b,{level:2}).length
   if(cost(shuffled)<cost(raw)){best=shuffled;tag=1}
  }
  parts.push(Buffer.from([tag]),best)
 }
 return Buffer.concat(parts)
}
module.exports=packFormat

