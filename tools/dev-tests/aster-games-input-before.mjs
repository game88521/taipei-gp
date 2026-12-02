// Captured verbatim pre-fix UI.step. Test-only callback-rate baseline; no live/player data.
export default {
  "v": 1,
  "sourcePath": "src/aster-games-ui.ts",
  "sourceSha256": "85fa3860811bf60805cb7c9188ee8fe3a2495a1b1046e5360c5f339a0fd16a97",
  "stepSha256": "3ec781ea9b398e14e935e20a345c485c25741560c87b1dee84aa692dd58b3f32",
  "purpose": "Verbatim pre-fix dt accumulator; Node callback-rate regression only, no physics or FPS claim",
  "step": "function step(dt:number){if(!entered||disposed)return;client.checkConnection();const r=client.room,p=client.self;if(!r||!p||r.phase==='finished')return;accumulator=Math.min(.1,accumulator+Math.max(0,dt));while(accumulator>=1/30){accumulator-=1/30;const raw=o.input(),active=client.fresh&&r.phase==='running'&&p.confirmed&&!opened&&o.isDriving()&&!document.hidden&&document.hasFocus();client.input({steer:active&&p.role!=='pedals'?raw.steer:0,throttle:active&&p.role!=='steer'&&raw.throttle&&!raw.brake,brake:active&&p.role!=='steer'&&raw.brake,active});}if(!client.fresh)o.car.vx=o.car.vz=o.car.w=0;}"
};
