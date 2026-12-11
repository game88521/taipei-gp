import * as THREE from 'three';
import { makeFiller, buildFiller, fillerMaterial, WALLS, type Filler } from './filler';
import { buildSpecial, buildTrails } from './landmarks3d';
import { buildElevated, type ElevatedHits } from './elevated';
import { Surface } from './surface';
import { buildTunnels, holeAware, type TunnelHits } from './tunnel';
import { Trains } from './trains';
import { buildWater, buildMarket, buildLevee } from './riverside';
import { canvasTex, SHADOW_PER_M, bakedShadowMaterial, blobTexture } from './world';
import { TOWER_101, CITY_SIZE, type Track } from './track';
import { stage as loadingStage, fetchJson } from './loading';

// 真實台北：public/data/city.json 由 tools/build-city.mjs 從 OpenStreetMap 產生
// 地圖資料 © OpenStreetMap contributors（ODbL）

import { terrainHeight, groundH, decodeCity, Collider, type CityData, type Building } from './citydata';
import { TilePool } from './tilepool';
import type { GenOut } from './tilegen';
import { buildRoads, buildCrossings, buildStreetSigns, buildLandmarks, type Landmark } from './decor';
import type { Quality } from './quality';
import { scooterParkedGeo } from './models';
import { Breakables } from './breakables';
import { releaseCityTile } from './beacon-mobile-resources';
import { CityBuildBudget, CITY_BUILD_BUDGET_MS, CITY_URGENT_BUILD_BUDGET_MS, CITY_INSTANCE_BATCH, planCityTiles, checkStreamingSignal } from './lantern-streaming';
import {buildPrismCityLod,type PrismCityLodStats} from './prism-city-lod';

const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif';
const TILE = 300; // 城市分區塊的大小（m）

// 每棟樓的穩定亂數（同一份資料每次長得一樣）
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** 外牆貼圖：顏色圖 + 只有亮燈窗戶的發光圖（發光不受牆面染色影響） */
function facade(kind: 'res' | 'glass' | 'civic', seed: number, reflective = false) {
  const r = rng(seed);
  const look = seed % 3; // 公寓的三種長相：0 鐵窗冷氣、1 陽台欄杆、2 大窗＋遮雨棚
  const lit: [number, number, number, number][] = [];
  const map = canvasTex(256, 256, (g) => {
    if (kind === 'glass') {
      const grd = g.createLinearGradient(0, 0, 256, 256);
      grd.addColorStop(0, '#6f8fa3');
      grd.addColorStop(1, '#4a6878');
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 8; col++) {
          const x = col * 32, y = row * 64;
          if (r() < 0.16) { lit.push([x + 2, y + 10, 28, 46]); g.fillStyle = '#ffe9b8'; g.fillRect(x + 2, y + 10, 28, 46); }
        }
        g.fillStyle = 'rgba(200,214,220,0.75)';
        g.fillRect(0, row * 64, 256, 6); // 樓板
      }
      g.fillStyle = 'rgba(210,225,232,0.45)';
      for (let col = 0; col <= 8; col++) g.fillRect(col * 32 - 1, 0, 2, 256); // 直向窗框
    } else if (kind === 'civic') {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 2; row++) {
        const y = row * 128 + 40;
        g.fillStyle = '#3a4250';
        g.fillRect(14, y, 228, 52);
        if (r() < 0.5) { lit.push([14, y, 228, 52]); g.fillStyle = '#fff1cc'; g.fillRect(14, y, 228, 52); }
        g.fillStyle = '#d8d8d8';
        for (let k = 1; k < 6; k++) g.fillRect(14 + k * 38, y, 3, 52);
      }
    } else {
      // 台北公寓：磁磚牆、鐵窗、冷氣機
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(0,0,0,0.06)';
      for (let y = 0; y < 256; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
      for (let row = 0; row < 2; row++) {
        if (look === 1) { // 陽台：一條水泥樓板帶＋欄杆
          g.fillStyle = 'rgba(0,0,0,0.12)';
          g.fillRect(0, row * 128 + 104, 256, 14);
          g.fillStyle = 'rgba(60,60,60,0.7)';
          for (let x = 0; x < 256; x += 9) g.fillRect(x, row * 128 + 92, 2, 14);
          g.fillRect(0, row * 128 + 90, 256, 3);
        }
        for (let col = 0; col < 2; col++) {
          const big = look === 2;
          const x = col * 128 + (big ? 12 : 22), y = row * 128 + (big ? 22 : 30), w = big ? 104 : 84, h = big ? 74 : 62;
          const on = r() < 0.4;
          g.fillStyle = on ? '#ffd88a' : '#2c3542';
          g.fillRect(x, y, w, h);
          if (on) lit.push([x, y, w, h]);
          if (big) { // 遮雨棚
            g.fillStyle = ['#3f7fae', '#4f9a5a', '#b8b0a0'][(row + col + seed) % 3];
            g.fillRect(x - 6, y - 12, w + 12, 9);
          }
          if (look === 0 && r() < 0.75) { // 鐵窗
            g.strokeStyle = 'rgba(70,70,70,0.85)';
            g.lineWidth = 2;
            g.strokeRect(x - 4, y - 4, w + 8, h + 8);
            for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x + (k * w) / 6, y - 4); g.lineTo(x + (k * w) / 6, y + h + 4); g.stroke(); }
          }
          if (r() < 0.55) { g.fillStyle = '#d5d5d0'; g.fillRect(x + w - 34, y + h + 8, 30, 20); g.fillStyle = '#9a9a96'; g.fillRect(x + w - 30, y + h + 12, 22, 12); }
        }
      }
    }
  });
  const emissive = canvasTex(256, 256, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = kind === 'glass' ? '#ffe2a8' : '#ffcf80';
    for (const [x, y, w, h] of lit) g.fillRect(x, y, w, h);
  });
  map.anisotropy = emissive.anisotropy = 8;
  // 高畫質：玻璃帷幕用會反射天空的材質（夕陽時整面樓映出晚霞）
  // userData.windows：亮燈窗戶的亮度跟著時段變（weather.ts：白天暗、晚上亮）
  const m = reflective
    ? new THREE.MeshStandardMaterial({ map, emissiveMap: emissive, emissive: '#ffffff', emissiveIntensity: 0.9, vertexColors: true, metalness: 0.55, roughness: 0.22, envMapIntensity: 1.1 })
    : new THREE.MeshLambertMaterial({ map, emissiveMap: emissive, emissive: '#ffffff', emissiveIntensity: 0.9, vertexColors: true });
  m.userData.windows = true;
  return m;
}

