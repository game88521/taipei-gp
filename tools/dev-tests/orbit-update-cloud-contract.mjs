// Rex <game88521@gmail.com>. Local-only additive contract maintenance; never publishes.
import {readFile,writeFile} from 'node:fs/promises';
const at=name=>new URL('../../'+name,import.meta.url);
const spec=JSON.parse(await readFile(at('postman/lantern.openapi.json'),'utf8')),cloud=spec.paths['/api/cloud'];
spec.info.version='1.1.0';
const integer={type:'integer',minimum:1,maximum:9007199254740991};
const version={type:'object',required:['revision','updatedAt','backup'],properties:{revision:{...integer,minimum:0},updatedAt:{type:'string',format:'date-time'},backup:{description:'parseAtlasBackup驗證的完整備份或初始null；UTF8上限3,000,000bytes。',type:['object','null']}}};
const summary={type:'object',required:['revision','updatedAt','bytes','slots','replays'],additionalProperties:false,properties:{revision:integer,updatedAt:{type:'string',format:'date-time'},bytes:{type:'integer',minimum:0},slots:{type:'integer',minimum:0},replays:{type:'integer',minimum:0,maximum:5}}};
cloud.get.description='預設向後相容回傳目前單一版本。history=1僅讀取有限版本metadata；revision=N讀取單一還原點。兩參數互斥。還原點可能因上傳、容量輪替而過期；404 version-not-found需重讀清單。';
cloud.get.parameters=[{name:'history',in:'query',schema:{type:'string',enum:['1']},description:'僅版本列表，不傳送所有backup。'},{name:'revision',in:'query',schema:integer,description:'選定單一版本；不得與history合用。'}];
cloud.get.responses['200']={description:'目前版本／指定還原點，或history=1的有界metadata列表。',content:{'application/json':{schema:{oneOf:[version,{type:'object',required:['revision','updatedAt','versions','retention'],properties:{revision:{type:'integer',minimum:0},updatedAt:{type:'string',format:'date-time'},versions:{type:'array',maxItems:5,items:summary},retention:{type:'object',properties:{previousVersions:{const:4},previousBytes:{const:6000000}},required:['previousVersions','previousBytes']}}}]}}}};
cloud.get.responses['404']={description:'version-not-found：還原點不存在、已輪替或屬其他帳戶。',content:{'application/json':{schema:{type:'object',properties:{error:{const:'version-not-found'}},required:['error']}}}};
const properties={expectedRevision:{type:'integer',minimum:0,maximum:9007199254740990},operationId:{type:'string',format:'uuid'}};
cloud.put.description='上傳或還原都在同一原子操作驗證認證／收據／CAS、保留前一版本與輪替。上傳與restoreRevision二選一。還原內容另存expectedRevision+1，不倒退版本、不改本機；同operationId與同payload重送24h內回原收據，即使來源還原點已輪替。每次非重送寫入至少間隔3s。';
cloud.put.requestBody={required:true,content:{'application/json':{
 schema:{oneOf:[
  {type:'object',required:['expectedRevision','operationId','backup'],properties:{...properties,backup:{type:'object',description:'parseAtlasBackup驗證的備份，JSON UTF8最多3,000,000bytes。'}},not:{required:['restoreRevision']}},
  {type:'object',required:['expectedRevision','operationId','restoreRevision'],properties:{...properties,restoreRevision:{...integer,description:'小於expectedRevision且仍存在的舊還原點。'}},not:{required:['backup']}}
 ]},examples:{restore:{value:{expectedRevision:6,operationId:'00000000-0000-4000-8000-000000000006',restoreRevision:3}}}
}}};
cloud.put.responses['404']=structuredClone(cloud.get.responses['404']);
cloud.delete.description='版本吻合才原子刪除帳戶與所有歷史還原點；其他裝置憑證立即失效，本機存檔保留。';
await writeFile(at('postman/lantern.openapi.json'),JSON.stringify(spec,null,2)+'\n');
const collection=JSON.parse(await readFile(at('postman/lantern.postman_collection.json'),'utf8'));
for(const [key,value]of [['historyRevision','1'],['expectedRevision','2'],['restoreOperationId','00000000-0000-4000-8000-000000000006']])if(!collection.variable.some(v=>v.key===key))collection.variable.push({key,value});
const headers=[{key:'Content-Type',value:'application/json'},{key:'X-Sync-Account',value:'{{syncAccount}}'},{key:'Authorization',value:'Bearer {{syncKey}}'}];
const items=[
 {name:'讀取雲端還原點列表',request:{method:'GET',header:headers,url:'{{baseUrl}}/api/cloud?history=1'},checks:['pm.test("版本metadata有界且不含backup",()=>{if(pm.response.code===200){const b=pm.response.json();pm.expect(b.versions).to.be.an("array");pm.expect(b.versions.length).to.be.at.most(5);pm.expect(b.retention).to.eql({previousVersions:4,previousBytes:6000000});for(const v of b.versions)pm.expect(v).not.to.have.property("backup");}});']},
 {name:'讀取單一雲端還原點',request:{method:'GET',header:headers,url:'{{baseUrl}}/api/cloud?revision={{historyRevision}}'},checks:['pm.test("選定版本或已過期",()=>{pm.expect([200,401,404,503,504]).to.include(pm.response.code);if(pm.response.code===200)pm.expect(pm.response.json().revision).to.eql(Number(pm.variables.get("historyRevision")));if(pm.response.code===404)pm.expect(pm.response.json().error).to.eql("version-not-found");});']},
 {name:'明確將舊內容另存新雲端版本',request:{method:'PUT',header:headers,url:'{{baseUrl}}/api/cloud',description:'會改動本機測試帳戶的雲端資料。先比較並明確確認；每次新操作請更新restoreOperationId，重送保留同一值。',body:{mode:'raw',raw:'{\n  "expectedRevision": {{expectedRevision}},\n  "operationId": "{{restoreOperationId}}",\n  "restoreRevision": {{historyRevision}}\n}',options:{raw:{language:'json'}}}},checks:['pm.test("還原不倒退版本",()=>{pm.expect([200,400,401,404,409,429,503,504]).to.include(pm.response.code);if(pm.response.code===200)pm.expect(pm.response.json().revision).to.eql(Number(pm.variables.get("expectedRevision"))+1);});']},
];
for(const {checks,...item}of items)if(!collection.item.some(v=>v.name===item.name))collection.item.push({...item,event:[{listen:'test',script:{type:'text/javascript',exec:checks}}]});
await writeFile(at('postman/lantern.postman_collection.json'),JSON.stringify(collection,null,2)+'\n');
let contract=await readFile(at('postman/lantern-contract.md'),'utf8');const marker='## Orbit 雲端歷史還原點';if(!contract.includes(marker))contract+='\n'+marker+'\n\n除目前版本外，原子保存最多4個舊版本，舊版本原始UTF8合計最多6,000,000bytes，超限先刪最舊。每份上傳備份UTF8最多3,000,000bytes。初始空版本不保存。歷史key不含遞迴歷史；刪帳戶同時刪所有歷史。\n\n- `GET /api/cloud`：原格式不變，僅目前版本。\n- `GET /api/cloud?history=1`：`{revision,updatedAt,versions:[{revision,updatedAt,bytes,slots,replays}],retention:{previousVersions:4,previousBytes:6000000}}`，最多5列，不含備份內容。\n- `GET /api/cloud?revision=N`：單一還原點`{revision,updatedAt,backup}`，不存在／容量輪替回404 `version-not-found`。query互斥且需認證，不接受其他query。\n- `PUT /api/cloud {expectedRevision,operationId,restoreRevision}`：與backup互斥，來源須大於0且小於expectedRevision。在原子CAS內讀取仍存在的歷史內容，另存為新版本expectedRevision+1；保留原目前版本。不直接改本機。來源已輪替404、CAS過期409；均不改內容。\n\n同operationId與同payload的24h收據重送不重複遞增／加歷史，即使來源已輪替；不同payload409。上傳與還原共用3s頻率限制及單請求7s總期限。UI先讀列表、選版本、比較本機各類差異，再選既有逐類本機還原預覽；另存雲端需獨立明確勾選。跨帳戶、過期比較、尚未比較都不能觸發還原。\n\n本機證據：orbit-cloud-node與orbit-cloud-browser走真HTTP handler＋有狀態Redis REST command替身，不等於真Redis／Lua或公開平台部署。原collection既有assertions保留，新增history讀取與明確還原請求；秘密變數仍由玩家自行保存，不寫入檔案。\n';await writeFile(at('postman/lantern-contract.md'),contract);
const client=at('src/lantern-cloud-client.ts'),text=await readFile(client,'utf8');if(!text.includes("'version-not-found':"))await writeFile(client,text.replace("'not-configured':","'version-not-found':'這個雲端還原點已輪替或不存在，請重新讀取還原點清單。','not-configured':"));
console.log(JSON.stringify({status:'UPDATED',published:false,existingAssertionsPreserved:true}));
