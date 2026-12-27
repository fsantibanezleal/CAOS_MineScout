import { useMemo, useState } from 'react';
import { CaseWorkbench, formatNumber, PlotCard, Readout, Stage, useShellLang, useWorkbenchState } from '@fasl-work/caos-app-shell';
import { useSearchParams } from 'react-router';
import recourseFixture from '../../../data/examples/recourse-request.json';
import worldFixture from '../../../docs/contracts/examples/world-request.json';
import { plan, type Assignment, type Input } from '../engine/planner';
import { planRecourse, type RecourseRequest } from '../engine/recourse';
import { simulate, type WorldRequest } from '../engine/world';
import './minescout.css';

const initial = (recourseFixture as RecourseRequest).mission as Input;
const worldRequest = worldFixture as WorldRequest;
const worldResult = simulate(worldRequest);

function WorldView({ step, es }: { step: number; es: boolean }) {
  const key = useWorkbenchState()?.stateKey;
  const frame = step ? worldResult.history[step - 1] : undefined;
  const robots = frame?.robots ?? Object.fromEntries(worldRequest.mission.robots.map((r) =>
    [r.id, { node: r.node, elapsed_s: 0, energy_wh: 0 }]));
  return <PlotCard fill title={{ en: 'Ordered world replay', es: 'Reproducción del mundo ordenado' }}
    lane="live" provenance="synthetic" dataKey={key}>
    <div className="world-replay">
      <p>{es ? `Evento ${step} de ${worldResult.history.length}` : `Event ${step} of ${worldResult.history.length}`}</p>
      <table><thead><tr><th>{es ? 'Robot' : 'Robot'}</th><th>{es ? 'Nodo' : 'Node'}</th>
        <th>{es ? 'Tiempo (s)' : 'Time (s)'}</th><th>{es ? 'Energía (Wh)' : 'Energy (Wh)'}</th></tr></thead>
        <tbody>{Object.entries(robots).map(([id, r]) => <tr key={id}><td>{id}</td><td>{r.node}</td>
          <td>{r.elapsed_s.toFixed(1)}</td><td>{r.energy_wh.toFixed(1)}</td></tr>)}</tbody></table>
      <p>{es ? 'Tareas completadas' : 'Completed tasks'}: {frame?.completed_task_ids.join(', ') || '—'}</p>
      <p>{es ? 'Tramos cerrados' : 'Closed passages'}: {frame?.closed_edge_ids.join(', ') || '—'}</p>
    </div>
  </PlotCard>;
}
const caseOptions = [
  { id: 'open-drift', name: 'Open drift / Galería abierta', category: 'Synthetic / Sintético', kind: 'synthetic' as const },
  { id: 'blocked-drift', name: 'First segment closed / Primer tramo cerrado', category: 'Synthetic / Sintético', kind: 'synthetic' as const },
  { id: 'low-battery', name: 'Limited battery / Batería limitada', category: 'Synthetic / Sintético', kind: 'synthetic' as const },
  { id: 'short-window', name: 'Short mission window / Ventana breve', category: 'Synthetic / Sintético', kind: 'synthetic' as const },
];

function RouteView({ closedEdges, es }: { closedEdges: string[]; es: boolean }) {
  const key = useWorkbenchState()?.stateKey;
  return <PlotCard fill title={{ en: 'Synthetic drift network', es: 'Red sintética de galerías' }} lane="live" provenance="synthetic" dataKey={key}>
    <Stage label={{ en: 'Three-node synthetic drift graph', es: 'Grafo sintético de galerías con tres nodos' }}>{({ width, height }) => <svg width={width} height={height} viewBox="0 0 640 300" role="img" aria-label={es ? 'Grafo lineal sintético con dos tramos' : 'Synthetic linear graph with two edges'}>
      <path d="M46 150H320" stroke={closedEdges.includes('e1') ? 'var(--color-danger)' : 'var(--color-accent)'} strokeWidth="18" strokeDasharray={closedEdges.includes('e1') ? '12 10' : undefined} />
      <path d="M320 150H594" stroke={closedEdges.includes('e2') ? 'var(--color-danger)' : 'var(--color-accent)'} strokeWidth="18" strokeDasharray={closedEdges.includes('e2') ? '12 10' : undefined} />
      {[['entry',46],['junction',320],['face',594]].map(([name,x]) => <g key={name}><circle cx={Number(x)} cy="150" r="44" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="7"/><text x={Number(x)} y="156" textAnchor="middle" fill="var(--color-fg)" fontSize="16">{name}</text></g>)}
      <text x="183" y="52" textAnchor="middle" fill="var(--color-fg-subtle)" fontSize="18">e1 · 35 m</text><text x="457" y="52" textAnchor="middle" fill="var(--color-fg-subtle)" fontSize="18">e2 · 20 m</text>
      <text x="320" y="278" textAnchor="middle" fill="var(--color-fg-subtle)" fontSize="17">{closedEdges.length ? (es ? 'Tramo cerrado: conectividad recalculada' : 'Closed edge: connectivity recalculated') : (es ? 'Todos los tramos del fixture están abiertos' : 'All fixture edges are open')}</text>
    </svg>}</Stage>
  </PlotCard>;
}