/** 店面：一樓亮燈的玻璃櫥窗 + 上方橫式招牌，4 種店輪流 */
function storefrontMat() {
  const shops = [['便利商店', '#0a7a3a'], ['手搖飲', '#e8501a'], ['藥局', '#1a4fa8'], ['麵包店', '#8a3a1a'], ['眼鏡行', '#333a8a'], ['小吃', '#b8141a']];
  const map = canvasTex(1536, 256, (g) => {
    shops.forEach(([name, col], k) => {
      const x = k * 256;
      g.fillStyle = col;
      g.fillRect(x, 0, 256, 78);
      g.fillStyle = '#fff';
      g.font = `bold 52px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(name, x + 128, 42, 230);
      const grd = g.createLinearGradient(0, 84, 0, 256);
      grd.addColorStop(0, '#fff6d8');
      grd.addColorStop(1, '#ffc977');
      g.fillStyle = grd;
      g.fillRect(x + 6, 84, 244, 172);
      g.fillStyle = 'rgba(60,40,20,0.55)';
      g.fillRect(x + 6, 84, 4, 172);
      g.fillRect(x + 124, 84, 4, 172);
      g.fillRect(x + 246, 84, 4, 172);
      g.fillStyle = 'rgba(80,60,40,0.35)';
      for (let s = 0; s < 3; s++) g.fillRect(x + 20 + s * 80, 150 + (s % 2) * 20, 50, 80); // 店內貨架剪影
    });
  });
  const m = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  m.userData.nightScale = 1.45; // 店面燈箱：晚上更亮、會暈開
  return m;
}

/** 直式霓虹招牌圖集（8 格） */
function signMat() {
  const words = ['珍珠奶茶', '鹹酥雞', '牛肉麵', '臭豆腐', '卡拉OK', '滷肉飯', '小籠包', '豆花'];
  const bg = ['#c8102e', '#0b3d91', '#006b3f', '#6a1b9a', '#e65100', '#1a1a1a', '#ad1457', '#00695c'];
  const map = canvasTex(1024, 512, (g) => {
    words.forEach((w, k) => {
      const x0 = k * 128;
      g.fillStyle = bg[k];
      g.fillRect(x0, 0, 128, 512);
      g.strokeStyle = '#ffe9a8';
      g.lineWidth = 6;
      g.strokeRect(x0 + 8, 8, 112, 496);
      g.fillStyle = '#ffffff';
      g.font = `bold 84px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const chars = w === '卡拉OK' ? ['卡', '拉', 'O', 'K'] : [...w];
      const step = 470 / chars.length;
      chars.forEach((ch, n) => g.fillText(ch, x0 + 64, 22 + step * (n + 0.5)));
    });
  }, false);
  const m = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false });
  m.userData.nightScale = 1.6; // 直式招牌
  return m;
}

/** 累積三角形用的小工具 */
function releaseArray(this: { array: ArrayLike<number> | null }) { this.array = null; }

class Geo {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  tri(a: number[], b: number[], c: number[], n: number[], ua: number[], ub: number[], uc: number[], color?: THREE.Color) {
    this.pos.push(...a, ...b, ...c);
    this.nor.push(...n, ...n, ...n);
    this.uv.push(...ua, ...ub, ...uc);
    if (color) for (let k = 0; k < 3; k++) this.col.push(color.r, color.g, color.b);
  }
  /** 每個頂點各自的顏色（牆腳的接地陰影用） */
  tri3(a: number[], b: number[], c: number[], n: number[], ua: number[], ub: number[], uc: number[], ca: THREE.Color, cb: THREE.Color, cc: THREE.Color) {
    this.pos.push(...a, ...b, ...c);
    this.nor.push(...n, ...n, ...n);
    this.uv.push(...ua, ...ub, ...uc);
    this.col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    // 建完就丟掉 JS 陣列；送進顯示卡之後連 CPU 這份也丟掉（城市是靜態的，不會再改）。
    // 不丟的話：loadCity 回傳的 cull 會讓整個函式範圍（含 tiles）一直活著，大地圖光這些就吃掉幾百 MB
    this.pos = []; this.nor = []; this.uv = []; this.col = [];
    for (const k in g.attributes) (g.attributes[k] as THREE.BufferAttribute).onUpload(releaseArray);
    return g;
  }
}

const toRing = (p: number[]) => {
  const r: [number, number][] = [];
  for (let k = 0; k < p.length; k += 2) r.push([p[k], p[k + 1]]);
  return r;
};
const signedArea = (r: [number, number][]) => {
  let a = 0;
  for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; }
  return a / 2;
};

