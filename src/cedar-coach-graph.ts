import type {CoachTrace} from './tt-coach';
/** Rex <game88521@gmail.com>. Optional graph; coach sampling stays synchronous. */
export function graph(current: CoachTrace | null, reference: CoachTrace | null, length: number) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 600 210'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '同距離速度比較：藍色為比較圈，橘色為參考圈；下方紅點為比較圈煞車，紫點為參考圈煞車。');
  svg.style.cssText = 'width:100%;max-width:800px;display:block;background:#101826;border-radius:8px';
  for (const [trace, color, brakeColor, brakeY] of [[current, '#61c7ff', '#ff6666', 184], [reference, '#ffbb66', '#d9a2ff', 198]] as const) {
    if (!trace || !trace.points.length) continue;
    const line = document.createElementNS(ns, 'polyline'); line.setAttribute('fill', 'none'); line.setAttribute('stroke', color); line.setAttribute('stroke-width', '2');
    const stride = Math.max(1, Math.ceil(trace.points.length / 500));
    const points = trace.points.filter((_, i) => i % stride === 0 || i === trace.points.length - 1);
    line.setAttribute('points', points.map(p => `${Math.min(590, 10 + p.s / length * 580)},${170 - Math.min(160, p.v * 3.6 / 360 * 160)}`).join(' ')); svg.append(line);
    const brakes = document.createElementNS(ns, 'path'); brakes.setAttribute('stroke', brakeColor); brakes.setAttribute('stroke-width', '3');
    brakes.setAttribute('d', points.filter(p => p.brake).map(p => `M${Math.min(590, 10 + p.s / length * 580)} ${brakeY}h2`).join(' ')); svg.append(brakes);
  }
  return svg;
}
