// Rex <game88521@gmail.com>. Bounded server-side evidence; no room identifiers or player data in reports.
const percentile=(rows,p)=>rows.length?rows[Math.floor((rows.length-1)*p)]:null;
const round=n=>Math.round(n*1000)/1000;
export class CedarDelayWindow{
 constructor(limit=600){this.limit=limit;this.rows=[];}
 sample(ms){if(!Number.isFinite(ms)||ms<0)return;this.rows.push(ms);if(this.rows.length>this.limit)this.rows.shift();}
 snapshot(){const rows=[...this.rows].sort((a,b)=>a-b);return{samples:rows.length,p50Ms:rows.length?round(percentile(rows,.5)):null,p95Ms:rows.length?round(percentile(rows,.95)):null,maxMs:rows.length?round(rows.at(-1)):null};}
}
export class CedarTransportMetrics{
 constructor(limit=600){this.limit=limit;this.rooms=new Map();}
 record(key,{at,payloads,cpuMs,serializations}){let rows=this.rooms.get(key);if(!rows){rows=[];this.rooms.set(key,rows);}rows.push({at,payloads,cpuMs,serializations});if(rows.length>this.limit)rows.shift();}
 sweep(rooms){for(const key of this.rooms.keys())if(!rooms.has(key))this.rooms.delete(key);}
 snapshot(){
  const rooms=[];for(const rows of this.rooms.values()){
   const sizes=[],sent=rows.reduce((sum,row)=>sum+row.payloads.reduce((n,p)=>{for(let i=0;i<p.recipients;i++)sizes.push(p.bytes);return n+p.bytes*p.recipients;},0),0),windowMs=rows.length?Math.max(100,rows.at(-1).at-rows[0].at+100):0;sizes.sort((a,b)=>a-b);
   rooms.push({broadcasts:rows.length,sentBytes:sent,windowMs,bytesPerSecond:windowMs?round(sent*1000/windowMs):0,meanSnapshotBytes:sizes.length?round(sizes.reduce((a,b)=>a+b,0)/sizes.length):null,p95SnapshotBytes:percentile(sizes,.95),serializationCpuMs:round(rows.reduce((sum,row)=>sum+row.cpuMs,0)),serializations:rows.reduce((sum,row)=>sum+row.serializations,0)});
  }
  return{window:'last600-broadcasts-per-active-room',rooms,activeRooms:rooms.length,sentBytes:rooms.reduce((sum,r)=>sum+r.sentBytes,0),bytesPerSecond:round(rooms.reduce((sum,r)=>sum+r.bytesPerSecond,0)),serializations:rooms.reduce((sum,r)=>sum+r.serializations,0),serializationCpuMs:round(rooms.reduce((sum,r)=>sum+r.serializationCpuMs,0))};
 }
}