/** 水平多邊形（屋頂、綠地）：三角化並確保正面朝上（或朝下） */
function flatPoly(geo: Geo, r: [number, number][], y: number, up: boolean, color: THREE.Color, uvAt: (x: number, z: number) => number[]) {
  const tris = THREE.ShapeUtils.triangulateShape(r.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const n = up ? [0, 1, 0] : [0, -1, 0];
  for (const [a, b, c] of tris) {
    let [pa, pb, pc] = [r[a], r[b], r[c]];
    const cy = (pb[1] - pa[1]) * (pc[0] - pa[0]) - (pb[0] - pa[0]) * (pc[1] - pa[1]);
    if ((cy < 0) === up) [pb, pc] = [pc, pb];
    geo.tri([pa[0], y, pa[1]], [pb[0], y, pb[1]], [pc[0], y, pc[1]], n, uvAt(pa[0], pa[1]), uvAt(pb[0], pb[1]), uvAt(pc[0], pc[1]), color);
  }
}

export interface CityStream {
  onAdd: ((g: THREE.Object3D) => void) | null; // 新區塊加進場景時（main 設陰影旗標）
  onRemove: (() => void) | null; // 卸掉區塊之後（main 清掉繪製清單裡的舊參照）
  total: number;
  readonly loaded: number;
  readonly pending: number;
  readonly avgMs: number;
  readonly workYields: number;
  readonly cancelled: number;
  readonly suspended: boolean;
  readonly farLod?:PrismCityLodStats|null;
  tick(dt: number): void;
  update(x: number, z: number, r: number, heading?: number, speed?: number): void;
  suspend(): void;
  resume(x: number, z: number, r: number): void;
  /** 停止串流與背景下載；場景的 GPU 資源由擁有者釋放。 */
  dispose(): void;
}

/** opts.all：一次載入全部區塊、不卸載（自動測試是同步模擬，等不到背景載入）；cx, cz：開場先載入哪一帶 */
export async function loadCity(scene: THREE.Scene, t: Track, q: Quality, opts: { all?: boolean; cx: number; cz: number; signal?: AbortSignal }): Promise<{ data: CityData; landmarks: Landmark[]; breakables: Breakables; raceHide: THREE.Object3D[]; cull: (x: number, z: number, r: number) => void; filler: Filler; elev: ElevatedHits; trains: Trains; marketSpots: [number, number][]; collider: Collider; stream: CityStream; surface: Surface; tunnels: TunnelHits }> {
  let stopped = false, completed = false, tilePool: TilePool | null = null;
  let suspended: { wait: Promise<void>; wake: () => void } | null = null;
  let farLod:ReturnType<typeof buildPrismCityLod>|null=null;
  const stop = () => { stopped = true; suspended?.wake(); suspended = null; tilePool?.dispose(); };
  const checkActive = () => { if (stopped || opts.signal?.aborted) throw new DOMException('城市載入已取消。', 'AbortError'); };
  const waitForResume = async (signal?: AbortSignal) => {
    while (suspended) await suspended.wait;
    checkActive();
    checkStreamingSignal(signal);
  };
  const stage = async (label: string, fraction: number) => { checkActive(); await loadingStage(label, fraction); checkActive(); };
  opts.signal?.addEventListener('abort', stop, { once: true });
  try {
  checkActive();
  // 依距離顯示：每個區塊記住中心點，離鏡頭太遠就整塊不畫（地圖變大後很重要）
  // 分四層：far = 整個可視距離（建築、屋頂）；mid = 一半多（樹冠）；near = 550 m 內（店面、招牌、地上影子、機車、樹幹）；
  // close = 300 m 內（路名牌：一支一個物件，離遠了也看不清字）。遠處的小東西在手機螢幕上只有幾個像素，卻一個就多一次繪製
  // pad = 區塊半徑（區塊中心到角落），單一物件是 0
  type Layer = 'far' | 'mid' | 'near' | 'close';
  type CullItem = { o: THREE.Object3D; x: number; z: number; layer: Layer; pad: number };
  const cullables = new Set<CullItem>();
  const cullAdd = (o: THREE.Object3D, x: number, z: number, layer: Layer = 'far', pad = TILE * 0.71) => cullables.add({ o, x, z, layer, pad });
  let lastCull: [number, number, number] | null = null;
  const cullOne = (c: CullItem) => {
    if (!lastCull) return;
    const [x, z, r] = lastCull, R = { far: r, mid: r * 0.6, near: Math.min(r, 550), close: 300 }[c.layer];
    const inRange = (c.x - x) ** 2 + (c.z - z) ** 2 < (R + c.pad) ** 2;
    c.o.userData.inRange = inRange;
    c.o.visible = inRange && !c.o.userData.off; // off = 街道賽時藏起來的
  };
  const breakables = new Breakables();
  const data = decodeCity(await fetchJson<CityData>('/data/city.json', CITY_SIZE, '下載台北街景', 0.02, 0.4, { signal: opts.signal }));
  await stage('鋪地面與綠地', 0.42);

  // 賽道取樣點的格狀索引：查「離賽道多遠、賽道往哪走」
  const G = 30, grid = new Map<string, number[]>();
  for (let i = 0; i < t.N; i++) {
    const k = `${Math.floor(t.px[i] / G)},${Math.floor(t.pz[i] / G)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k)!.push(i);
  }
  const nearest = (x: number, z: number): [number, number] => {
    let bi = -1, bd = Infinity;
    const cx = Math.floor(x / G), cz = Math.floor(z / G);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      for (const i of grid.get(`${cx + a},${cz + b}`) || []) {
        const d = (x - t.px[i]) ** 2 + (z - t.pz[i]) ** 2;
        if (d < bd) { bd = d; bi = i; }
      }
    }
    return [bi, Math.sqrt(bd)];
  };


  // ---- 綠地
  const green = new Geo();
  const gcol = [new THREE.Color('#5d7f45'), new THREE.Color('#557a40'), new THREE.Color('#4f8048'), new THREE.Color('#3a5e32')]; // 草地、公園、球場、森林
  for (const g of data.greens) {
    const r = toRing(g.p);
    // 大公園裡面常常還疊著小花園、草地：照面積分三層高度（小的在上面），同高度重疊會一條一條閃
    const A = Math.abs(signedArea(r)), y = -0.45 + (A > 20000 ? -0.02 : A < 3000 ? 0.02 : 0);
    try { flatPoly(green, r, y, true, gcol[g.k] ?? gcol[0], () => [0, 0]); } catch { /* 少數畸形多邊形跳過 */ }
  }
  const greenMesh = new THREE.Mesh(green.build(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  greenMesh.userData.flat = true; // 平面：只接受陰影、不投射
  if (data.terrain) { const tm = terrainMesh(data.terrain); holeAware(tm.material as THREE.Material); scene.add(tm); } // 隧道路塹的開口不畫地形
  scene.add(greenMesh);

  // ---- 道路（有標線）、斑馬線、路名牌、地標招牌
  await stage('鋪道路與斑馬線', 0.46);
  buildRoads(scene, data);
  buildCrossings(scene, data);
  const raceHide = buildStreetSigns(scene, data, breakables, (x, z) => nearest(x, z)[1] < 16, (g, x, z) => cullAdd(g, x, z, 'close', 0));
  const landmarks = buildLandmarks(scene, data);

  // ---- 路燈（燈頭會發光，開了光暈效果特別明顯）
  const L = data.lamps ?? [];
  if (L.length) {
    const n = L.length / 3;
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 8.5, 6).translate(0, 4.25 - 0.6, 0), new THREE.MeshLambertMaterial({ color: '#5d6168' }), n);
    const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 1.8).translate(0, 7.8, 0.9), new THREE.MeshLambertMaterial({ color: '#5d6168' }), n);
    const headMat = new THREE.MeshBasicMaterial({ color: '#ffe0a8', toneMapped: false });
    headMat.userData.lamp = true; // 白天熄燈、晚上更亮（weather.ts）
    const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.14, 0.75).translate(0, 7.72, 1.7), headMat, n);
    // 晚上路燈照在地上的光圈（平常隱藏；加法混色疊在路面上）
    const poolTex = canvasTex(64, 64, (g) => {
      const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, 'rgba(255,214,150,0.55)');
      grd.addColorStop(0.5, 'rgba(255,190,120,0.18)');
      grd.addColorStop(1, 'rgba(255,170,100,0)');
      g.clearRect(0, 0, 64, 64);
      g.fillStyle = grd;
      g.fillRect(0, 0, 64, 64);
    }, false);
    const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2).translate(0, -0.2, 2.6), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }), n);
    pool.userData.nightOnly = true;
    pool.visible = false;
    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < n; i++) {
      qq.setFromAxisAngle(up, L[i * 3 + 2]);
      m4.compose(new THREE.Vector3(L[i * 3], groundH(L[i * 3], L[i * 3 + 1]), L[i * 3 + 1]), qq, one); // 照地面高度（坡地上的路燈）
      pole.setMatrixAt(i, m4);
      arm.setMatrixAt(i, m4);
      head.setMatrixAt(i, m4);
      pool.setMatrixAt(i, m4);
      breakables.add(L[i * 3], L[i * 3 + 1], 0.2, 0.9, [pole, arm, head], i, m4); // 撞到會倒，車速剩 90%
    }
    for (const m of [pole, arm, head, pool]) { m.computeBoundingSphere(); scene.add(m); }
  }


  scene.add(build101());
  if (data.terrain && data.trails) scene.add(buildTrails(data.trails, data.terrain, data.rocks ?? []));
  const surface = new Surface(data); // 立體路面：地面＋高架橋面（surface.ts）
  surface.tunnels = true; // 隧道、地下道可以開進去（M5）
  const elev = buildElevated(scene, data, surface); // 高架道路、人行空橋、文湖線
  const tunnels = buildTunnels(scene, data, surface); // 隧道（完整的管）與路塹（地面開洞）
  const trains = new Trains(scene, data); // 文湖線列車
  buildWater(scene, data); // 基隆河、池塘
  const marketSpots = buildMarket(scene, data); // 饒河夜市
  await stage('外圍市區', 0.5);
  const filler = makeFiller(data);
  buildFiller(scene, filler);
  const collider = new Collider(data);
  buildLevee(scene, data, (x1, z1, x2, z2) => collider.addWall(x1, z1, x2, z2)); // 淡水河、基隆河、新店溪的堤防與河濱自行車道

  // ---- 建築、頂樓、路邊機車、行道樹：依 600 m 區塊串流
  // 只載入鏡頭附近（可視距離內）的區塊；開遠了在背景載入前面的、卸掉後面的（網格、碰撞、可撞倒的東西一起拿掉），
  // 地圖再大，同時在記憶體裡的量也差不多。蓋的時候每一格畫面只花幾毫秒，剩下的留到下一格，開車時不會卡一下
  const BIG = TILE * 2;
  const white = new THREE.Color('#ffffff');
  // 所有區塊共用的材質與幾何（卸載區塊時不釋放）
  const mats: Record<string, THREE.Material> = {
    f00: facade('res', 1), f01: facade('res', 5), f02: facade('res', 9),
    f10: facade('glass', 2, q.level === 'high'), f11: facade('glass', 7, q.level === 'high'), f30: facade('civic', 4),
    roof: new THREE.MeshLambertMaterial({ vertexColors: true }), shop: storefrontMat(), sign: signMat(), shadow: bakedShadowMaterial(),
  };
  (mats.shop as THREE.MeshBasicMaterial).map!.wrapS = THREE.RepeatWrapping;
  // 頂樓：水塔（圓柱）、鐵皮加蓋（方塊），台北公寓的標準配備
  const tankGeo = new THREE.CylinderGeometry(0.75, 0.75, 1.6, 12).translate(0, 1.6, 0), tankMat = new THREE.MeshLambertMaterial({ color: '#c9ced3' });
  const legGeo = new THREE.BoxGeometry(1.4, 0.8, 1.4).translate(0, 0.4, 0), legMat = new THREE.MeshLambertMaterial({ color: '#6a6f75' });
  const shedGeo = new THREE.BoxGeometry(1, 2.5, 1).translate(0, 1.25, 0), shedMat = new THREE.MeshLambertMaterial(); // 單斜屋頂：一邊高 2.8 m、一邊 2.2 m
  const tin = ['#5f8fb0', '#6aa07a', '#d8d8d0', '#b06a4a'].map((c) => new THREE.Color(c));
  // 路邊停的機車（簡化外型，數量多）
  const parkedGeo = scooterParkedGeo(), parkedMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const parkedCol = ['#e8e8e8', '#2a2a2a', '#c8102e', '#1f5fa8', '#e8c840', '#7fb8d8', '#f0a0b0'].map((c) => new THREE.Color(c));
  // 行道樹；樹影：沿太陽反方向拉長的柔邊橢圓（預先擺好，不用即時陰影）
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 3, 5, 1, true).translate(0, 1.5, 0);
  const crownGeo = new THREE.IcosahedronGeometry(1.9, q.level === 'high' ? 1 : 0).translate(0, 4.4, 0); // 高畫質：樹冠比較圓
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#5a4636' }), crownMat = new THREE.MeshLambertMaterial({ flatShading: true });
  const leaf = ['#3e6b35', '#4a7a3a', '#355f30', '#5b8a45', '#44703a'].map((c) => new THREE.Color(c));
  const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat = bakedShadowMaterial(blobTexture());
  blobMat.opacity = 0.28; // 樹影淡一點：大安森林公園那種密林，整片地面都在影子裡，太深會看起來像一片灰土
  const sl = Math.hypot(SHADOW_PER_M.x, SHADOW_PER_M.z), sdx = SHADOW_PER_M.x / sl, sdz = SHADOW_PER_M.z / sl, syaw = Math.atan2(sdx, sdz);
  const bq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), syaw);
  for (const g of [tankGeo, legGeo, shedGeo, parkedGeo, trunkGeo, crownGeo, blobGeo]) g.userData.shared = true;
  {
    // 每種材質在場景裡放一個隱藏的代表：天氣（weather.collect）只掃一次場景收集材質，
    // 載入時的 compileAsync 也靠它先把著色器編好（之後串流進來的區塊第一次畫到才不會卡）
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([0, -50, 0, 0, -50, 0.01, 0.01, -50, 0], 3));
    tri.userData.shared = true;
    const holders = new THREE.Group();
    for (const m of Object.values(mats)) holders.add(new THREE.Mesh(tri, m));
    for (const [m, col] of [[tankMat, false], [legMat, false], [shedMat, true], [parkedMat, true], [trunkMat, false], [crownMat, true], [blobMat, false]] as [THREE.Material, boolean][]) {
      const im = new THREE.InstancedMesh(tri, m, 1);
      im.setMatrixAt(0, new THREE.Matrix4());
      if (col) im.setColorAt(0, white);
      holders.add(im);
    }
    for (const o of holders.children) { o.visible = false; o.frustumCulled = false; }
    scene.add(holders);
  }

  type Cull = { o: THREE.Object3D; x: number; z: number; layer: Layer; pad: number };
  let built = 0;
  const workBudget = new CityBuildBudget(6, () => performance.now(), signal => new Promise<void>((res) => {
      let frameId = 0;
      const finish = () => { cancelAnimationFrame(frameId); opts.signal?.removeEventListener('abort', finish); signal?.removeEventListener('abort', finish); res(); };
      opts.signal?.addEventListener('abort', finish, { once: true });
      signal?.addEventListener('abort', finish, { once: true });
      frameId = requestAnimationFrame(finish);
    }));
  const slice = async (signal?: AbortSignal) => {
    checkActive();
    if (!suspended) await workBudget.checkpoint(signal);
    if (suspended) {
      await waitForResume(signal);
      workBudget.restart();
    }
    checkActive();
  };

  // 區塊的計算（外牆、屋頂、招牌的頂點…）在背景執行緒做（tilegen.ts、tileworker.ts），這裡只建網格
  const pool = tilePool = new TilePool({
    roads: (() => {
      const o: number[] = [], NN = data.net.nodes;
      for (const w of data.net.ways) if (w.c <= 2) for (let k = 0; k + 1 < w.n.length; k++) o.push(NN[w.n[k] * 2], NN[w.n[k] * 2 + 1], NN[w.n[k + 1] * 2], NN[w.n[k + 1] * 2 + 1], w.w / 2);
      return o;
    })(),
    trackX: Array.from(t.px), trackZ: Array.from(t.pz), terrain: data.terrain ?? null,
    q: { rooftops: q.rooftops, treeKeep: q.treeKeep }, tower: { x: TOWER_101.x, z: TOWER_101.z }, shadow: { x: SHADOW_PER_M.x, z: SHADOW_PER_M.z },
  }, Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)));

  /** 用算好的結果建一個區塊：網格、地標模型、頂樓、機車、行道樹，加上碰撞與可撞倒的東西 */
  async function buildTile(out: GenOut, tag: number, group: THREE.Group, [ccx, ccz]: [number, number], signal?: AbortSignal) {
    const cl: Cull[] = [];
    const treeInstances: { d: Float32Array; trunk: THREE.InstancedMesh; crown: THREE.InstancedMesh; blob: THREE.InstancedMesh }[] = [];
    const add = (o: THREE.Object3D, x: number, z: number, layer: Layer, pad = TILE * 0.71) => { group.add(o); cl.push({ o, x, z, layer, pad }); };
    for (const g of out.geos) {
      await slice(signal);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(g.pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(g.nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2));
      if (g.col) geo.setAttribute('color', new THREE.BufferAttribute(g.col, 3));
      geo.computeBoundingSphere();
      for (const k in geo.attributes) (geo.attributes[k] as THREE.BufferAttribute).onUpload(releaseArray); // 送進顯示卡就丟掉 CPU 這份
      add(new THREE.Mesh(geo, mats[g.kind]), g.cx, g.cz, g.size === TILE ? 'near' : 'far', g.size * 0.71);
    }
    // 有專屬造型的地標（國父紀念館、中正紀念堂、總統府…）
    for (const s of out.specials) {
      await slice(signal);
      const m = buildSpecial(s.b);
      if (m) { m.position.y += s.b.y ?? 0; m.userData.ownMats = true; add(m, s.x, s.z, 'far', 200); } // 坡地上的地標墊高基座
    }
    await slice(signal);

    // ---- 頂樓水塔與鐵皮加蓋
    const T = out.tanks, nt = T.length / 4;
    if (nt) {
      const tank = new THREE.InstancedMesh(tankGeo, tankMat, nt), leg = new THREE.InstancedMesh(legGeo, legMat, nt);
      add(tank, ccx, ccz, 'mid', BIG * 0.71); add(leg, ccx, ccz, 'mid', BIG * 0.71);
      const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), qq = new THREE.Quaternion();
      for (let i = 0; i < nt; i++) {
        if (i % CITY_INSTANCE_BATCH === 0) await slice(signal);
        m4.compose(pos.set(T[i * 4], T[i * 4 + 1], T[i * 4 + 2]), qq, sc.setScalar(T[i * 4 + 3]));
        tank.setMatrixAt(i, m4);
        leg.setMatrixAt(i, m4);
      }
      tank.computeBoundingSphere();
      leg.computeBoundingSphere();
    }
    const SH = out.sheds, ns = SH.length / 7;
    if (ns) {
      const shed = new THREE.InstancedMesh(shedGeo, shedMat, ns);
      add(shed, ccx, ccz, 'mid', BIG * 0.71);
      const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scale = new THREE.Vector3();
      for (let i = 0; i < ns; i++) {
        if (i % CITY_INSTANCE_BATCH === 0) await slice(signal);
        const o = i * 7;
        qq.setFromAxisAngle(up, SH[o + 5]);
        m4.compose(pos.set(SH[o], SH[o + 1], SH[o + 2]), qq, scale.set(SH[o + 4], 1, SH[o + 3]));
        shed.setMatrixAt(i, m4);
        shed.setColorAt(i, tin[SH[o + 6]]);
      }
      shed.computeBoundingSphere();
    }

    // ---- 路邊停的機車：依 300 m 小區塊分組，看不到的不畫
    const P = out.parked;
    if (q.parked && P.length) {
      const groups = new Map<string, number[]>();
      for (let i = 0; i < P.length / 4; i++) {
        if (i % CITY_INSTANCE_BATCH === 0) await slice(signal);
        const key = `${Math.floor(P[i * 4] / TILE)},${Math.floor(P[i * 4 + 1] / TILE)}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(i);
      }
      const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
      for (const ids of groups.values()) {
        const body = new THREE.InstancedMesh(parkedGeo, parkedMat, ids.length);
        add(body, (Math.floor(P[ids[0] * 4] / TILE) + 0.5) * TILE, (Math.floor(P[ids[0] * 4 + 1] / TILE) + 0.5) * TILE, 'near');
        for (let n = 0; n < ids.length; n++) {
          if (n % CITY_INSTANCE_BATCH === 0) await slice(signal);
          const i = ids[n];
          qq.setFromAxisAngle(up, P[i * 4 + 2]);
          m4.compose(pos.set(P[i * 4], groundH(P[i * 4], P[i * 4 + 1]) - 0.25, P[i * 4 + 1]), qq, one);
          body.setMatrixAt(n, m4);
          body.setColorAt(n, parkedCol[P[i * 4 + 3] % parkedCol.length]);
        }
        body.computeBoundingSphere();
      }
    }

    // ---- 碰撞、行道樹
    const m = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), bm = new THREE.Matrix4(), pos = new THREE.Vector3(), shadowPos = new THREE.Vector3(), shadowScale = new THREE.Vector3();
    for (const grp of out.trees) {
      await slice(signal);
      const D = grp.d, n = D.length / 7;
      const trunk = new THREE.InstancedMesh(trunkGeo, trunkMat, n), crown = new THREE.InstancedMesh(crownGeo, crownMat, n);
      const blob = new THREE.InstancedMesh(blobGeo, blobMat, n);
      add(trunk, grp.cx, grp.cz, 'near'); add(blob, grp.cx, grp.cz, 'near'); add(crown, grp.cx, grp.cz, 'mid');
      for (let i = 0; i < n; i++) {
        if (i % CITY_INSTANCE_BATCH === 0) await slice(signal);
        const o = i * 7, x = D[o], z = D[o + 1], k = D[o + 2], ty = D[o + 5];
        qt.setFromAxisAngle(up, D[o + 3]);
        s.set(k, k * D[o + 4], k);
        m.compose(pos.set(x, -0.3 + ty, z), qt, s); // 山上的樹長在坡面上
        trunk.setMatrixAt(i, m);
        crown.setMatrixAt(i, m);
        // 影子長度 ≈ 樹高 × 影子比例（樹冠那團影子從樹幹往外一點開始）
        const len = 5.5 * k * sl * 0.8;
        bm.compose(shadowPos.set(x + sdx * len * 0.55, 0.035, z + sdz * len * 0.55), bq, shadowScale.set(3.6 * k, 1, len));
        if (ty > 0.5) bm.makeScale(0, 0, 0); // 坡上的樹不畫地面影子（平面影子貼不住坡）
        blob.setMatrixAt(i, bm);
        crown.setColorAt(i, leaf[D[o + 6]]);
      }
      trunk.computeBoundingSphere();
      crown.computeBoundingSphere();
      blob.computeBoundingSphere();
      treeInstances.push({ d: D, trunk, crown, blob });
    }
    // 碰撞與畫面一起提交；取消中的半成品不會留下看不見的牆或樹。
    const commit = () => {
      collider.addEdges(out.edges, tag);
      for (const { d, trunk, crown, blob } of treeInstances) for (let i = 0; i < d.length / 7; i++) {
        breakables.addParts(d[i * 7], d[i * 7 + 1], 0.35, 0.82, [{ mesh: trunk, idx: i }, { mesh: crown, idx: i }, { mesh: blob, idx: i, hide: true }], tag);
      }
    };
    return { cull: cl, bb: out.bb, commit };
  }

  // ---- 串流：哪些區塊要載入、哪些要卸掉
  const TI = data.tiles ?? { size: BIG, list: [], bounds: [0, 0, 0, 0] };
  const S = TI.size;
  const loaded = new Map<number, { group: THREE.Group; cull: Cull[]; bb: [number, number, number, number] }>();
  const center = (i: number): [number, number] => [(TI.list[i][0] + 0.5) * S, (TI.list[i][1] + 0.5) * S];
  const d2 = (i: number, x: number, z: number) => { const [cx, cz] = center(i); return (cx - x) ** 2 + (cz - z) ** 2; };
  let want: number[] = [], busy = false, grow = false;
  let needed = new Set<number>(), cancelled = 0, previousPosition: { x: number; z: number; at: number } | null = null;
  const jobs = new Map<number, { controller: AbortController; promise: Promise<GenOut> }>();
  const growing: { g: THREE.Group; t: number }[] = [];
  const tileUrl = (i: number) => `/data/tiles/${TI.list[i][0]}_${TI.list[i][1]}.json`;
  /** pre：已經先送去背景算的結果（開場、串流都會先送下一塊） */
  async function loadTile(i: number, pre?: Promise<GenOut>, signal?: AbortSignal) {
    checkActive();
    checkStreamingSignal(signal);
    const out = await (pre ?? pool.run(tileUrl(i), i, signal));
    if (suspended) await waitForResume(signal);
    checkActive();
    checkStreamingSignal(signal);
    if (loaded.has(i)) return;
    workBudget.restart();
    const group = new THREE.Group();
    let cl: Cull[] = [];
    try {
      const result = await buildTile(out, i, group, center(i), signal);
      cl = result.cull;
      if (suspended) {
        await waitForResume(signal);
        workBudget.restart();
      }
      checkActive(); checkStreamingSignal(signal);
      result.commit();
      scene.add(group);
      // 開場之後才載入的區塊：從地面長起來（0.9 秒），不會整片突然冒出來
      if (grow) { group.scale.y = 0.02; growing.push({ g: group, t: 0 }); }
      for (const c of cl) { cullables.add(c); cullOne(c); }
      loaded.set(i, { group, cull: cl, bb: result.bb });
      stream.onAdd?.(group);
      built++;
    } catch (error) {
      loaded.delete(i);
      for (const c of cl) cullables.delete(c);
      const gi = growing.findIndex(item => item.g === group); if (gi >= 0) growing.splice(gi, 1);
      releaseCityTile(group);
      collider.removeTag(i, out.bb); breakables.removeTag(i, out.bb);
      throw error;
    } finally { workBudget.finish(); }
  }
  function unload(i: number) {
    const L = loaded.get(i)!;
    loaded.delete(i);
    scene.remove(L.group);
    const gi = growing.findIndex((it) => it.g === L.group);
    if (gi >= 0) growing.splice(gi, 1);
    for (const c of L.cull) cullables.delete(c);
    releaseCityTile(L.group); // 包含地標骨架線；共享城市幾何、材質與貼圖保留。
    collider.removeTag(i, L.bb);
    breakables.removeTag(i, L.bb);
    stream.onRemove?.();
  }
  async function pump() {
    if (busy || stopped) return;
    busy = true;
    try {
      const ask = (id: number) => {
        let task = jobs.get(id);
        if (!task) {
          const controller = new AbortController(), promise = pool.run(tileUrl(id), id, controller.signal);
          promise.catch(() => {}); // 預載取消可能早於輪到 await。
          task = { controller, promise }; jobs.set(id, task);
        }
        return task;
      };
      while (want.length && !stopped) {
        if (suspended) await suspended.wait;
        if (stopped || !want.length) break;
        if (suspended) continue;
        const i = want.shift()!;
        if (loaded.has(i) || !needed.has(i)) continue;
        const task = ask(i);
        // 組這一塊的同時，下一塊先送去背景算
        const n = want.find((j) => !loaded.has(j));
        if (n !== undefined) ask(n);
        try { await loadTile(i, task.promise, task.controller.signal); }
        catch (e) { if (stopped) break; if ((e as Error)?.name !== 'AbortError') { console.warn('城市區塊載入失敗', e); await new Promise((res) => setTimeout(res, 2000)); } }
        finally { if (jobs.get(i) === task) jobs.delete(i); }
      }
    } finally { busy = false; }
  }
  const inRadius = (x: number, z: number, r: number) => {
    return planCityTiles(TI.list, S, x, z, r);
  };
  let keepAll = !!opts.all;
  const stream = {
    onAdd: null as ((g: THREE.Object3D) => void) | null,
    onRemove: null as (() => void) | null,
    total: TI.list.length,
    get loaded() { return loaded.size; },
    get pending() { return want.length + (busy ? 1 : 0); },
    get avgMs() { return built ? workBudget.busyMs / built : 0; }, // 測試用：CPU工作時間，不含等待下一格。
    get workYields() { return workBudget.yields; },
    get cancelled() { return cancelled; },
    get suspended() { return suspended !== null; },
    get farLod() { return farLod?.stats??null; },
    /** 每格呼叫：新區塊長起來的動畫 */
    tick(dt: number) {
      if (stopped || suspended) return;
      for (let k = growing.length - 1; k >= 0; k--) {
        const it = growing[k];
        it.t += dt;
        const f = Math.min(1, it.t / 0.9);
        it.g.scale.y = Math.max(0.02, 1 - (1 - f) ** 3);
        if (f >= 1) { it.g.scale.y = 1; growing.splice(k, 1); }
      }
    },
    /** 每 0.4 秒呼叫：x, z = 鏡頭位置、r = 可視距離 */
    update(x: number, z: number, r: number, heading?: number, speed?: number) {
      if (keepAll || stopped || suspended) return;
      const now = performance.now(), previous = previousPosition;
      previousPosition = { x, z, at: now };
      let motion: { heading: number; speed: number } | undefined;
      if (heading !== undefined && speed !== undefined && Number.isFinite(heading) && Number.isFinite(speed)) motion = { heading: heading + (speed < 0 ? Math.PI : 0), speed: Math.abs(speed) };
      else if (previous && now > previous.at && now - previous.at < 2000) {
        const dx = x - previous.x, dz = z - previous.z, distance = Math.hypot(dx, dz);
        if (distance < S * 2) motion = { heading: Math.atan2(dx, dz), speed: distance * 1000 / (now - previous.at) };
      }
      const drop = (r + S * 0.71 + 550) ** 2; // 比載入範圍多 450 m 才卸掉，在邊界來回開不會一直重蓋
      for (const i of [...loaded.keys()]) if (d2(i, x, z) > drop) unload(i);
      const plan = planCityTiles(TI.list, S, x, z, r, motion);
      needed = new Set(plan);
      for (const [id, job] of jobs) if (!needed.has(id)) { job.controller.abort(); jobs.delete(id); cancelled++; }
      want = plan.filter((i) => !loaded.has(i));
      // 近處也分細批，避免用25ms整批搶占一個60FPS畫面。
      workBudget.milliseconds = want.length && d2(want[0], x, z) < (S * 1.2) ** 2 ? CITY_URGENT_BUILD_BUDGET_MS : CITY_BUILD_BUDGET_MS;
      void pump();
    },
    suspend() {
      if (stopped || suspended) return;
      let wake!: () => void;
      const wait = new Promise<void>(resolve => { wake = resolve; });
      suspended = { wait, wake };
    },
    resume(x: number, z: number, r: number) {
      const paused = suspended;
      if (!paused) return;
      suspended = null;
      previousPosition = null;
      // Replan before waking tiles so obsolete jobs can be cancelled before committing.
      try { stream.update(x, z, r); } finally { paused.wake(); }
    },
    dispose() {
      stop();
      for (const job of jobs.values()) job.controller.abort(); jobs.clear(); needed.clear();
      opts.signal?.removeEventListener('abort', stop);
      want = []; growing.length = 0; cullables.clear(); loaded.clear();
      stream.onAdd = stream.onRemove = null;
    },
  };
  {
    // 開場先把起點附近（或測試時全部）的區塊蓋好再進遊戲
    const ids = keepAll ? TI.list.map((_, i) => i) : inRadius(opts.cx, opts.cz, q.viewDist);
    // 背景執行緒有幾個，就先多送幾塊下去算
    const pre = new Map<number, Promise<GenOut>>();
    const ask = (k: number) => {
      if (k >= ids.length || pre.has(k)) return;
      const task = pool.run(tileUrl(ids[k]), ids[k]);
      task.catch(() => {}); // 換圖會一併取消尚未輪到 await 的預先工作。
      pre.set(k, task);
    };
    for (let k = 0; k < ids.length; k++) {
      for (let j = k; j <= k + pool.size; j++) ask(j);
      if (k % 3 === 0) await stage(`蓋房子、種行道樹（${k}/${ids.length} 區）`, 0.52 + (0.22 * k) / ids.length);
      await loadTile(ids[k], pre.get(k));
      pre.delete(k);
    }
    workBudget.milliseconds = CITY_BUILD_BUDGET_MS;
    grow = !keepAll;
  }

  // ---- 遠景低模：每塊區塊的高樓各一個方盒子（split-tiles.mjs 算好，窗戶跟外圍遠景城市同一種畫法）
  // 真建築沒載入、或在可視距離外的區塊才畫，地平線不會空空的；剛進入範圍還在載入的區塊也先用它頂著。低畫質不畫
  // Two-by-two neighboring tiles share a frustum bound; low quality still creates no skyline.
  if(q.level!=='low'&&(TI.lod??[]).some(a=>a.length))farLod=buildPrismCityLod(scene,TI.list,TI.lod??[],fillerMaterial(),WALLS);

  const cull = (x: number, z: number, r: number) => {
    lastCull = [x, z, r];
    for (const c of cullables) cullOne(c);
    // 真建築看得到（已載入、外牆在可視距離內）的區塊，低模藏起來
    for (let i = 0; i < TI.list.length; i++) farLod?.show(i, !(loaded.has(i) && d2(i, x, z) < (r + S * 0.71) ** 2));
    farLod?.flush();
  };
  checkActive();
  completed = true;
  return { data, landmarks, breakables, raceHide, cull, filler, elev, trains, marketSpots, collider, stream, surface, tunnels };
  } finally {
    if (!completed) { stop(); opts.signal?.removeEventListener('abort', stop); }
  }
}

