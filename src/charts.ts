import * as echarts from 'echarts/core';
import { BarChart, LineChart, HeatmapChart, PieChart, ScatterChart, CustomChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, PolarComponent, CalendarComponent, VisualMapComponent, DataZoomComponent, LegendComponent, MarkLineComponent, MarkPointComponent, GraphicComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
echarts.use([BarChart, LineChart, HeatmapChart, PieChart, ScatterChart, CustomChart, GridComponent, TooltipComponent, PolarComponent, CalendarComponent, VisualMapComponent, DataZoomComponent, LegendComponent, MarkLineComponent, MarkPointComponent, GraphicComponent, CanvasRenderer]);

export const C = { bone: '#e8dfd0', bone2: '#b9b0a4', ash: '#7d756c', ash2: '#4a4440', line: 'rgba(236,228,216,.09)', blood: '#b3000c', ember: '#e3101e', ink: '#050405', rose: '#8a1c24', dim: '#2a1416' };
export const PAL = ['#e3101e', '#ece4d8', '#8a1c24', '#b9b0a4', '#ff8a5c', '#5a4a48', '#d4111f', '#7d756c', '#f2c6b8', '#3a2a2c'];
const MONO = 'Martian Mono, monospace';

echarts.registerTheme('hr', {
  color: PAL, backgroundColor: 'transparent',
  textStyle: { fontFamily: 'Geologica, sans-serif', color: C.bone2 },
  categoryAxis: { axisLine: { lineStyle: { color: C.line } }, axisTick: { show: false }, axisLabel: { color: C.ash, fontFamily: 'Geologica, sans-serif', fontSize: 11 }, splitLine: { show: false } },
  valueAxis: { axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ash, fontFamily: 'Geologica, sans-serif', fontSize: 11 }, splitLine: { lineStyle: { color: C.line, type: [2, 4] } } },
  timeAxis: { axisLine: { lineStyle: { color: C.line } }, axisLabel: { color: C.ash, fontFamily: 'Geologica, sans-serif', fontSize: 11 }, splitLine: { show: false } },
  tooltip: { backgroundColor: 'rgba(8,6,7,.94)', borderColor: 'rgba(255,58,44,.5)', borderWidth: 1, padding: [8, 12], textStyle: { color: C.bone, fontFamily: 'Geologica, sans-serif', fontSize: 12 }, extraCssText: 'border-radius:0;box-shadow:0 8px 24px rgba(0,0,0,.6);' },
  legend: { textStyle: { color: C.bone2, fontFamily: MONO, fontSize: 9 } },
});

const live = new Set<echarts.ECharts>();
let ro: ResizeObserver | null = null;
export function chart(el: HTMLElement | null, option: any) {
  if (!el) return null;
  const c = echarts.init(el, 'hr', { renderer: 'canvas' });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  c.setOption({ animation: !reduce, animationDuration: 1100, animationEasing: 'cubicOut', animationDelay: (i: number) => i * 12, ...option });
  live.add(c);
  if (!ro) ro = new ResizeObserver((es) => es.forEach((e) => (echarts.getInstanceByDom(e.target as HTMLElement))?.resize()));
  ro.observe(el);
  return c;
}
export function disposeAll() { live.forEach((c) => { try { ro?.unobserve(c.getDom()); c.dispose(); } catch { /* */ } }); live.clear(); }
export { echarts };

export const tip = (html: string) => html;
export const grid = (o: any = {}) => ({ left: 8, right: 12, top: 18, bottom: 6, containLabel: true, ...o });
export const barGrad = (a = C.ember, b = 'rgba(138,28,36,.15)') => new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: a }, { offset: 1, color: b }]);
export const areaGrad = () => new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(255,58,44,.32)' }, { offset: 1, color: 'rgba(255,58,44,0)' }]);
