export type ChartDemoName = 'chart' | 'pie-chart' | 'radar-chart' | 'radial-chart' | 'sankey-chart' | 'heatmap-chart';
export const chartCopy: Record<ChartDemoName, [string, string]> = {
  chart: ['Tu progreso', 'Un poco de enfoque, todos los días.'],
  'pie-chart': ['Cada parte cuenta', 'Distribución de ingresos por canal. Señala una porción para explorar.'],
  'radar-chart': ['Un perfil, muchas facetas', 'Compara dos proyectos en seis dimensiones.'],
  'radial-chart': ['Un poco más cerca', 'Cada segmento cuenta. Sigue el avance hacia tu objetivo.'],
  'sankey-chart': ['Sigue el recorrido', 'De las visitas a las acciones. El grosor representa el volumen.'],
  'heatmap-chart': ['Los pequeños hábitos suman', 'Un calendario de actividad: cada día deja su huella.'],
};
export const chartModes = ['bar', 'stacked', 'line', 'area', 'composed', 'range'] as const;
export const modeLabels = ['Píldoras', 'Apiladas', 'Línea', 'Área', 'Combinado', 'Rango'];
export const radialModes = ['segments', 'rings', 'gauge'];
export const radialLabels = ['Segmentado', 'Anillos', 'Medidor'];
export const defaultChartMode = (name: ChartDemoName) => name === 'chart' ? 'bar' : name === 'radial-chart' ? 'segments' : '';
export function chartMetric(options: Record<string, unknown>, selected: number | null) {
  const series = options.series as Array<{ values: number[] }>;
  const values = series[0].values.map((value, index) => options.stacked ? series.reduce((sum, row) => sum + (row.values[index] ?? 0), 0) : value);
  return { value: selected === null ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : values[selected] ?? 0, caption: selected === null ? 'Promedio del periodo' : (options.labels as string[])[selected], max: Math.max(...values) };
}
export function chartOptions(name: ChartDemoName, revision = 0, mode = defaultChartMode(name), period = 'week'): Record<string, unknown> {
  const bump = revision % 2 ? 1.35 : 1;
  const values = (period === 'month' ? [22, 28, 31, 38, 36, 43, 42, 55, 61, 58, 66, 74] : [42, 66, 54, 82, 68, 92, 76]).map((n, i) => Math.round(n * bump - (revision % 2 ? i * 3 : 0)));
  const label = chartCopy[name][0];
  if (name === 'chart') return {
    label, height: 270, endLabel: false, axis: true, curve: 'smooth',
    barStyle: 'pill', barWidth: 40, barTrack: true, barFill: mode === 'bar' ? 'spotlight' : 'gradient',
    tooltip: mode !== 'bar', stacked: mode === 'stacked',
    type: mode === 'range' ? 'area' : mode === 'stacked' ? 'bar' : mode,
    labels: period === 'month' ? ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'] : ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    series: mode === 'composed' ? [
      { name: 'Enfoque', type: 'bar', values, color: 'var(--mk-accent)' },
      { name: 'Semana anterior', type: 'area', values: values.map(n => Math.round(n * .72)), color: 'var(--mk-chart-1)' },
      { name: 'Objetivo', type: 'line', values: values.map((_, i) => 45 + i * 3), color: 'var(--mk-text)', dash: '5 5' },
    ] : mode === 'stacked' ? [{ name: 'Crear', values: values.map(n => Math.round(n * .6)), color: 'var(--mk-accent)' }, { name: 'Aprender', values: values.map(n => Math.round(n * .4)), color: 'var(--mk-chart-3)' }] : [{ name: mode === 'range' ? 'Rango de enfoque' : 'Minutos de enfoque', values, ...(mode === 'range' ? { lowerValues: values.map((n, i) => n - 18 - i * 2) } : {}), color: 'var(--mk-accent)' }],
  };
  if (name === 'pie-chart') return { label, totalLabel: 'Ingresos', data: [
    { label: 'Tienda', value: Math.round(480 * bump) }, { label: 'En línea', value: 320 }, { label: 'Mayoreo', value: revision % 2 ? 260 : 180 },
  ], donut: revision % 3 === 2 ? 0 : 0.64, size: 260 };
  if (name === 'radar-chart') return { label, axes: ['Diseño', 'Rapidez', 'Calidad', 'Soporte', 'Alcance', 'Claridad'], max: 100, size: 320, grid: revision % 2 ? 'circle' : 'polygon', series: [
    { name: 'Proyecto Norte', values: [88, 64, 92, 72, 68, revision % 2 ? 95 : 80], color: 'var(--mk-accent)' },
    { name: 'Proyecto Sur', values: [62, 90, 70, 88, revision % 2 ? 88 : 56, 64], color: 'var(--mk-chart-1)' },
  ] };
  if (name === 'radial-chart' && mode !== 'rings') return { label, totalLabel: 'Crecimiento de ventas', max: 100, size: 280, sweep: mode === 'gauge' ? 270 : 180, thickness: mode === 'gauge' ? 18 : 30, segments: mode === 'gauge' ? 0 : 18, center: 'percent', legend: false, data: [{ label: 'Ventas', value: revision % 2 ? 85.4 : 70.8, max: 100, color: 'var(--mk-accent)' }] };
  if (name === 'radial-chart') return { label, totalLabel: 'Minutos', max: 100, size: 260, sweep: revision % 2 ? 270 : 360, data: [
    { label: 'Crear', value: revision % 2 ? 92 : 72, color: 'var(--mk-accent)' },
    { label: 'Aprender', value: revision % 2 ? 78 : 56, color: 'var(--mk-chart-1)' },
    { label: 'Descansar', value: revision % 2 ? 64 : 38, color: 'var(--mk-chart-2)' },
  ] };
  if (name === 'sankey-chart') return { label, height: 280,
    nodes: [{ id: 'social', label: 'Redes' }, { id: 'search', label: 'Búsqueda' }, { id: 'web', label: 'Sitio' }, { id: 'trial', label: 'Prueba' }, { id: 'buy', label: 'Compra' }],
    links: [{ source: 'social', target: 'web', value: 90 * bump }, { source: 'search', target: 'web', value: 60 }, { source: 'web', target: 'trial', value: 100 }, { source: 'web', target: 'buy', value: 50 }, { source: 'trial', target: 'buy', value: 35 * bump }],
  };
  const end = new Date('2026-10-31T12:00:00Z');
  return { label, weeks: 26, end: '2026-10-31', locale: 'es-MX', unit: 'sesiones', data: Object.fromEntries(Array.from({ length: 182 }, (_, i) => {
    const day = new Date(end); day.setUTCDate(day.getUTCDate() - i);
    return [day.toISOString().slice(0, 10), (i * 17 + (revision % 2) * 5) % 13 < 3 ? 0 : (i * 7 + revision) % 9 + 1];
  })) };
}
