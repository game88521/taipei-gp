import { TOWER_101 } from './track';
import type { RoadNet, Seg } from './citydata';
import {radarPoint,type FrontierRadarFriend} from './frontier-radar';
import type {PrismCtfMarker} from './prism-ctf-tactics';

// 小地圖：以車子為中心、車頭朝上，畫半徑 220 m 內的道路

const RANGE = 220;
const COLORS = ['#f4c84a', '#e8e8e8', '#cfcfcf', '#9a9a9a', '#777'];
const WIDTH = [4, 3.2, 2.6, 1.6, 1.2];

export class Minimap {
  private g: CanvasRenderingContext2D;
  private tmp: Seg[] = [];
  private tmp2: Seg[] = [];
  constructor(private canvas: HTMLCanvasElement, private net: RoadNet) {
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * dpr || 300;
    canvas.height = canvas.clientHeight * dpr || 300;
    this.g = canvas.getContext('2d')!;
  }

  draw(x: number, z: number, h: number, extra?: { route: [number, number][] | null; next: [number, number] | null; rivals: { x: number; z: number; color?: string }[]; flags: { x: number; z: number }[];friends?:readonly FrontierRadarFriend[];tactical?:readonly PrismCtfMarker[] }) {
    const g = this.g, W = this.canvas.width, H = this.canvas.height, k = W / 2 / RANGE;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.save();
    g.beginPath();
    g.arc(W / 2, H / 2, W / 2 - 1, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = 'rgba(14,16,24,0.78)';
    g.fillRect(0, 0, W, H);
    // 世界座標 → 畫面：車子在中心，車頭方向朝上
    g.translate(W / 2, H / 2);
    g.rotate(Math.PI + h);
    g.scale(k, k);
    g.translate(-x, -z);
    g.lineCap = 'round';
    const segs = this.net.segGrid.query(x, z, RANGE * 1.42, this.tmp);
    for (let c = 4; c >= 0; c--) {
      g.strokeStyle = COLORS[c];
      g.lineWidth = WIDTH[c] / k * (W / 300);
      g.beginPath();
      for (const s of segs) {
        if (s.way.c !== c) continue;
        g.moveTo(s.x1, s.z1);
        g.lineTo(s.x2, s.z2);
      }
      g.stroke();
    }
    // 隧道：虛線；高架：深色描邊＋珊瑚紅，畫在地面道路上面
    const ds = this.net.deckGrid.query(x, z, RANGE * 1.42, this.tmp2);
    const line = (e: 1 | 2) => { g.beginPath(); for (const s of ds) if (s.way.e === e) { g.moveTo(s.x1, s.z1); g.lineTo(s.x2, s.z2); } g.stroke(); };
    const u = (n: number) => (n / k) * (W / 300);
    g.setLineDash([u(5), u(4)]);
    g.strokeStyle = '#8fa3c0'; g.lineWidth = u(2.6); line(2);
    g.setLineDash([]);
    g.strokeStyle = '#1a1c24'; g.lineWidth = u(5.4); line(1);
    g.strokeStyle = '#ef7a62'; g.lineWidth = u(3.4); line(1);
    const px = (n: number) => (n / k) * (W / 300);
    if (extra?.route) {
      g.strokeStyle = '#ff9a1a';
      g.lineWidth = px(5);
      g.beginPath();
      extra.route.forEach(([rx, rz], i) => (i ? g.lineTo(rx, rz) : g.moveTo(rx, rz)));
      g.stroke();
    }
    if (extra?.next) {
      g.fillStyle = '#ffd400';
      g.beginPath();
      g.arc(extra.next[0], extra.next[1], px(8), 0, Math.PI * 2);
      g.fill();
    }
    for (const r of extra?.rivals ?? []) {
      g.fillStyle = r.color ?? '#4fc3ff';
      g.beginPath();
      g.arc(r.x, r.z, px(6), 0, Math.PI * 2);
      g.fill();
    }
    for (const f of extra?.flags ?? []) {
      g.fillStyle = '#ff8a1a';
      g.strokeStyle = '#fff';
      g.lineWidth = px(2);
      g.beginPath();
      g.arc(f.x, f.z, px(9), 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    // 101
    g.fillStyle = '#5fd0c0';
    g.beginPath();
    g.arc(TOWER_101.x, TOWER_101.z, 9 / k * (W / 300), 0, Math.PI * 2);
    g.fill();
    // Names stay upright while roads rotate. Distant friends remain on the radar rim.
    if(extra?.friends?.length){
      g.save();g.setTransform(1,0,0,1,0,0);const unit=W/300;
      for(const friend of extra.friends.slice(0,3)){
        const p=radarPoint(x,z,h,friend,RANGE);if(!p)continue;const sx=W/2+p.x*k,sy=H/2+p.y*k;
        g.save();g.translate(sx,sy);g.rotate(p.angle);g.fillStyle=friend.color;g.strokeStyle='#101824';g.lineWidth=2*unit;g.beginPath();g.moveTo(0,-8*unit);g.lineTo(6*unit,6*unit);g.lineTo(-6*unit,6*unit);g.closePath();g.fill();g.stroke();g.restore();
        g.font=`bold ${12*unit}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#101824';const text=String(friend.slot+1)+(friend.dy>1.8?'↑':friend.dy< -1.8?'↓':'');g.fillRect(sx-12*unit,sy+8*unit,24*unit,16*unit);g.fillStyle=friend.color;g.fillText(text,sx,sy+16*unit);
      }g.restore();
    }
    // CTF objective icons stay upright and clamp to the map rim; no raw player data.
    if(extra?.tactical?.length){g.save();g.setTransform(1,0,0,1,0,0);const unit=W/300,c=Math.cos(h),s=Math.sin(h);for(const marker of extra.tactical.slice(0,4)){if(![marker.x,marker.z].every(Number.isFinite))continue;const dx=marker.x-x,dz=marker.z-z,distance=Math.hypot(dx,dz),scale=distance>RANGE*.78?RANGE*.78/distance:1,sx=W/2+(-c*dx+s*dz)*scale*k,sy=H/2+(-s*dx-c*dz)*scale*k,color=marker.team==='red'?'#ff8090':'#83d5ff',radius=(marker.primary?10:8)*unit,vertices=marker.team==='red'?3:4;g.beginPath();for(let i=0;i<vertices;i++){const a=-Math.PI/2+i*Math.PI*2/vertices,px=sx+Math.cos(a)*radius,py=sy+Math.sin(a)*radius;if(i===0)g.moveTo(px,py);else g.lineTo(px,py);}g.closePath();g.fillStyle='#07121f';g.fill();g.strokeStyle=color;g.lineWidth=(marker.primary?3:2)*unit;g.stroke();g.font=`bold ${11*unit}px sans-serif`;g.textAlign='center';g.textBaseline='top';g.fillStyle='#07121f';g.fillRect(sx-9*unit,sy+10*unit,18*unit,14*unit);g.fillStyle=color;g.fillText(marker.kind==='base'?'家':'旗',sx,sy+10*unit);}g.restore();}
    g.restore();
    // 自己的車（固定在中心朝上）
    g.setTransform(1, 0, 0, 1, W / 2, H / 2);
    g.fillStyle = '#ff3b30';
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -12 * (W / 300));
    g.lineTo(8 * (W / 300), 9 * (W / 300));
    g.lineTo(-8 * (W / 300), 9 * (W / 300));
    g.closePath();
    g.fill();
    g.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(W / 2, H / 2, W / 2 - 1, 0, Math.PI * 2);
    g.stroke();
  }
}
