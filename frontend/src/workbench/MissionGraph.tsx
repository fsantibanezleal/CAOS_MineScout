import { PlotCard, Stage, useWorkbenchState } from '@fasl-work/caos-app-shell';
import type { Assignment, Input } from '../engine/planner';

export function MissionGraph({ mission, assignments, es }: { mission: Input; assignments: Assignment[]; es: boolean }) {
  const key = useWorkbenchState()?.stateKey;
  const used = new Set(assignments.flatMap(row => row.edge_ids));
  return <PlotCard fill title={{ en: 'Synthetic mission network', es: 'Red sintética de misión' }}
    lane="live" provenance="synthetic" dataKey={key}>
    <Stage label={{ en: 'Mission edges and selected routes', es: 'Tramos y rutas seleccionadas' }}>
      {({ width, height }) => {
        const n = Math.max(1, mission.nodes.length - 1);
        const positions = new Map(mission.nodes.map((node, i) =>
          [node.id, [width * (0.12 + 0.76 * i / n), height * (i % 2 ? 0.55 : 0.38)]]));
        return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img"
          aria-label={es ? 'Red de la misión con rutas y cierres' : 'Mission network with routes and closures'}>
          <text x={width * .06} y={height * .13} fill="var(--color-fg)" fontSize="18" fontWeight="600">
            {es ? 'Red de acceso' : 'Access network'}
          </text>
          <text x={width * .06} y={height * .19} fill="var(--color-fg-subtle)" fontSize="13">
            {mission.nodes.length} {es ? 'nodos' : 'nodes'} · {mission.edges.length} {es ? 'tramos' : 'edges'}
          </text>
          {mission.edges.map(edge => {
            const [x1, y1] = positions.get(edge.from)!;
            const [x2, y2] = positions.get(edge.to)!;
            const curved = Math.abs(x1 - x2) > width * .5;
            const mid = (x1 + x2) / 2;
            const my = curved ? height * .25 : (y1 + y2) / 2;
            const path = curved ? `M ${x1} ${y1} Q ${mid} ${height * .12} ${x2} ${y2}` : `M ${x1} ${y1} L ${x2} ${y2}`;
            return <g key={edge.id}>
              <path d={path} fill="none" stroke={edge.closed ? 'var(--color-bad)' : used.has(edge.id) ? 'var(--color-accent)' : 'var(--color-border)'}
                strokeWidth={used.has(edge.id) && !edge.closed ? 8 : 4} strokeDasharray={edge.closed ? '9 7' : undefined}/>
              <text x={mid} y={my - 12} textAnchor="middle" fill="var(--color-fg)" fontSize="13">
                {edge.id} · {edge.length_m} m
              </text>
            </g>;
          })}
          {mission.nodes.map(node => {
            const [x, y] = positions.get(node.id)!;
            const tasks = mission.tasks.filter(task => task.node === node.id);
            return <g key={node.id}>
              <circle cx={x} cy={y} r="25" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="3"/>
              <text x={x} y={y + 5} textAnchor="middle" fill="var(--color-fg)" fontSize="13">{node.id}</text>
              <text x={x} y={y + 45} textAnchor="middle" fill="var(--color-fg-subtle)" fontSize="12">
                {tasks.length} {es ? 'tareas' : 'tasks'}
              </text>
            </g>;
          })}
          <line x1={width * .06} x2={width * .94} y1={height * .74} y2={height * .74} stroke="var(--color-border)"/>
          <text x={width * .06} y={height * .81} fill="var(--color-fg)" fontSize="15">
            {used.size} {es ? 'tramos usados' : 'edges used'} · {mission.edges.filter(e => e.closed).length} {es ? 'cerrados' : 'closed'}
          </text>
          <text x={width * .06} y={height * .88} fill="var(--color-fg-subtle)" fontSize="13">
            {es ? 'Azul: ruta usada. Línea discontinua: cierre.' : 'Blue: selected route. Dashed line: closure.'}
          </text>
        </svg>;
      }}
    </Stage>
  </PlotCard>;
}
