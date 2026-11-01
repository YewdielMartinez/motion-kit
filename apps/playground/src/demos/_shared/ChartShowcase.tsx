import { useState } from 'react';
import { Chart, PieChart, RadarChart, RadialChart, SankeyChart, HeatmapChart } from '@yewdiel21/motion-kit/react';
import type { ChartProps, PieChartProps, RadarChartProps, RadialChartProps, SankeyChartProps, HeatmapChartProps } from '@yewdiel21/motion-kit/react';
import { chartCopy, chartModes, modeLabels, chartOptions, type ChartDemoName } from './chart-data';
import './new-demos.css';

export default function ChartShowcase({ name }: { name: ChartDemoName }) {
  const [revision, setRevision] = useState(0);
  const [mode, setMode] = useState('composed');
  const options = chartOptions(name, revision, mode);
  return <article className="mk-showcase">
    <header className="mk-showcase__head"><div><p className="mk-showcase__eyebrow">Datos con movimiento</p><h3>{chartCopy[name][0]}</h3></div>
      <button className="mk-showcase__button" onClick={() => setRevision(n => n + 1)}>Cambiar datos <span aria-hidden="true">↗</span></button></header>
    <p className="mk-showcase__description">{chartCopy[name][1]}</p>
    {name === 'chart' && <div className="mk-showcase__tabs" aria-label="Tipo de gráfica">{chartModes.map((value, i) => <button key={value} aria-pressed={mode === value} onClick={() => setMode(value)}>{modeLabels[i]}</button>)}</div>}
    {name === 'chart' ? <Chart {...options as unknown as ChartProps} /> : name === 'pie-chart' ? <PieChart {...options as PieChartProps} /> : name === 'radar-chart' ? <RadarChart {...options as RadarChartProps} /> : name === 'radial-chart' ? <RadialChart {...options as RadialChartProps} /> : name === 'sankey-chart' ? <SankeyChart {...options as SankeyChartProps} /> : <HeatmapChart {...options as HeatmapChartProps} />}
    <p className="mk-showcase__hint">Explora con el puntero, toca o utiliza las flechas del teclado.</p>
  </article>;
}
