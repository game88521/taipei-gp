/** Reload hints contain navigation only. Progress and private seat proofs keep their existing owners. */
export const ASTER_RECOVERY_VERSION = 'aster-recovery-v1';
export const ASTER_RECOVERY_KEY = 'taipei-gp-aster-recovery-v1';
export interface AsterRecovery { version: 1; path: string; target: string; message: string; at: number; seatDeadline?: number }
type HintStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const targets = new Set(['menu','season','weekend','free','taxi','street','social','duty','rally','practice','coop','city-race','workshop','games','multiplayer','dawn-hide','dawn-puzzle','dawn-ball']);
function storage(): HintStorage | null { try { return sessionStorage; } catch { return null; } }
export function writeAsterRecovery(value: Omit<AsterRecovery,'version'|'at'>, source: HintStorage | null = storage(), now = Date.now()) {
  const hint: AsterRecovery = { ...value, version: 1, at: now };
  try { const raw = JSON.stringify(hint); source?.setItem(ASTER_RECOVERY_KEY, raw); return source?.getItem(ASTER_RECOVERY_KEY) === raw; } catch { return false; }
}
export function readAsterRecovery(path: string, source: HintStorage | null = storage(), now = Date.now()): AsterRecovery | null {
  try { const raw = source?.getItem(ASTER_RECOVERY_KEY); if (!raw || raw.length > 3000) return null; const h = JSON.parse(raw);
    if (h.version !== 1 || h.path !== path || !targets.has(h.target) || typeof h.message !== 'string' || h.message.length > 1200 || !Number.isSafeInteger(h.at) || now < h.at || now - h.at > 86400000 || h.seatDeadline !== undefined && (!Number.isSafeInteger(h.seatDeadline) || h.seatDeadline < h.at || h.seatDeadline > h.at + 15000)) return null;
    return h;
  } catch { return null; }
}
export function clearAsterRecovery(source: HintStorage | null = storage()) { try { source?.removeItem(ASTER_RECOVERY_KEY); } catch { /* The hint is optional; never remove progress or seat proof keys. */ } }
export function asterRecoveryMessage(hint: AsterRecovery, now = Date.now()) {
  return hint.message + (hint.seatDeadline === undefined ? '' : now < hint.seatDeadline ? ` 原席保留最多剩餘 ${Math.ceil((hint.seatDeadline-now)/1000)} 秒；請在模式面板手動續接，接回後仍須確認操控。` : ' 原15秒保留期限已過；請先確認房間狀態。站間續局僅可使用已保存的全員摘要與本瀏覽器私密原席證明，不會自動恢復本場。');
}
/** Explicit navigation opens the owner's panel; it never starts a race or claims a seat. */
export function mountAsterRecovery(hint: AsterRecovery | null, open: (target: string) => void) {
  if (!hint) return;
  const overlay=document.createElement('div'),card=document.createElement('div'),title=document.createElement('h2'),body=document.createElement('p'),go=document.createElement('button'),dismiss=document.createElement('button');
  overlay.id='aster-recovery';overlay.className='overlay';overlay.setAttribute('role','alertdialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','畫面中斷後的進度');
  Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'10000',display:'grid',placeItems:'center',background:'rgba(0,0,0,.88)',padding:'24px'});
  card.className='card';Object.assign(card.style,{maxWidth:'560px',background:'#15202b',color:'#fff',padding:'24px',borderRadius:'12px'});
  title.textContent='畫面已重新載入';body.textContent=asterRecoveryMessage(hint);body.style.lineHeight='1.7';go.textContent=hint.target==='menu'?'回到主選單':'回到剛才的模式';dismiss.textContent='留在主選單';go.type=dismiss.type='button';
  const close=()=>{clearAsterRecovery();overlay.remove();};go.onclick=()=>{close();open(hint.target);};dismiss.onclick=close;card.append(title,body,go,dismiss);overlay.append(card);document.body.append(overlay);go.focus();
}
