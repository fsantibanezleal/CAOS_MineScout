import { PlotCard, Stage, useWorkbenchState } from '@fasl-work/caos-app-shell';
import type { Assignment, Input } from '../engine/planner';

export function MissionGraph({ mission, assignments, es }: { mission: Input; assignments: Assignment[]; es: boolean }) {
  const key = useWorkbenchState()?.stateKey;
  const positions = new Map(mission.nodes.map((node, index) => [node.id, [75 + index * 245, 215]]));
  const used = new Set(assignments.flatMap(row => row.edge_ids));
  return <PlotCard fill title={{ en: 'Synthetic mission network', es: 'Red sintética de misión' }}
    lane="live" provenance="synthetic" dataKey={key}>
    <Stage label={{ en: 'Mission edges and selected routes', es: 'Tramos y rutas seleccionadas' }}>
      {({ width, height }) => <svg width={width} height={height} viewBox="0 0 640 300" role="img"
        aria-label={es ? 'Red de la misión con rutas y cierres' : 'Mission network with routes and closures'}>
        {mission.edges.map(edge => {
          const [x1, y1] = positions.get(edge.from)!;
          const [x2, y2] = positions.get(edge.to)!;
          const curved = Math.abs(x1 - x2) > 300;
          const path = curved ? `M ${x1} ${y1} Q ${(x1 + x2) / 2} -75 ${x2} ${y2}` : `M ${x1} ${y1} L ${x2} ${y2}`;
          return <g key={edge.id}>
            <path d={path} fill="none" stroke={edge.closed ? 'var(--color-danger)' : used.has(edge.id) ? 'var(--color-accent)' : 'var(--color-border)'}
              strokeWidth={used.has(edge.id) && !edge.closed ? 14 : 8} strokeDasharray={edge.closed ? '12 10' : undefined}/>
            <text x={(x1 + x2) / 2} y={curved ? 60 : 180} textAnchor="middle" fill="var(--color-fg)" fontSize="18">
              {edge.id} · {edge.length_m} m{edge.closed ? (es ? ' · cerrado' : ' · closed') : ''}
            </text>
          </g>;
        })}
        {mission.nodes.map(node => {
          const [x, y] = positions.get(node.id)!;
          return <g key={node.id}><circle cx={x} cy={y} r="39" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="5"/>
            <text x={x} y={y + 5} textAnchor="middle" fill="var(--color-fg)" fontSize="16">{node.id}</text>
          </g>;
        })}
      </svg>}
    </Stage>
    <p>{es ? 'Tramos usados resaltados. Las líneas discontinuas indican cierres.' : 'Used edges are highlighted. Dashed lines indicate closures.'}</p>
  </PlotCard>;
}
