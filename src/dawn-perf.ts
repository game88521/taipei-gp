/** Rex <game88521@gmail.com>. Fixed-size local CPU observations, separate from gameplay and saved summaries. */
export const DAWN_CPU_PHASES = ['callback', 'physics', 'presentation', 'stream', 'hud', 'network', 'save', 'render'] as const;
export type DawnCpuPhase = typeof DAWN_CPU_PHASES[number];
interface PhaseWindow { samples: number; totalMs: number; maxMs: number; buckets: Uint32Array }
export interface DawnCpuRow { samples: number; totalMs: number; meanMs: number | null; maxMs: number | null; p95Ms: number | null }
export interface DawnCpuReport { v: 1; method: 'synchronous-cpu-1ms-upper-bound'; scope: 'active-recording'; rows: Record<DawnCpuPhase, DawnCpuRow>; rejected: number; note: string }
const window = (): PhaseWindow => ({ samples: 0, totalMs: 0, maxMs: 0, buckets: new Uint32Array(1002) });
/** Target 0/unlimited uses the historic 60Hz adaptation thresholds, without imposing a render cap. */
export function dawnFrameBudget(cap = 60) {
  const target = cap === 30 ? 30 : 60;
  return { target, resolutionSlowMs: target === 30 ? 1000 / 24 : 29, resolutionFastMs: target === 30 ? 1000 / 28 : 19,
    qualitySlowMs: target === 30 ? 1000 / 24 : 1000 / 38, qualityFastMs: target === 30 ? 1000 / 28 : 1000 / 55 };
}
export class DawnPhaseCpu {
  private enabled = false;
  private frameAt: number | null = null;
  private frameActive = false;
  private rejected = 0;
  private windows = Object.fromEntries(DAWN_CPU_PHASES.map(p => [p, window()])) as Record<DawnCpuPhase, PhaseWindow>;
  constructor(private readonly clock: () => number = () => performance.now()) {}
  reset() { this.windows = Object.fromEntries(DAWN_CPU_PHASES.map(p => [p, window()])) as Record<DawnCpuPhase, PhaseWindow>; this.rejected = 0; this.frameAt = null; this.frameActive = false; }
  setEnabled(value: boolean) { this.enabled = value; if (!value) { this.frameAt = null; this.frameActive = false; } }
  startFrame(active: boolean) { this.frameActive = this.enabled && active; this.frameAt = this.frameActive ? this.clock() : null; }
  finishFrame() { if (this.frameAt !== null && this.enabled) this.add('callback', this.clock() - this.frameAt); this.frameAt = null; this.frameActive = false; }
  /** Inline synchronous work only; nested phases overlap and must not be summed with callback totals. */
  measure<T>(phase: DawnCpuPhase, work: () => T): T {
    return this.measureTask(phase, this.frameActive, work);
  }
  /** For synchronous JSON parse/save/stream work dispatched outside animation callbacks; activity is explicit. */
  measureTask<T>(phase: DawnCpuPhase, active: boolean, work: () => T): T {
    if (!this.enabled || !active) return work();
    const at = this.clock(); try { return work(); } finally { this.add(phase, this.clock() - at); }
  }
  private add(phase: DawnCpuPhase, ms: number) {
    if (!Number.isFinite(ms) || ms < 0 || ms > 60000) { this.rejected++; return; }
    const row = this.windows[phase];
    if (row.samples >= 1_000_000) { this.rejected++; return; }
    row.samples++; row.totalMs += ms; row.maxMs = Math.max(row.maxMs, ms); row.buckets[Math.min(1001, Math.ceil(ms))]++;
  }
  report(): DawnCpuReport {
    const rows = Object.fromEntries(DAWN_CPU_PHASES.map(phase => {
      const r = this.windows[phase]; let p95Ms: number | null = null, sum = 0;
      if (r.samples) for (let i = 0; i < r.buckets.length; i++) { sum += r.buckets[i]; if (sum >= Math.ceil(r.samples * .95)) { p95Ms = i === 1001 ? r.maxMs : i; break; } }
      return [phase, { samples: r.samples, totalMs: r.totalMs, meanMs: r.samples ? r.totalMs / r.samples : null, maxMs: r.samples ? r.maxMs : null, p95Ms }];
    })) as Record<DawnCpuPhase, DawnCpuRow>;
    return { v: 1, method: 'synchronous-cpu-1ms-upper-bound', scope: 'active-recording', rows, rejected: this.rejected,
      note: '只量明確採樣中的有效前景同步CPU；callback包含各phase，巢狀phase不可相加。不是GPU、溫度、耗電或端到端延遲。每phase固定1002桶／最多100萬筆；>1000ms桶以該phase最大值作保守上界。' };
  }
}
