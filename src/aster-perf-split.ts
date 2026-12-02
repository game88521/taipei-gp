// Rex <game88521@gmail.com>。呈現預算與計數；不讀取／推進輸入、車輛或亂數。
import { RenderPacer } from './frame-pacing';
import { ExpeditionResolution } from './expedition-performance';
export interface AsterSplitViewport { x: number; bottom: number; width: number; height: number; aspect: number }
export interface AsterSplitWork { callbacks: number; inputPolls: number; physicsSteps: number; draws: number; views: number; projectionUpdates: number; hudTicks: number; hudWrites: number }
export class AsterSplitPresentation {
  readonly pacer = new RenderPacer();
  readonly resolution = new ExpeditionResolution();
  private elapsed = 0;
  private hudAt = -Infinity;
  private size = '';
  private viewports: AsterSplitViewport[] = [];
  readonly work: AsterSplitWork = { callbacks: 0, inputPolls: 0, physicsSteps: 0, draws: 0, views: 0, projectionUpdates: 0, hudTicks: 0, hudWrites: 0 };
  reset() { this.pacer.reset(); this.resolution.reset(); this.resume(); }
  resume() { this.pacer.reset(); this.elapsed = 0; this.hudAt = -Infinity; }
  callback(dt: number) { this.work.callbacks++; this.elapsed = Math.min(.25, this.elapsed + dt); }
  drawDelta(now: number, cap: number): number | null {
    if (!this.pacer.due(now, cap)) return null;
    const elapsed = this.elapsed; this.elapsed = 0; return elapsed;
  }
  hudDue(now: number): boolean {
    if (now >= this.hudAt && now - this.hudAt < 100) return false;
    this.hudAt = now; this.work.hudTicks++; return true;
  }
  layout(width: number, height: number): readonly AsterSplitViewport[] {
    const key = `${width}:${height}`;
    if (this.size === key) return this.viewports;
    this.size = key;
    const vertical = width <= 700, w = vertical ? width : width / 2, h = vertical ? height / 2 : height;
    this.viewports = [0, 1].map((index) => ({ x: vertical ? 0 : index * w, bottom: vertical ? (1 - index) * h : 0, width: w, height: h, aspect: w / h }));
    return this.viewports;
  }
  stats(): AsterSplitWork { return { ...this.work }; }
}