function AssignmentView({ assignments, unassigned, es }: { assignments: Assignment[]; unassigned: { id: string }[]; es: boolean }) {
  const key = useWorkbenchState()?.stateKey;
  const count = assignments.reduce((sum, row) => sum + row.task_ids.length, 0);
  return <PlotCard fill title={{ en: 'Computed mission plan', es: 'Plan de misión calculado' }} lane="live" provenance="synthetic" dataKey={key}>
    <Stage label={{ en: 'Assignment coverage', es: 'Cobertura de asignaciones' }}>{({ width, height }) => <svg width={width} height={height} viewBox="0 0 600 280" role="img" aria-label={es ? 'Cobertura de tareas' : 'Task coverage'}>
      <text x="30" y="55" fill="var(--color-fg)" fontSize="20">{es ? 'Asignadas' : 'Assigned'}: {count}</text>
      <text x="30" y="95" fill="var(--color-fg)" fontSize="20">{es ? 'Pendientes' : 'Unassigned'}: {unassigned.length}</text>
      <rect x="30" y="130" width="540" height="32" rx="6" fill="var(--color-surface-2)" />
      <rect x="30" y="130" width={540 * count / Math.max(1, count + unassigned.length)} height="32" rx="6" fill="var(--color-accent)" />
      <text x="30" y="215" fill="var(--color-fg-subtle)" fontSize="16">{es ? 'Consulte las rutas de cada robot en el detalle.' : 'See each robot route in the details.'}</text>
    </svg>}</Stage>
    <Readout title={{ en: 'Planner output', es: 'Salida del planificador' }} lane="live" provenance="synthetic" dataKey={key} items={[
      { label: { en: 'Assigned tasks', es: 'Tareas asignadas' }, value: count, unit: { en: 'tasks', es: 'tareas' }, hint: { en: 'Across all robots', es: 'Todos los robots' }, format: { decimals: 0 } },
      { label: { en: 'Unassigned tasks', es: 'Tareas sin asignar' }, value: unassigned.length, unit: { en: 'tasks', es: 'tareas' }, hint: { en: 'Remaining tasks', es: 'Tareas pendientes' }, format: { decimals: 0 } },
      ...assignments.flatMap(row => [
        { label: { en: `${row.robot_id} energy`, es: `Energía ${row.robot_id}` }, value: row.estimated_energy_wh, unit: 'Wh', hint: { en: `Tasks: ${row.task_ids.join(', ') || 'none'}; edges: ${row.edge_ids.join(', ') || 'none'}`, es: `Tareas: ${row.task_ids.join(', ') || 'ninguna'}; tramos: ${row.edge_ids.join(', ') || 'ninguno'}` }, format: { decimals: 1 } },
        { label: { en: `${row.robot_id} time`, es: `Tiempo ${row.robot_id}` }, value: row.elapsed_s, unit: 's', hint: { en: 'Estimated mission time', es: 'Tiempo estimado de misión' }, format: { decimals: 1 } }
      ])
    ]}/>
  </PlotCard>;
}

