// Rex <game88521@gmail.com>. Local-only adapter to the reusable HTTP fixture.
// This mock intentionally requires repository files; never push/deploy it.
const http=require('node:http');
const path=require('node:path');

async function main(){
 const module=require(path.resolve(__dirname,'../../../tools/dev-tests/cedar-recovery-http-fixture.mjs'));
 const fixture=module.createCedarFixture({responseDelayMs:1000});await fixture.start();
 const body=async req=>{
  if(req.body!==undefined)return typeof req.body==='string'?JSON.parse(req.body):req.body;
  let raw='';for await(const chunk of req)raw+=chunk;return JSON.parse(raw);
 };
 const json=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
 const server=http.createServer(async(req,res)=>{
  try{
   if(req.method==='POST'&&req.url==='/__fixture-control'){
    const request=await body(req);
    if(request.action==='advance')fixture.advance(request.ms);
    else if(request.action==='mode')fixture.mode(request.name);
    else if(request.action!=='inspect')return json(res,501,{error:'Unmodeled local control'});
    return json(res,200,{now:fixture.now,mode:fixture.mode(),rows:[...fixture.rows],trace:fixture.trace});
   }
   if(req.method!=='POST'||req.url!=='/')return json(res,501,{error:'Unmodeled dependency call'});
   const response=await fetch(fixture.url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(await body(req))});
   const bytes=Buffer.from(await response.arrayBuffer());if(res.destroyed)return;
   res.writeHead(response.status,{'Content-Type':response.headers.get('content-type')||'application/json','Cache-Control':'no-store'});res.end(bytes);
  }catch(error){if(!res.destroyed)json(res,500,{error:String(error.message)});}
 });
 server.listen(Number(process.env.PORT||4518));
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{server.closeAllConnections();server.close();void fixture.close().finally(()=>process.exit(0));});
}
main().catch(error=>{console.error(String(error.stack||error));process.exitCode=1;});
