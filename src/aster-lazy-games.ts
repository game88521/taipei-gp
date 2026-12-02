import {lazyCity} from './summit-lazy-city';
type Mount=typeof import('./aster-games-ui').mountAsterGames;
/** Rex <game88521@gmail.com>. City games load only after an explicit launch. */
export const mountAsterGames:Mount=hooks=>lazyCity<ReturnType<Mount>>({
 id:'btn-aster-games',text:'一車雙控／AI目標車護送',hooks,insert:b=>{b.hidden=!hooks.isCity;hooks.host.append(b);},load:async()=>(await import('./aster-games-ui')).mountAsterGames,notify:hooks.notify,
 selection:b=>{const value=b.dataset.asterMode;delete b.dataset.asterMode;return[value==='escort'?'escort':'dual'];},
 fallback:{active:false,busy:false,opened:false,mode:'dual',client:null,step(){},frame(){},navInfo:()=>null,getmode:()=>null},
});