export function Workbench() {
  const lang = useShellLang(); const es = lang === 'es'; const [search, setSearch] = useSearchParams();
  const caseId = caseOptions.some((option) => option.id === search.get('case')) ? search.get('case')! : 'open-drift';
  const [method, setMethod] = useState<'greedy' | 'auction' | 'recourse'>('greedy');
  const [worldStep, setWorldStep] = useState(0);
  const [closed, setClosed] = useState<string[] | null>(null);
  const baseClosed = caseId === 'blocked-drift' ? ['e1'] : [];
  const closedEdges = closed ?? baseClosed;
  const data = useMemo(() => ({ ...initial,
    time_limit_s: caseId === 'short-window' ? 65 : initial.time_limit_s,
    robots: initial.robots.map((robot) => ({ ...robot, battery_wh: caseId === 'low-battery' ? 95 : robot.battery_wh })),
    edges: initial.edges.map((edge) => ({ ...edge, closed: closedEdges.includes(edge.id) }))
  }), [caseId, closedEdges.join('|')]);
  const recourseRequest = useMemo(() => {
    const request = recourseFixture as RecourseRequest;
    return { ...request, mission: data, uncertain_edge_ids: request.uncertain_edge_ids.filter((id) => !closedEdges.includes(id)) };
  }, [data, closedEdges.join('|')]);
  const recourse = useMemo(() => planRecourse(recourseRequest), [recourseRequest]);
  const recourseWorst = recourse.scenario_results.reduce((worst, row) => row.covered_priority < worst.covered_priority || (row.covered_priority === worst.covered_priority && row.total_time_s > worst.total_time_s) ? row : worst, recourse.scenario_results[0]);
  const result = useMemo(() => method === 'recourse' ? { assignments: recourseWorst.assignments, unassigned: recourseWorst.unassigned_task_ids.map((id) => ({ id })) } : plan(data, method), [data, method, recourseWorst]);
  return <CaseWorkbench
    caseId={caseId}
    cases={{ cases: caseOptions, selectedId: caseId, onSelect: (id) => { const next = new URLSearchParams(search); next.set('case', id); setSearch(next); setClosed(null); }, deepLink: true, layout: 'select', ariaLabel: es ? 'Escenario de misión' : 'Mission scenario' }}
    source="synthetic"
    controls={{ closed_edges: [...closedEdges].sort(), method, world_step: worldStep }}
    railLabel={{ en: 'Scenario controls', es: 'Controles del escenario' }}
    railWidth={300}
    noteFit
    focus
    groups={[
      { id: 'route', label: { en: 'Drift graph and routes', es: 'Galería y rutas' }, lane: 'live', provenance: 'synthetic', content: <RouteView closedEdges={closedEdges} es={es}/> },
      { id: 'assignment', label: { en: 'Task assignment', es: 'Asignación de tareas' }, lane: 'live', provenance: 'synthetic', content: <AssignmentView assignments={result.assignments} unassigned={result.unassigned} es={es}/> },
      { id: 'world', label: { en: 'World replay', es: 'Reproducción del mundo' }, lane: 'live', provenance: 'synthetic', content: <WorldView step={worldStep} es={es}/> },
    ]}
    rail={<>
      <fieldset data-control="world-replay"><legend>{es ? 'Secuencia de eventos del ejemplo' : 'Example event sequence'}</legend>
        <input type="range" min={0} max={worldResult.history.length} value={worldStep}
          aria-label={es ? 'Paso de reproducción' : 'Replay step'} onChange={(e) => setWorldStep(Number(e.target.value))}/>
        <output>{worldStep} / {worldResult.history.length}</output>
        <p>{es ? 'Secuencia fija independiente del escenario seleccionado.' : 'Fixed sequence independent of the selected mission.'}</p>
      </fieldset>
      <p>{es ? `Límite de misión: ${data.time_limit_s} s. Batería por robot: ${data.robots.map((r) => `${r.id}: ${r.battery_wh} Wh`).join(', ')}.` : `Mission limit: ${data.time_limit_s} s. Battery by robot: ${data.robots.map((r) => `${r.id}: ${r.battery_wh} Wh`).join(', ')}.`}</p>
      <fieldset data-control="method-selection"><legend>{es ? 'Método de asignación' : 'Assignment method'}</legend><button type="button" aria-pressed={method === 'greedy'} onClick={() => setMethod('greedy')}>{es ? 'Prioridad voraz' : 'Priority greedy'}</button><button type="button" aria-pressed={method === 'auction'} onClick={() => setMethod('auction')}>{es ? 'Subasta secuencial' : 'Sequential auction'}</button><button type="button" aria-pressed={method === 'recourse'} onClick={() => setMethod('recourse')}>{es ? 'Recourse robusto' : 'Budgeted recourse'}</button><p>{method === 'recourse' ? (es ? `Compromiso común en ${recourse.uncertainty_scenarios} escenarios sintéticos; prioridad cubierta de peor caso: ${formatNumber(recourse.worst_case.covered_priority, lang, { decimals: 0 })}.` : `Common commitment across ${recourse.uncertainty_scenarios} synthetic scenarios; worst-case covered priority: ${formatNumber(recourse.worst_case.covered_priority, lang, { decimals: 0 })}.`) : (es ? 'La subasta es una adaptación en grafo para investigación. No implementa la pila desplegada de robots.' : 'The auction is a graph research adaptation. It does not implement the deployed robot stack.')}</p></fieldset>
      <fieldset data-control="closure-toggles"><legend>{es ? 'Ensayo de cierre' : 'Closure rehearsal'}</legend>{initial.edges.map((edge) => <button key={edge.id} type="button" aria-pressed={closedEdges.includes(edge.id)} className="edge-toggle" onClick={() => setClosed((old) => { const current = old ?? baseClosed; return current.includes(edge.id) ? current.filter((id) => id !== edge.id) : [...current, edge.id]; })}>{edge.from} ↔ {edge.to} · {formatNumber(edge.length_m, lang, { decimals: 0 })} m · {closedEdges.includes(edge.id) ? (es ? 'cerrado' : 'closed') : (es ? 'abierto' : 'open')}</button>)}</fieldset>
      <p>{es ? 'Las tareas se ordenan por prioridad y se asignan mientras ruta, batería simplificada y tiempo lo permiten.' : 'Tasks are ordered by priority and assigned while route, simplified battery and time limits permit.'}</p>
    </>}
    context={{ label: { en: 'Scope and assumptions', es: 'Alcance y supuestos' }, content: <div><p>{es ? 'Este es un ejemplo de investigación con datos sintéticos. No mide gases, estabilidad del terreno ni rendimiento de vuelo.' : 'This is a research example with synthetic data. It does not measure gases, ground stability or flight performance.'}</p><p>{es ? 'La salida no certifica condiciones seguras ni autoriza el reingreso. Esas decisiones corresponden al personal autorizado de la faena.' : 'The output does not certify safe conditions or authorize re-entry. Those decisions belong to authorized mine personnel.'}</p></div>}}
    ariaLabel={{ en: 'Synthetic mine mission planning', es: 'Planificación sintética de misiones mineras' }}
  />;
}
