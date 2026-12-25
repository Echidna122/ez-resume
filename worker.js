import {compile} from './engine.js'
onmessage=async({data:{assets,source,id,photo}})=>{
 try{postMessage({id,...await compile(assets,source,photo)})}
 catch(e){postMessage({id,error:e.message})}
}