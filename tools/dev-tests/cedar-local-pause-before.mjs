// Captured verbatim before the UI lifecycle correction. No modified product is loaded here.
export default {
  "dual": {
    "path": "src/cedar-dual-ui.ts",
    "sourceSha256": "1d4acba3e99b2a2851e9a2e39edc9318438ddb248a83fe3a88462fd8935e0aa7",
    "step": " function step(dt:number){if(!practice||disposed)return;const running=practice.phase==='running',active=running&&!panel.opened&&o.isDriving()&&!document.hidden&&document.hasFocus(),raw=o.input();practice.advance(dt,{steer:active&&practice.role==='steer'?raw.steer:0,throttle:active&&practice.role==='pedals'&&raw.throttle&&!raw.brake,brake:active&&practice.role==='pedals'&&raw.brake,active},!document.hidden&&document.hasFocus());const phase=practice.phase;if(phase!==lastPhase){lastPhase=phase;if(['handoff','paused','finished'].includes(phase)&&!panel.opened&&!document.hidden)open();render();}}"
  },
  "rides": {
    "path": "src/cedar-rides-ui.ts",
    "sourceSha256": "e758b84e5c9050e69b4810fb45da93fd23fa807d8ffe5b88b98fdee8cae4fd76",
    "step": " function step(dt:number){if(!entered||disposed)return;client?.checkConnection();const active=phase()==='running'&&!panel.opened&&o.isDriving()&&!document.hidden&&document.hasFocus()&&(!!local||!!client?.fresh&&!!client.self?.confirmed),i=o.input(),control={steer:active?i.steer:0,throttle:active&&i.throttle&&!i.brake,brake:active&&i.brake,active};if(local)local.advance(dt,control,!document.hidden&&document.hasFocus());else if(client?.self)client.input(control);}"
  }
};
