import {lazyCity} from './summit-lazy-city';
type Mount=typeof import('./cedar-team-orienteer-ui').mountCedarTeamOrienteer;
export const mountCedarTeamOrienteer:Mount=hooks=>lazyCity<ReturnType<Mount>>({id:'btn-cedar-orienteer',text:'團隊分工積分定向',hooks,insert:button=>{button.hidden=!hooks.isCity;hooks.host.append(button);},load:async()=>(await import('./cedar-team-orienteer-ui')).mountCedarTeamOrienteer,notify:hooks.notify,fallback:{active:false,busy:false,opened:false,mode:'team-orienteer',client:null,step(){},frame(){},navInfo:()=>null}});
