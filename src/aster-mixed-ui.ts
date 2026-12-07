import {ASTER_MIXED_MODES,type AsterMixedState} from '../shared/aster-mixed';
/** Rex <game88521@gmail.com>. Explicit creation setting; never joins or starts a room. */
export function mountAsterMixedEntry(host:HTMLElement,mode:HTMLSelectElement,practice:HTMLInputElement){
 const label=document.createElement('label'),check=document.createElement('input'),difficulty=document.createElement('select'),note=document.createElement('p');check.type='checkbox';check.id='aster-mixed-enabled';
 label.textContent='2～3真人混合隊戰，AI補足四席 ';label.append(check);difficulty.id='aster-mixed-difficulty';difficulty.setAttribute('aria-label','混合隊戰AI難度');
 for(const [value,text] of[['casual','入門'],['tactical','戰術']]){const o=document.createElement('option');o.value=value;o.textContent=text;difficulty.append(o);}
 note.textContent='依席位交錯分紅藍隊；兩真人各帶一台AI、三真人補一台。這是獨立混合場，不列四真人戰績；與AI搶旗課題互斥。';host.append(label,difficulty,note);
 let lastLocked=false;
 function render(locked:boolean){lastLocked=locked;const valid=(ASTER_MIXED_MODES as readonly string[]).includes(mode.value);label.hidden=difficulty.hidden=note.hidden=!valid;check.disabled=locked||!valid||practice.checked;difficulty.disabled=locked||!valid||!check.checked||practice.checked;}
 check.addEventListener('change',()=>render(lastLocked));
 // Entry locks its controls before reading options. Disabled presentation must not erase that explicit selection.
 return{render,select(enabled:boolean){check.checked=enabled&&!practice.checked&&(ASTER_MIXED_MODES as readonly string[]).includes(mode.value);render(lastLocked);},options():{mixed?:{difficulty:AsterMixedState['difficulty']}}{return check.checked&&!practice.checked&&(ASTER_MIXED_MODES as readonly string[]).includes(mode.value)?{mixed:{difficulty:difficulty.value as AsterMixedState['difficulty']}}:{};}};
}
