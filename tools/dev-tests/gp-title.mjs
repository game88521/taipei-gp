// 開網址，等 document.title 以 prefix 開頭（最多 TMO 秒），印出 title
const [port, url, prefix, tmo = '400'] = process.argv.slice(2);
const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
let id = 0; const wait = new Map();
let exceptions = 0;
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') { exceptions++; console.log('EXC', JSON.stringify(d.params.exceptionDetails).slice(0, 300)); } if (wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await new Promise(r => ws.onopen = r);
await send('Runtime.enable');
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.result?.value;
const origin = process.env.GP_TEST_ORIGIN ?? 'http://127.0.0.1:4317';
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)) throw new Error('固定回歸只允許本機 HTTP origin');
await send('Page.navigate', { url: origin + '/?' + url });
let t = '';
for (let k = 0; k < +tmo; k++) { await new Promise(r => setTimeout(r, 1000)); t = await ev('document.title'); if (t && t.startsWith(prefix)) break; }
console.log(t); console.log('aiHits', await ev('window.__gp?.field?.aiHits'));
let dawnReportValid=true;
if(new URLSearchParams(url).has('gp')){
  const report=await ev('(()=>{const r=window.__gp?.dawnLatestGpReport;return r?{type:r.type,id:r.id,at:r.at,conditionStatus:r.conditionStatus,laps:r.context.laps,drivers:r.drivers.length,observedLaps:r.drivers.reduce((n,d)=>n+d.laps.length,0)}:null;})()');
  dawnReportValid=report?.type==='taipei-gp-dawn-gp-report'&&/^[a-f0-9]{24}$/.test(report.id)&&Number.isSafeInteger(report.at)&&report.at>1e12&&report.conditionStatus==='stable'&&report.drivers>1&&report.observedLaps>=report.laps;
  console.log('dawnGpReport',JSON.stringify(report));
  if(!dawnReportValid)console.error('實際BOT大獎賽未產生完整的本場賽後報告。');
}
if (!t?.startsWith(prefix)) console.error(`等待 ${prefix} 結果逾時（${tmo} 秒）`);
process.exit(exceptions === 0 && t?.startsWith(prefix) && dawnReportValid ? 0 : 1);
