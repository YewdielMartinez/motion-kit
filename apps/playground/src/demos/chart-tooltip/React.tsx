import { Chart, ChartTooltip } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const WEEKS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];
const TEAMS = [
  { name: 'Ventas', values: [12, 15, 14, 18, 21, 19] },
  { name: 'Soporte', values: [8, 7, 9, 11, 10, 12] },
  { name: 'Producto', values: [5, 6, 8, 7, 9, 11] },
];

export default function Demo() {
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Tareas cerradas por equipo</h3>
          <p className="ui-meta">Ordenado de mayor a menor, con el total y la parte de cada equipo.</p>
        </div>
        <ChartTooltip total share sort>
          <Chart type="bar" stacked tooltip={false} labels={WEEKS} series={TEAMS} label="Tareas cerradas por semana" />
        </ChartTooltip>
      </article>
    </div>
  );
}
