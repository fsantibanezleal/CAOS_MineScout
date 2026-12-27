import { useMemo, useState } from 'react';
import { CaseWorkbench, formatNumber, PlotCard, Readout, Stage, useShellLang, useWorkbenchState } from '@fasl-work/caos-app-shell';
import { useSearchParams } from 'react-router';
import worldFixture from '../../../docs/contracts/examples/world-request.json';
import { plan, type Assignment } from '../engine/planner';
import { planRecourse } from '../engine/recourse';
import { simulate, type WorldRequest } from '../engine/world';
import { isMissionId, missions, requestFor } from './cases';
import { MissionGraph } from './MissionGraph';
import './minescout.css';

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
          <td>{formatNumber(r.elapsed_s, es ? 'es' : 'en', { decimals: 1 })}</td><td>{formatNumber(r.energy_wh, es ? 'es' : 'en', { decimals: 1 })}</td></tr>)}</tbody></table>
      <p>{es ? 'Tareas completadas' : 'Completed tasks'}: {frame?.completed_task_ids.join(', ') || (es ? 'ninguna' : 'none')}</p>
      <p>{es ? 'Tramos cerrados' : 'Closed passages'}: {frame?.closed_edge_ids.join(', ') || (es ? 'ninguna' : 'none')}</p>
    </div>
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
  const caseId = isMissionId(search.get('case')) ? search.get('case') as keyof typeof missions : 'linear-access';
  const [method, setMethod] = useState<'greedy' | 'auction' | 'recourse'>('greedy');
  const [worldStep, setWorldStep] = useState(0);
  const [scenarioId, setScenarioId] = useState('worst');
  const [closed, setClosed] = useState<string[] | null>(null);
  const request = requestFor(caseId);
  const baseClosed = request.mission.edges.filter(edge => edge.closed).map(edge => edge.id);
  const closedEdges = closed ?? baseClosed;
  const data = useMemo(() => ({ ...request.mission,
    edges: request.mission.edges.map(edge => ({ ...edge, closed: closedEdges.includes(edge.id) }))
  }), [request, closedEdges.join('|')]);
  const recourseRequest = useMemo(() => ({
    ...request, mission: data, uncertain_edge_ids: request.uncertain_edge_ids.filter(id => !closedEdges.includes(id))
  }), [request, data, closedEdges.join('|')]);
  const recourse = useMemo(() => planRecourse(recourseRequest), [recourseRequest]);
  const recourseWorst = recourse.scenario_results.reduce((worst, row) => row.covered_priority < worst.covered_priority || (row.covered_priority === worst.covered_priority && row.total_time_s > worst.total_time_s) ? row : worst, recourse.scenario_results[0]);
  const selectedScenario = recourse.scenario_results.find(row => row.scenario_id === scenarioId) ?? recourseWorst;
  const result = useMemo(() => method === 'recourse' ? { assignments: selectedScenario.assignments, unassigned: selectedScenario.unassigned_task_ids.map((id) => ({ id })) } : plan(data, method), [data, method, selectedScenario]);
  const displayedMission = method === 'recourse' ? { ...data, edges: data.edges.map(edge => ({
    ...edge, closed: edge.closed || selectedScenario.closed_edge_ids.includes(edge.id)
  })) } : data;
  return <CaseWorkbench
    caseId={caseId}
    cases={{ cases: Object.entries(missions).map(([id, item]) => ({ id, name: item[lang], category: es ? 'Sintético' : 'Synthetic', kind: 'synthetic' as const })), selectedId: caseId, onSelect: (id) => { const next = new URLSearchParams(search); next.set('case', id); setSearch(next); setClosed(null); }, deepLink: true, layout: 'select', ariaLabel: es ? 'Escenario de misión' : 'Mission scenario' }}
    source="synthetic"
    controls={{ closed_edges: [...closedEdges].sort(), method, world_step: worldStep }}
    railLabel={{ en: 'Scenario controls', es: 'Controles del escenario' }}
    railWidth={300}
    noteFit
    focus
    groups={[
      { id: 'route', label: { en: 'Drift graph and routes', es: 'Galería y rutas' }, lane: 'live', provenance: 'synthetic', content: <MissionGraph mission={displayedMission} assignments={result.assignments} es={es}/> },
      { id: 'assignment', label: { en: 'Task assignment', es: 'Asignación de tareas' }, lane: 'live', provenance: 'synthetic', content: <AssignmentView assignments={result.assignments} unassigned={result.unassigned} es={es}/> },
      { id: 'world', label: { en: 'World replay', es: 'Reproducción del mundo' }, lane: 'live', provenance: 'synthetic', content: <WorldView step={worldStep} es={es}/> },
    ]}
    rail={<>
      <a download={`${caseId}-request.json`} href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(recourseRequest, null, 2))}`}>
        {es ? 'Descargar solicitud actual' : 'Download current request'}
      </a>
      <fieldset data-control="world-replay"><legend>{es ? 'Secuencia de eventos del ejemplo' : 'Example event sequence'}</legend>
        <input type="range" min={0} max={worldResult.history.length} value={worldStep}
          aria-label={es ? 'Paso de reproducción' : 'Replay step'} onChange={(e) => setWorldStep(Number(e.target.value))}/>
        <output>{worldStep} / {worldResult.history.length}</output>
        <p>{es ? 'Secuencia fija independiente del escenario seleccionado.' : 'Fixed sequence independent of the selected mission.'}</p>
      </fieldset>
      <p>{es ? `Límite de misión: ${data.time_limit_s} s. Batería por robot: ${data.robots.map((r) => `${r.id}: ${r.battery_wh} Wh`).join(', ')}.` : `Mission limit: ${data.time_limit_s} s. Battery by robot: ${data.robots.map((r) => `${r.id}: ${r.battery_wh} Wh`).join(', ')}.`}</p>
      <fieldset data-control="method-selection"><legend>{es ? 'Método de asignación' : 'Assignment method'}</legend><button type="button" aria-pressed={method === 'greedy'} onClick={() => setMethod('greedy')}>{es ? 'Prioridad voraz' : 'Priority greedy'}</button><button type="button" aria-pressed={method === 'auction'} onClick={() => setMethod('auction')}>{es ? 'Subasta secuencial' : 'Sequential auction'}</button><button type="button" aria-pressed={method === 'recourse'} onClick={() => setMethod('recourse')}>{es ? 'Recourse robusto' : 'Budgeted recourse'}</button><p>{method === 'recourse' ? (es ? `Compromiso común en ${recourse.uncertainty_scenarios} escenarios sintéticos; prioridad cubierta de peor caso: ${formatNumber(recourse.worst_case.covered_priority, lang, { decimals: 0 })}.` : `Common commitment across ${recourse.uncertainty_scenarios} synthetic scenarios; worst-case covered priority: ${formatNumber(recourse.worst_case.covered_priority, lang, { decimals: 0 })}.`) : (es ? 'La subasta es una adaptación en grafo para investigación. No implementa la pila desplegada de robots.' : 'The auction is a graph research adaptation. It does not implement the deployed robot stack.')}</p></fieldset>
      <fieldset data-control="closure-toggles"><legend>{es ? 'Ensayo de cierre' : 'Closure rehearsal'}</legend>{request.mission.edges.map((edge) => <button key={edge.id} type="button" aria-pressed={closedEdges.includes(edge.id)} className="edge-toggle" onClick={() => setClosed((old) => { const current = old ?? baseClosed; return current.includes(edge.id) ? current.filter((id) => id !== edge.id) : [...current, edge.id]; })}>{edge.from} ↔ {edge.to} · {formatNumber(edge.length_m, lang, { decimals: 0 })} m · {closedEdges.includes(edge.id) ? (es ? 'cerrado' : 'closed') : (es ? 'abierto' : 'open')}</button>)}</fieldset>
      {method === 'recourse' && <fieldset><legend>{es ? 'Escenario de incertidumbre' : 'Uncertainty scenario'}</legend>
        <select value={recourse.scenario_results.some(row => row.scenario_id === scenarioId) ? scenarioId : 'worst'}
          onChange={event => setScenarioId(event.target.value)}>
          <option value="worst">{es ? 'Peor caso' : 'Worst case'}</option>
          {recourse.scenario_results.map(row => <option key={row.scenario_id} value={row.scenario_id}>{row.scenario_id}</option>)}
        </select>
        <p>{es ? 'Escala de batería' : 'Battery scale'}: {selectedScenario.battery_scale}</p>
      </fieldset>}
      <p>{es ? 'Tareas sin asignar' : 'Unassigned tasks'}: {result.unassigned.map(task => task.id).join(', ') || (es ? 'ninguna' : 'none')}</p>
      <p>{es ? 'Las tareas se ordenan por prioridad y se asignan mientras ruta, batería simplificada y tiempo lo permiten.' : 'Tasks are ordered by priority and assigned while route, simplified battery and time limits permit.'}</p>
    </>}
    context={{ label: { en: 'Scope and assumptions', es: 'Alcance y supuestos' }, content: <div><p>{es ? 'Este es un ejemplo de investigación con datos sintéticos. No mide gases, estabilidad del terreno ni rendimiento de vuelo.' : 'This is a research example with synthetic data. It does not measure gases, ground stability or flight performance.'}</p><p>{es ? 'La salida no certifica condiciones seguras ni autoriza el reingreso. Esas decisiones corresponden al personal autorizado de la faena.' : 'The output does not certify safe conditions or authorize re-entry. Those decisions belong to authorized mine personnel.'}</p></div>}}
    ariaLabel={{ en: 'Synthetic mine mission planning', es: 'Planificación sintética de misiones mineras' }}
  />;
}
