import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
export const DAWN_NEUTRAL={steer:0,throttle:false,brake:false,active:true};
export class DawnFakeSocket extends EventEmitter{readyState=1;bufferedAmount=0;sent=[];send(raw){this.sent.push(JSON.parse(raw));if(this.sent.length>40)this.sent.shift();}close(code,reason){if(this.readyState!==1)return;this.readyState=3;this.closed={code,reason};this.emit('close');}ping(){}terminate(){this.close(1006,'fixture');}}
export function dawnFixture(Service,version,{seats=2,...options}={}){
 let now=100000;const service=new Service({now:()=>now,...options}),clients=[],seq=new Map();
 for(let i=0;i<seats;i++){const c=service.accept(new DawnFakeSocket());service.receive(c,i?{type:'join',v:version,name:'測試車手'+i,code:clients[0].room.code}:{type:'create',v:version,name:'測試車手0',...service.mode==='ball'?{seats}:{}},now);clients.push(c);}
 const r=clients[0].room,base=(c,type,extra={})=>({type,v:version,code:r.code,runId:r.runId,revision:r.revision,epoch:c.player.epoch,...extra});
 const input=(c,value=DAWN_NEUTRAL)=>{const key=c.player.id+':'+c.player.epoch,n=(seq.get(key)??0)+1;seq.set(key,n);service.receive(c,base(c,'input',{seq:n,input:value}),now);};
 const advance=(ms,controls=()=>DAWN_NEUTRAL)=>{const end=now+ms;let count=0;while(now+1000/60<=end+.001){if(count++%2===0)for(const c of clients)if(c.player&&c.player.client===c)input(c,r.phase==='running'&&c.player.confirmed?controls(c):DAWN_NEUTRAL);now+=1000/60;service.tick(now);}return now;};
 const start=()=>{advance(750);for(const c of clients)service.receive(c,base(c,'ready',{ready:true}),now);service.receive(clients[0],base(clients[0],'start'),now);advance(3050);assert.equal(r.phase,'running');};
 const confirm=()=>{advance(750);for(const c of clients)service.receive(c,base(c,'confirm'),now);advance(3050);};
 const until=(check,ms,controls)=>{const end=now+ms;while(!check()&&now<end)advance(50,controls);assert.ok(check(),'natural control condition timed out: '+JSON.stringify({mode:service.mode,phase:r.phase,reason:r.reason,data:r.engine.view(r,service,clients[0].player,now).data}));};
 return{service,clients,r,base,input,advance,start,confirm,until,get now(){return now;},jump(ms){now+=ms;service.tick(now);},connect(){return service.accept(new DawnFakeSocket());}};
}
/** An automated driving fixture observes authority goals but emits public controls only. */
export function dawnDrive(car,goal,max=5){const dx=goal.x-car.x,dz=goal.z-car.z,d=Math.hypot(dx,dz),speed=Math.hypot(car.vx,car.vz);if(d<1.6&&speed<.75)return DAWN_NEUTRAL;const error=Math.atan2(Math.sin(Math.atan2(dx,dz)-car.h-car.w*.12),Math.cos(Math.atan2(dx,dz)-car.h-car.w*.12)),turn=.62/(1+Math.abs(car.v)/16),steer=Math.max(-1,Math.min(1,-Math.atan2(2*2.7*Math.sin(error),Math.max(2,Math.min(d,7)))/turn)),wanted=Math.min(max,Math.sqrt(Math.max(0,d-1.2)*4),Math.abs(error)>.8?2.5:max);return{steer,throttle:car.v<wanted-.12,brake:car.v>wanted+.15,active:true};}
