import { useMemo, useState } from 'react';
import { CaseWorkbench, formatNumber, PlotCard, Stage, useShellLang, useWorkbenchState } from '@fasl-work/caos-app-shell';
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
  const rows = Object.entries(robots);
  return <PlotCard fill title={{ en: 'Ordered world replay', es: 'ReproducciÃ³n del mundo ordenado' }}
    lane="live" provenance="synthetic" dataKey={key}>
    <Stage label={{ en: 'Robot state after each event', es: 'Estado por evento' }}>{({ width, height }) =>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img"
        aria-label={es ? 'Estado de robots por evento' : 'Robot state by event'}>
        <text x={width * .06} y={height * .13} fill="var(--color-fg)" fontSize="18" fontWeight="600">
          {es ? 'Estado del mundo' : 'World state'} Â· {step} / {worldResult.history.length}
        </text>
        {rows.map(([id, r], i) => {
          const y = height * (.29 + .42 * i / Math.max(1, rows.length - 1));
          return <g key={id}>
            <text x={width * .06} y={y} fill="var(--color-fg)" fontSize="16">{id} Â· {r.node}</text>
            <text x={width * .94} y={y} textAnchor="end" fill="var(--color-fg-subtle)" fontSize="14">
              {formatNumber(r.elapsed_s, es ? 'es' : 'en', { decimals: 1 })} s Â· {formatNumber(r.energy_wh, es ? 'es' : 'en', { decimals: 1 })} Wh
            </text>
            <rect x={width * .06} y={y + 12} width={width * .88} height="12" rx="6" fill="var(--color-surface-2)"/>
            <rect x={width * .06} y={y + 12} width={width * .88 * Math.min(1, r.elapsed_s / worldRequest.mission.time_limit_s)} height="12" rx="6" fill="var(--color-accent)"/>
          </g>;
        })}
        <text x={width * .06} y={height * .85} fill="var(--color-fg)" fontSize="14">
          {es ? 'Tareas completadas' : 'Completed tasks'}: {frame?.completed_task_ids.join(', ') || (es ? 'ninguna' : 'none')}
        </text>
        <text x={width * .06} y={height * .92} fill="var(--color-fg-subtle)" fontSize="13">
          {es ? 'Tramos cerrados' : 'Closed passages'}: {frame?.closed_edge_ids.join(', ') || (es ? 'ninguno' : 'none')}
        </text>
      </svg>
    }</Stage>
  </PlotCard>;
}

