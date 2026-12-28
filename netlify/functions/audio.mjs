import { getStore } from "@netlify/blobs";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8"}});
export default async (request)=>{
 if(request.method!=="GET")return json({error:"Method not allowed"},405);
 const url=new URL(request.url),id=url.searchParams.get("id"),part=Number(url.searchParams.get("part"));
 if(!id||!/^[a-f0-9-]{36}$/i.test(id)||!Number.isInteger(part)||part<0)return json({error:"Invalid audio request"},400);
 try{const store=getStore("original-song-library");const meta=await store.get("song:"+id,{type:"json"});
 if(!meta||meta.status!=="ready"||part>=meta.chunkCount)return json({error:"Audio not found"},404);
 const data=await store.get("audio:"+id+":"+part,{type:"arrayBuffer"});if(!data)return json({error:"Audio segment not found"},404);
 return new Response(data,{status:200,headers:{"content-type":"audio/mpeg","cache-control":"public, max-age=3600","content-length":String(data.byteLength),"x-content-type-options":"nosniff"}});
 }catch(e){return json({error:"Unable to read audio"},500)}
};