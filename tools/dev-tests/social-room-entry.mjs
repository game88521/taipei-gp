import assert from 'node:assert/strict';

const TIMEOUT_MS = 180000;

export async function socialEntryDiagnostics(harness, page) {
 if (!page) return {page:null,error:'Browser page was not created'};
 const browser = await page.evaluate(`(()=>{
  const g=window.__gp?.expeditionSocial,c=g?.client,r=c?.room,scene=window.__gp?.dawnScene;
  const self=r?.players?.find(p=>p.id===c?.selfId);
  return {at:Date.now(),performanceNow:performance.now(),exists:!!g,state:window.__gp?.state??null,
   scene:scene?{ready:scene.ready,loading:scene.loading,attempts:scene.attempts,error:scene.error}:null,
   busy:g?.busy??null,active:g?.active??null,opened:g?.opened??null,status:c?.status??null,
   message:c?.message??null,controlGated:c?.controlGated??null,
   snapshotAgeMs:typeof c?.lastStateAt==='number'?Date.now()-c.lastStateAt:null,
   socketReadyState:c?.ws?.readyState??null,sockets:(window.__frontierSockets??[]).length,
   statusText:document.getElementById('social-status')?.textContent??null,
   room:r?{code:r.code,runId:r.runId,mode:r.mode,phase:r.phase,revision:r.revision,serverTime:r.serverTime,
    practice:r.practice?{v:r.practice.v,lesson:r.practice.lesson,completed:r.practice.completed}:null,
    aiDifficulty:r.aiDifficulty??null,selfSlot:self?.slot??null,
    players:r.players?.map(p=>({slot:p.slot,ready:p.ready,connected:p.connected,bot:!!p.bot}))}:null};
 })()`);
 const service = harness.app?.socialService;
 const authority = service ? {at:Date.now(),connections:service.clients.size,rooms:[...service.rooms.values()].map(r=>({
  code:r.code,runId:r.runId,mode:r.mode,phase:r.phase,reason:r.reason,revision:r.revision,
  practice:r.practice?{v:r.practice.v,lesson:r.practice.lesson,completed:r.practice.completed}:null,
  players:[...r.players.values()].map(p=>({slot:p.slot,ready:p.ready,connected:!!(p.client||p.bot),bot:!!p.bot})),
 }))} : null;
 return {property:'expeditionSocial',page:page.label,browser,authority};
}

export async function waitSocialRoom(harness, page) {
 const observation = {property:'expeditionSocial',page:page.label,timeoutMs:TIMEOUT_MS,startedAt:new Date().toISOString(),status:'WAITING'};
 (harness.report.cityEntryWaits ??= []).push(observation);
 try {
  observation.before = await socialEntryDiagnostics(harness, page);
  await page.until(`(()=>{const g=window.__gp?.expeditionSocial,c=g?.client;
   return g?.busy===false&&(g.active===true&&c?.status==='connected'&&!!c.room||c?.status==='closed');})()`, TIMEOUT_MS);
  observation.after = await socialEntryDiagnostics(harness, page);
  const {active, busy, status, room} = observation.after.browser;
  assert.deepEqual({active,busy,status,hasRoom:!!room},{active:true,busy:false,status:'connected',hasRoom:true},
   'City entry must finish preparing the scene, borrowing the car and joining the authority room. '+JSON.stringify(observation.after));
  observation.status = 'PASS';
  return observation.after;
 } catch (error) {
  observation.status = 'FAIL';
  observation.error = String(error.stack ?? error);
  observation.after = await socialEntryDiagnostics(harness, page).catch(error=>({error:String(error)}));
  throw error;
 } finally {
  observation.finishedAt = new Date().toISOString();
 }
}
