import { getStore } from "@netlify/blobs";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export default async (request)=>{
 if(request.method!=="GET")return json({error:"Method not allowed"},405);
 const id=new URL(request.url).searchParams.get("id");
 if(!id||!/^[a-f0-9-]{36}$/i.test(id))return json({error:"Invalid song ID"},400);
 try{const store=getStore("original-song-library");const meta=await store.get("song:"+id,{type:"json"});
 if(!meta||meta.status!=="ready")return json({error:"Song not found"},404);
 return json({song:meta.song,chunkCount:meta.chunkCount,mimeType:meta.mimeType});}
 catch(e){return json({error:"Unable to read song"},500)}
};