function AssignmentView({ assignments, unassigned, es }: { assignments: Assignment[]; unassigned: { id: string }[]; es: boolean }) {
  const key = useWorkbenchState()?.stateKey;
  const count = assignments.reduce((sum, row) => sum + row.task_ids.length, 0);
  const maxTime = Math.max(1, ...assignments.map(row => row.elapsed_s));
  return <PlotCard fill title={{ en: 'Computed mission plan', es: 'Plan de misiÃ³n calculado' }}
    lane="live" provenance="synthetic" dataKey={key}>
    <Stage label={{ en: 'Robot assignment and time', es: 'AsignaciÃ³n y tiempo por robot' }}>{({ width, height }) =>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img"
        aria-label={es ? 'AsignaciÃ³n de tareas por robot' : 'Task assignments by robot'}>
        <text x={width * .06} y={height * .13} fill="var(--color-fg)" fontSize="18" fontWeight="600">
          {es ? 'Tareas asignadas' : 'Assigned tasks'}: {count}
        </text>
        {assignments.map((row, i) => {
          const y = height * (.27 + .43 * i / Math.max(1, assignments.length - 1));
          return <g key={row.robot_id}>
            <text x={width * .06} y={y} fill="var(--color-fg)" fontSize="16">{row.robot_id} Â· {row.task_ids.join(', ') || (es ? 'sin tareas' : 'no tasks')}</text>
            <text x={width * .94} y={y} textAnchor="end" fill="var(--color-fg-subtle)" fontSize="14">
              {formatNumber(row.elapsed_s, es ? 'es' : 'en', { decimals: 1 })} s
            </text>
            <rect x={width * .06} y={y + 12} width={width * .88} height="12" rx="6" fill="var(--color-surface-2)"/>
            <rect x={width * .06} y={y + 12} width={width * .88 * row.elapsed_s / maxTime} height="12" rx="6" fill="var(--color-accent)"/>
          </g>;
        })}
        <text x={width * .06} y={height * .88} fill="var(--color-fg-subtle)" fontSize="14">
          {es ? 'Sin asignar' : 'Unassigned'}: {unassigned.map(task => task.id).join(', ') || (es ? 'ninguna' : 'none')}
        </text>
      </svg>
    }</Stage>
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
    cases={{ cases: Object.entries(missions).map(([id, item]) => ({ id, name: item[lang], category: es ? 'SintÃ©tico' : 'Synthetic', kind: 'synthetic' as const })), selectedId: caseId, onSelect: (id) => { const next = new URLSearchParams(search); next.set('case', id); setSearch(next); setClosed(null); }, deepLink: true, layout: 'select', ariaLabel: es ? 'Escenario de misiÃ³n' : 'Mission scenario' }}
    source="synthetic"
    controls={{ closed_edges: [...closedEdges].sort(), method, world_step: worldStep }}
    railLabel={{ en: 'Scenario controls', es: 'Controles del escenario' }}
    railWidth={300}
    noteFit
    focus
    groups={[
      { id: 'route', label: { en: 'Drift graph and routes', es: 'GalerÃ­a y rutas' }, lane: 'live', provenance: 'synthetic', content: <MissionGraph mission={displayedMission} assignments={result.assignments} es={es}/> },
      { id: 'assignment', label: { en: 'Task assignment', es: 'AsignaciÃ³n de tareas' }, lane: 'live', provenance: 'synthetic', content: <AssignmentView assignments={result.assignments} unassigned={result.unassigned} es={es}/> },
      { id: 'world', label: { en: 'World replay', es: 'ReproducciÃ³n del mundo' }, lane: 'live', provenance: 'synthetic', content: <WorldView step={worldStep} es={es}/> },
    ]}

    rail={[
      { id: 'method', label: { en: 'Allocation', es: 'AsignaciÃ³n' }, content: <>
        <fieldset data-control="method-selection"><legend>{es ? 'MÃ©todo' : 'Method'}</legend>
          {(['greedy', 'auction', 'recourse'] as const).map(m => <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)}>
            {m === 'greedy' ? (es ? 'Prioridad voraz' : 'Priority greedy') : m === 'auction' ? (es ? 'Subasta secuencial' : 'Sequential auction') : (es ? 'ReasignaciÃ³n' : 'Budgeted recourse')}
          </button>)}
        </fieldset>
        {method === 'recourse' && <label>{es ? 'Escenario' : 'Uncertainty scenario'}
          <select value={recourse.scenario_results.some(row => row.scenario_id === scenarioId) ? scenarioId : 'worst'} onChange={event => setScenarioId(event.target.value)}>
            <option value="worst">{es ? 'Peor caso' : 'Worst case'}</option>
            {recourse.scenario_results.map(row => <option key={row.scenario_id} value={row.scenario_id}>{row.scenario_id}</option>)}
          </select>
        </label>}
        <p>{es ? 'Prioridad de peor caso' : 'Worst-case priority'}: {formatNumber(recourse.worst_case.covered_priority, lang, { decimals: 0 })}</p>
        <a download={caseId + '-request.json'} href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(recourseRequest, null, 2))}>{es ? 'Descargar solicitud' : 'Download request'}</a>
      </> },
      { id: 'closures', label: { en: 'Closures', es: 'Cierres' }, content: <>
        <fieldset data-control="closure-toggles"><legend>{es ? 'Tramos' : 'Passages'}</legend>
          {request.mission.edges.map(edge => <button key={edge.id} type="button" aria-pressed={closedEdges.includes(edge.id)}
            onClick={() => setClosed(old => { const current = old ?? baseClosed; return current.includes(edge.id) ? current.filter(id => id !== edge.id) : [...current, edge.id]; })}>
            {edge.id} Â· {formatNumber(edge.length_m, lang, { decimals: 0 })} m Â· {closedEdges.includes(edge.id) ? (es ? 'cerrado' : 'closed') : (es ? 'abierto' : 'open')}
          </button>)}
        </fieldset>
      </> },
      { id: 'replay', label: { en: 'Replay', es: 'Secuencia' }, content: <>
        <fieldset data-control="world-replay"><legend>{es ? 'Eventos del ejemplo fijo' : 'Fixed example events'}</legend>
          <input type="range" min={0} max={worldResult.history.length} value={worldStep} aria-label={es ? 'Paso de reproducciÃ³n' : 'Replay step'} onChange={e => setWorldStep(Number(e.target.value))}/>
          <output>{worldStep} / {worldResult.history.length}</output>
        </fieldset>
        <p>{es ? 'La secuencia es independiente del escenario seleccionado.' : 'This sequence is independent of the selected mission.'}</p>
      </> }
    ]}
    context={{ label: { en: 'Scope and assumptions', es: 'Alcance y supuestos' }, content: <div><p>{es ? 'Este es un ejemplo de investigaciÃ³n con datos sintÃ©ticos. No mide gases, estabilidad del terreno ni rendimiento de vuelo.' : 'This is a research example with synthetic data. It does not measure gases, ground stability or flight performance.'}</p><p>{es ? 'La salida no certifica condiciones seguras ni autoriza el reingreso. Esas decisiones corresponden al personal autorizado de la faena.' : 'The output does not certify safe conditions or authorize re-entry. Those decisions belong to authorized mine personnel.'}</p></div>}}
    ariaLabel={{ en: 'Synthetic mine mission planning', es: 'PlanificaciÃ³n sintÃ©tica de misiones mineras' }}
  />;
}
