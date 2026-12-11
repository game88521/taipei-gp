// Rex <game88521@gmail.com>. UTF-8 payload accounting, excluding WS framing/TLS/retransmissions.
export class DawnSendMetrics {
 constructor(){this.sent=0;this.bytes=0;this.rejected=0;this.errors=0;this.queuedHigh=0;this.payloads=[];}
 record(bytes,queued){this.sent++;this.bytes+=bytes;this.queuedHigh=Math.max(this.queuedHigh,queued+bytes);this.payloads.push(bytes);if(this.payloads.length>600)this.payloads.shift();}
 snapshot(){const sorted=[...this.payloads].sort((a,b)=>a-b);return{sent:this.sent,utf8Bytes:this.bytes,backpressureClosed:this.rejected,sendErrors:this.errors,queuedHighBytes:this.queuedHigh,payloadWindow:sorted.length,p95PayloadBytes:sorted.length?sorted[Math.ceil(sorted.length*.95)-1]:null,note:'payload UTF8 only; no names, codes, tokens, WS framing, TLS or retransmissions'};}
}
/** `wire` is either local text or prepareOrbitMessage's immutable {raw,bytes}. Never accepts an external byte claim. */
export function dawnSendRaw(ws,wire,limit,reason,metrics){
 if(!ws||ws.readyState!==1)return false;
 try{
  const raw=typeof wire==='string'?wire:wire.raw,bytes=typeof wire==='string'?Buffer.byteLength(raw):wire.bytes;
  const queued=ws.bufferedAmount??0;
  if(typeof raw!=='string'||!Number.isSafeInteger(bytes)||bytes<0||!Number.isFinite(queued)||queued<0||queued+bytes>limit){if(metrics)metrics.rejected++;ws.close(1013,reason);return false;}
  ws.send(raw);metrics?.record(bytes,queued);return true;
 }catch{if(metrics)metrics.errors++;ws.terminate?.();return false;}
}
