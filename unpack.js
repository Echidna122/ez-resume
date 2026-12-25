export function unpackFormat(input){
 const size=32768,output=new Uint8Array(input.length-Math.ceil(input.length/(size+1)))
 for(let offset=0,pos=0;offset<input.length;offset+=size+1,pos+=size){
  const part=input.subarray(offset+1,offset+size+1)
  if(!input[offset])output.set(part,pos)
  else for(let i=0;i<size;i++)output[pos+i]=part[(i&3)*(size/4)+(i>>2)]
 }
 return output
}