function build101(): THREE.Group {
  const g = new THREE.Group();
  const glass = new THREE.MeshLambertMaterial({ color: '#5f8f88', emissive: '#16332f' });
  glass.userData.nightEmissive = ['#16332f', '#2fbf8f']; // 晚上塔身亮翠綠（weather.ts）
  const dark = new THREE.MeshLambertMaterial({ color: '#3f5f5a' });
  const glow = new THREE.MeshBasicMaterial({ color: '#c8fff0', toneMapped: false });
  glow.userData.nightScale = 2.4; // 竹節之間的燈圈：晚上更亮
  const frustum = (top: number, bot: number, h: number) => new THREE.CylinderGeometry(top * Math.SQRT2, bot * Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    g.add(m);
  };
  // 基座：往上收的金字塔形（約 25 層）
  add(frustum(25, 31, 92), glass, 46);
  // 八節竹節：每節上寬下窄，節與節之間有一圈亮燈
  let y = 92;
  for (let k = 0; k < 8; k++) {
    add(frustum(29, 23, 35.5), glass, y + 17.75);
    add(frustum(29.6, 29.6, 1.2), glow, y + 35.5);
    y += 35.8;
  }
  // 跑馬燈：第 7 節外圍四面的 LED 字幕（晚上才亮，文字一直往左捲）
  {
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 96;
    const x = c.getContext('2d')!;
    x.fillStyle = '#000';
    x.fillRect(0, 0, 2048, 96);
    x.font = '900 64px "Microsoft JhengHei","PingFang TC",Arial,sans-serif';
    x.textBaseline = 'middle';
    const text = '  TAIPEI 101  ★  台北街道賽 TAIPEI STREET GP  ★  今晚開跑  ★  ';
    const grd = x.createLinearGradient(0, 0, 2048, 0);
    grd.addColorStop(0, '#ffd84a'); grd.addColorStop(0.5, '#7fffd4'); grd.addColorStop(1, '#ff7ab8');
    x.fillStyle = grd;
    x.fillText(text, 0, 50);
    x.fillText(text, x.measureText(text).width, 50);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(0.5, 1);
    const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(1.6, 1.6, 1.6) });
    const yy = 92 + 35.8 * 6 + 18, half = 27.4;
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 - 2, 7), mat);
      const a = (k * Math.PI) / 2;
      m.position.set(Math.sin(a) * half, yy, Math.cos(a) * half);
      m.rotation.y = a;
      m.userData.nightOnly = true;
      m.userData.ticker = tex;
      m.visible = false;
      g.add(m);
    }
  }
  // 頂部（收窄兩段）＋ 塔尖
  add(frustum(15, 18, 30), glass, y + 15);
  add(frustum(10, 12, 26), dark, y + 30 + 13);
  y += 56;
  add(new THREE.CylinderGeometry(0.9, 2.8, 508 - y, 8), new THREE.MeshLambertMaterial({ color: '#c8d0d4' }), y + (508 - y) / 2);
  add(new THREE.SphereGeometry(1.8, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5a4a' }), 508);
  g.position.set(TOWER_101.x, 0, TOWER_101.z);
  return g;
}

/** 凸包（Andrew 單調鏈）：預先算地面影子的形狀用 */
/** 山的網格：高度大於 0 的格子才畫；顏色依高度與坡度（低處深綠、陡坡露出岩石） */
function terrainMesh(t: { x0: number; z0: number; step: number; nx: number; nz: number; h: number[]; c?: string }): THREE.Mesh {
  const { x0, z0, step, nx, nz, h } = t;
  const pave = new THREE.Color('#77746e'); // 市區的坡地：跟平地的地面同色（c = 0）
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), idx: number[] = [];
  const lo = new THREE.Color('#2f5a2c'), hi = new THREE.Color('#4f7a3a'), rock = new THREE.Color('#7a7466'), c = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, y = h[k];
    pos.set([x0 + i * step, y - 0.6, z0 + j * step], k * 3);
    const gx = (h[j * nx + Math.min(nx - 1, i + 1)] - h[j * nx + Math.max(0, i - 1)]) / (2 * step);
    const gz = (h[Math.min(nz - 1, j + 1) * nx + i] - h[Math.max(0, j - 1) * nx + i]) / (2 * step);
    const slope = Math.hypot(gx, gz);
    if (t.c && t.c[k] === '0') c.copy(pave);
    else c.copy(lo).lerp(hi, Math.min(1, y / 160)).lerp(rock, Math.max(0, Math.min(1, (slope - 0.7) * 1.5)));
    const n = (Math.sin(i * 1.7) * Math.cos(j * 2.3)) * 0.04; // 一點色差，不會整片同一個綠
    col.set([c.r + n, c.g + n, c.b + n], k * 3);
  }
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) {
    const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
    if (Math.max(h[a], h[b], h[d], h[e]) <= 0.05) continue;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: false }));
  m.receiveShadow = true;
  return m;
}
