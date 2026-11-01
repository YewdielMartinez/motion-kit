'use client';
import type { HTMLAttributes } from 'react';
import { useChart } from '../chart/use-chart';
import { createRadarChart, type RadarChartInstance, type RadarChartOptions } from './engine';

export interface RadarChartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'>, RadarChartOptions {
  instanceRef?: { current: RadarChartInstance | null };
}

/** <RadarChart label="Perfil" axes={['Velocidad', 'Calidad', …]} series={[{ name: 'Ana', values }]} /> */
export function RadarChart({ axes, series, max, levels, grid, size, label, legend, emptyLabel, formatValue, onSelect, instanceRef, className, ...props }: RadarChartProps) {
  const ref = useChart(createRadarChart, { axes, series, max, levels, grid, size, label, legend, emptyLabel } as RadarChartOptions, { formatValue, onSelect }, instanceRef);
  return <div {...props} ref={ref} className={['mk-chart mk-radar-chart', className].filter(Boolean).join(' ')} />;
}
