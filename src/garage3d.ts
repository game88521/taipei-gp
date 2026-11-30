import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Vehicle } from './vehicles';
import type { CarModel } from './carModel';
import type { CarAppearance } from './horizon-city-models';
import { applyAppearance } from './horizon-appearance';
import {prismReduceMotion} from './prism-comfort-effects';
import {orbitGarageCamera,orbitGarageZoom,type OrbitGarageView} from './orbit-ui-models';
import './orbit-ui.css';

// 車庫的 3D 預覽：選單車庫分頁裡一個小畫布，車子在展示台上慢慢轉（可以拖曳轉動）。
// 用自己的一個小 WebGL 畫布（跟遊戲的場景分開），只在車庫分頁看得到時才畫；第一次用到才建立。
// 車子另外建一台（遊戲裡那台掛著頭燈、頂燈），烤漆每格照遊戲那台的顏色同步。

function floorTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,255,255,0.22)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.08)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  // 展示台的細圓環
  g.strokeStyle = 'rgba(255,80,60,0.55)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(128, 128, 104, 0, Math.PI * 2);
  g.stroke();
  return new THREE.CanvasTexture(c);
}

export class GaragePreview {
  private renderer: THREE.WebGLRenderer | null = null;
  private failed = false;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 2, 0.1, 100);
  private turn = new THREE.Group();
  private models = new Map<string, { root: THREE.Object3D; model: CarModel; paint?: THREE.MeshStandardMaterial; size: number; radius:number; height:number }>();
  private cur: { root: THREE.Object3D; model: CarModel; paint?: THREE.MeshStandardMaterial; size: number; radius:number; height:number } | null = null;
  private ang = 0.6;
  private idle = 0; // 拖曳放開後幾秒才繼續自己轉
  private drag: { x: number; a: number } | null = null;
  private view:OrbitGarageView='orbit';
  private zoom=1;
  private night=false;
  private controls=document.createElement('fieldset');
  private note=document.createElement('p');
  private views=new Map<OrbitGarageView,HTMLButtonElement>();
  private lights=new Map<boolean,HTMLButtonElement>();
  private hemisphere=new THREE.HemisphereLight('#cfd8ff','#1a1210',.6);
  private key=new THREE.DirectionalLight('#fff1e0',1.5);
  private rim=new THREE.DirectionalLight('#ff4a3a',1.4);
  private rendererSize=new THREE.Vector2();

  constructor(private canvas: HTMLCanvasElement, private appearance: (id: string) => CarAppearance | undefined = () => undefined) {
    this.mountControls();
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label','3D 車庫預覽，可拖曳轉動，或使用下方視角與縮放控制。');
    canvas.addEventListener('pointerdown', (e) => { this.view='orbit';this.syncControls();this.drag = { x: e.clientX, a: this.ang }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (this.drag) { this.ang = this.drag.a + (e.clientX - this.drag.x) * 0.012; this.idle = 2.5; } });
    const up = () => { this.drag = null; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture', up);
  }

  private mountControls(){
    this.controls.className='orbit-garage-controls';this.controls.id='orbit-garage-controls';const legend=document.createElement('legend'),views=document.createElement('div'),lights=document.createElement('div'),label=document.createElement('label'),range=document.createElement('input'),output=document.createElement('output');legend.textContent='車庫展示';views.className=lights.className='orbit-garage-actions';views.setAttribute('role','group');views.setAttribute('aria-label','展示視角');lights.setAttribute('role','group');lights.setAttribute('aria-label','展示照明');
    for(const[view,text]of[['orbit','轉台'],['front','車頭'],['side','側面'],['rear','車尾']]as const){const b=document.createElement('button');b.type='button';b.dataset.orbitGarageView=view;b.textContent=text;b.onclick=()=>{this.view=view;this.idle=2.5;this.drag=null;this.syncControls();};this.views.set(view,b);views.append(b);}
    for(const[night,text]of[[false,'日間展示'],[true,'夜間展示']]as const){const b=document.createElement('button');b.type='button';b.dataset.orbitGarageLight=night?'night':'day';b.textContent=text;b.onclick=()=>{this.night=night;this.syncControls();};this.lights.set(night,b);lights.append(b);}
    label.textContent='縮放 ';range.id='orbit-garage-zoom';range.type='range';range.min='.8';range.max='1.3';range.step='.05';range.value='1';output.value='100%';output.htmlFor='orbit-garage-zoom';range.oninput=()=>{this.zoom=orbitGarageZoom(Number(range.value));output.value=`${Math.round(this.zoom*100)}%`;range.setAttribute('aria-valuetext',output.value);};range.setAttribute('aria-valuetext','100%');label.append(range,output);this.note.textContent='可拖曳轉台。展示照明僅供查看車身，不代表道路天候；控制設定只用於本頁。';this.controls.append(legend,views,label,lights,this.note);(this.canvas.closest('.m-stage')??this.canvas).after(this.controls);this.syncControls();
  }

  private syncControls(){
    for(const[view,b]of this.views)b.setAttribute('aria-pressed',String(this.view===view));for(const[night,b]of this.lights)b.setAttribute('aria-pressed',String(this.night===night));
    this.hemisphere.intensity=this.night?.28:.6;this.key.intensity=this.night?.7:1.5;this.rim.intensity=this.night?1.8:1.4;this.scene.environmentIntensity=this.night?.35:1;
  }

  private init() {
    if (this.renderer || this.failed) return !!this.renderer;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      this.failed = true; // 開不了第二個 WebGL（很舊的手機）：只顯示文字介紹
      this.canvas.style.display = 'none';
      this.controls.disabled=true;this.note.textContent='此裝置無法開啟 3D 預覽，仍可使用下方文字性能比較、選車與試色。';this.note.setAttribute('role','status');
      return false;
    }
    const r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.82;
    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.key.position.set(4, 6, 3);
    this.rim.position.set(-5, 2.5, -4);
    this.scene.add(this.hemisphere,this.key,this.rim);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: floorTex(), transparent: true, depthWrite: false }));
    floor.position.y = 0.01;
    this.turn.add(floor);
    this.scene.add(this.turn);
    return true;
  }

  private want: Vehicle | null = null;
  private shown: Vehicle | null = null;
  /** 換成這台車（真的看得到時才建立畫布、蓋模型） */
  show(v: Vehicle) { this.want = v; }

  private apply(v: Vehicle) {
    this.shown = v;
    let m = this.models.get(v.id);
    if (!m) {
      const model = v.build();
      const box = new THREE.Box3().setFromObject(model.root), size = box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
      model.root.position.y -= box.min.y; // 輪子貼地
      model.root.position.x-=center.x;model.root.position.z-=center.z;
      m = { root: model.root, model, paint: model.root.userData.paint as THREE.MeshStandardMaterial | undefined, size: Math.max(size.x, size.z),radius:size.length()/2,height:size.y };
      this.models.set(v.id, m);
      this.turn.add(m.root);
    }
    for (const o of this.models.values()) o.root.visible = o === m;
    this.cur = m;
    this.canvas.setAttribute('aria-label',`${v.name} 3D 車庫預覽；使用展示控制切換視角、縮放與照明。`);
    const floor = this.turn.children[0];
    floor.scale.setScalar(m.size * 1.35);
  }

  /** 每格呼叫：visible = 車庫分頁現在看得到；paintColor = 遊戲那台目前的烤漆 */
  frame(dt: number, visible: boolean, paintColor: THREE.Color | null) {
    if (!visible || !this.want || !this.init()) return;
    if (this.want !== this.shown) this.apply(this.want);
    if (!this.renderer || !this.cur) return;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    const r = this.renderer, size = r.getSize(this.rendererSize);
    if (size.x !== w || size.y !== h) { r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    if (this.idle > 0) this.idle -= dt; else if (!this.drag&&this.view==='orbit'&&!prismReduceMotion()) this.ang += dt * 0.45;
    this.turn.rotation.y = this.view==='orbit'?this.ang:0;
    if (paintColor && this.cur.paint) this.cur.paint.color.copy(paintColor);
    if (this.shown) applyAppearance(this.cur.model, this.shown.id, this.appearance(this.shown.id));
    // 依包圍球與較窄畫角取景；直向、固定視角與最大縮放都保留完整車身。
    const c=orbitGarageCamera(this.cur.radius,w/h,this.zoom,this.view),target=this.cur.height/2;
    this.camera.position.set(c.x,c.y+target,c.z);const far=Math.max(100,c.distance+this.cur.radius*4);if(this.camera.far!==far){this.camera.far=far;this.camera.updateProjectionMatrix();}
    this.camera.lookAt(0,target,0);
    r.render(this.scene, this.camera);
  }
}
