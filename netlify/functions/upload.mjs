import { getStore } from "@netlify/blobs";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const validId=id=>typeof id==="string"&&/^[a-f0-9-]{36}$/i.test(id);
export default async (request)=>{
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let body;try{body=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 const {action,id}=body||{};if(!validId(id))return json({error:"Invalid song ID"},400);
 const store=getStore("original-song-library");
 try{
  if(action==="init"){
   const {song,fileName,size,mimeType,chunkCount}=body;
   if(!song?.title||!song?.lyrics)return json({error:"歌曲名称和歌词不能为空"},400);
   if(!Number.isInteger(size)||size<1||size>25*1024*1024)return json({error:"MP3 文件最大支持 25 MB"},400);
   if(!Number.isInteger(chunkCount)||chunkCount<1||chunkCount>25)return json({error:"Invalid chunk count"},400);
   await store.setJSON("song:"+id,{id,song:{title:String(song.title).slice(0,80),author:String(song.author||"").slice(0,40),genre:String(song.genre||"流行"),lyrics:String(song.lyrics).slice(0,12000)},fileName:String(fileName||"song.mp3").slice(0,120),size,mimeType:"audio/mpeg",chunkCount,status:"uploading",createdAt:new Date().toISOString()});
   return json({ok:true,id});
  }
  const meta=await store.get("song:"+id,{type:"json"});
  if(!meta)return json({error:"Song upload session not found"},404);
  if(action==="chunk"){
   if(meta.status!=="uploading")return json({error:"Upload is not active"},409);
   const index=Number(body.index);if(!Number.isInteger(index)||index<0||index>=meta.chunkCount)return json({error:"Invalid chunk index"},400);
   if(typeof body.data!=="string"||body.data.length>1500000)return json({error:"Invalid chunk data"},400);
   const bytes=Buffer.from(body.data,"base64");if(bytes.length>1024*1024)return json({error:"Chunk too large"},400);
   await store.set("audio:"+id+":"+index,new Blob([bytes],{type:"audio/mpeg"}));
   return json({ok:true,index});
  }
  if(action==="complete"){
   for(let i=0;i<meta.chunkCount;i++){if(!await store.getMetadata("audio:"+id+":"+i))return json({error:"缺少音频分段 "+i},400)}
   meta.status="ready";meta.completedAt=new Date().toISOString();await store.setJSON("song:"+id,meta);
   return json({ok:true,id});
  }
  return json({error:"Unknown action"},400);
 }catch(error){return json({error:error?.message||"Storage error"},500)}
};