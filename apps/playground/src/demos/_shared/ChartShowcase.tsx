import { useEffect, useRef, useState } from 'react';
import { Chart, PieChart, RadarChart, RadialChart, SankeyChart, HeatmapChart, useCounter } from '@yewdiel21/motion-kit/react';
import type { ChartInstance } from '@yewdiel21/motion-kit';
import type { ChartProps, PieChartProps, RadarChartProps, RadialChartProps, SankeyChartProps, HeatmapChartProps } from '@yewdiel21/motion-kit/react';
import { chartCopy, chartModes, modeLabels, radialModes, radialLabels, defaultChartMode, chartMetric, chartOptions, type ChartDemoName } from './chart-data';
import './new-demos.css';

function Metric({ value }: { value: number }) {
  const ref = useRef<HTMLElement>(null);
  const counter = useCounter(ref, { trigger: 'manual' });
  useEffect(() => { counter.current?.set(value); }, [value]);
  return <strong ref={ref} className="chart-demo__number">0</strong>;
}

export default function ChartShowcase({ name }: { name: ChartDemoName }) {
  const [revision, setRevision] = useState(0);
  const [mode, setMode] = useState(defaultChartMode(name));
  const [period, setPeriod] = useState('week');
  const [selected, setSelected] = useState<number | null>(null);
  const instance = useRef<ChartInstance | null>(null);
  const options = chartOptions(name, revision, mode, period);
  const metric = name === 'chart' ? chartMetric(options, selected) : null;
  const chooseMode = (value: string) => { instance.current?.select(null); setSelected(null); setMode(value); };
  return <article className="mk-showcase chart-demo">
    <header className="mk-showcase__head"><div><p className="mk-showcase__eyebrow">Datos con movimiento</p><h3>{chartCopy[name][0]}</h3></div>
      <button className="mk-showcase__button" onClick={() => setRevision(n => n + 1)}>Cambiar datos <span aria-hidden="true">↗</span></button></header>
    <p className="mk-showcase__description">{chartCopy[name][1]}</p>
    {metric && <div className="chart-demo__metric"><div><p className="chart-demo__caption">{metric.caption}</p><Metric value={metric.value} /><span className="chart-demo__unit"> min</span></div><div className="chart-demo__period" aria-label="Periodo">{['week', 'month'].map((value, i) => <button key={value} aria-pressed={period === value} onClick={() => { instance.current?.select(null); setSelected(null); setPeriod(value); }}>{i === 0 ? 'Semana' : 'Mes'}</button>)}</div></div>}
    {name === 'chart' && <div className="mk-showcase__tabs chart-demo__modes" aria-label="Tipo de gráfica">{chartModes.map((value, i) => <button key={value} aria-pressed={mode === value} onClick={() => chooseMode(value)}>{modeLabels[i]}</button>)}</div>}
    {name === 'radial-chart' && <div className="mk-showcase__tabs" aria-label="Tipo de radial">{radialModes.map((value, i) => <button key={value} aria-pressed={mode === value} onClick={() => chooseMode(value)}>{radialLabels[i]}</button>)}</div>}
    {name === 'chart' ? <Chart {...options as unknown as ChartProps} onSelect={setSelected} instanceRef={instance} /> : name === 'pie-chart' ? <PieChart {...options as PieChartProps} /> : name === 'radar-chart' ? <RadarChart {...options as RadarChartProps} /> : name === 'radial-chart' ? <RadialChart {...options as RadialChartProps} /> : name === 'sankey-chart' ? <SankeyChart {...options as SankeyChartProps} /> : <HeatmapChart {...options as HeatmapChartProps} />}
    {metric && <div className="chart-demo__footer"><span>Minutos de enfoque</span><span>Máximo <b>{metric.max} min</b></span></div>}
    {name === 'radial-chart' && mode !== 'rings' && <div className="chart-demo__goal"><div className="chart-demo__footer"><span>Meta del periodo</span><b>{revision % 2 ? '85.4' : '70.8'} %</b></div><div className="chart-demo__goal-track"><i style={{ width: `${revision % 2 ? 85.4 : 70.8}%` }} /></div></div>}
    <p className="mk-showcase__hint">Explora con el puntero, toca o utiliza las flechas del teclado.</p>
  </article>;
}
