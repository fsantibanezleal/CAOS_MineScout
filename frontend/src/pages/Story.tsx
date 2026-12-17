import { LinkedViewProvider, SceneCallouts, StoryFrame, useLinkedCursor, useLinkedItem, useShellLang, type StoryStep } from '@fasl-work/caos-app-shell';
import { useNavigate, useParams, useSearchParams } from 'react-router';

const data = [
  { id: 'context', en: ['After the blast', '3 nodes define the synthetic route'], es: ['Después de la tronadura', '3 nodos definen la ruta sintética'] },
  { id: 'phase', en: ['Plan the checks', '1 task fits the open route'], es: ['Planificar las revisiones', '1 tarea cabe en la ruta abierta'] },
  { id: 'decision', en: ['Rehearse a closure', '1 closed edge strands the task'], es: ['Ensayar un cierre', '1 tramo cerrado deja la tarea aislada'] },
  { id: 'method', en: ['Review the evidence', '0 field measurements support this model'], es: ['Revisar la evidencia', '0 mediciones de campo respaldan este modelo'] },
] as const;

function StoryEvidence({ step, title }: { step: string; title: readonly [string, string] }) {
  const lang = useShellLang(); const es = lang === 'es'; const cursor = useLinkedCursor();
  const names = ['Entrada', 'Cruce', 'Frente'];
  const callouts = [
    { id: 'nodes', eyebrow: { en: 'Graph', es: 'Grafo' }, value: '3', unit: { en: 'nodes', es: 'nodos' }, state: 'normal' as const, anchor: { x: .12, y: .68 }, source: { en: 'Declared synthetic fixture', es: 'Fixture sintético declarado' } },
    { id: 'edges', eyebrow: { en: 'Route', es: 'Ruta' }, value: step === 'decision' ? '1' : '2', unit: { en: 'open edges', es: 'tramos abiertos' }, state: step === 'decision' ? 'warning' as const : 'normal' as const, anchor: { x: .5, y: .68 }, source: { en: 'Scenario graph', es: 'Grafo del escenario' } },
    { id: 'tasks', eyebrow: { en: 'Work', es: 'Trabajo' }, value: step === 'decision' ? '0' : '1', unit: { en: 'assigned tasks', es: 'tareas asignadas' }, state: step === 'decision' ? 'alarm' as const : 'normal' as const, anchor: { x: .88, y: .68 }, source: { en: 'Planner result for the synthetic fixture', es: 'Resultado del planificador para el fixture sintético' } },
  ];
  const points = [70, 300, 530];
  return <div className="minescout-workbench" data-instrument="">
    <h1>{title[1]}</h1>
    <div className="story-stage" data-story-stage="">
      <SceneCallouts items={callouts} placement="header" />
      <svg viewBox="0 0 600 180" role="img" aria-label={title[1]}>
        <path d={step === 'decision' ? 'M70 105H260 M340 105H530' : 'M70 105H530'} stroke="var(--color-fg-faint)" strokeWidth="12" />
        {points.map((x, i) => <Node key={i} id={`node-${i}`} x={x} name={es ? names[i] : ['Entry', 'Junction', 'Face'][i]} selectedIndex={cursor.cursor ?? 0} index={i} />)}
        <circle cx={points[Math.min(2, cursor.cursor ?? 0)]} cy="105" r="7" fill="var(--color-accent)" pointerEvents="none" {...cursor.markerProps} />
      </svg>
    </div>
    <label className="story-scrub">{es ? 'Recorrer la ruta' : 'Scrub the route'} <input type="range" min="0" max="2" step="1" aria-label={es ? 'Punto de la ruta' : 'Route point'} {...cursor.inputProps} /></label>
     <p>{es ? 'Ejemplo completamente sintético. Las decisiones de reingreso corresponden al personal autorizado de la faena; el planificador no autoriza el ingreso.' : 'Fully synthetic example. Re-entry decisions belong to authorized mine personnel; the planner does not authorize entry.'}</p>
  </div>;
}
function Node({ id, x, name, index, selectedIndex }: { id: string; x: number; name: string; index: number; selectedIndex: number }) {
  const link = useLinkedItem(id, 'scene');
  return <>
    <circle role="button" tabIndex={0} aria-label={name} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') link.onClick(); }} cx={x} cy="105" r="30" fill="var(--color-surface)" stroke={selectedIndex === index ? 'var(--color-accent)' : 'var(--color-fg-subtle)'} strokeWidth={selectedIndex === index ? 5 : 2} {...link} />
    <text x={x} y="110" textAnchor="middle" fill="var(--color-fg)" pointerEvents="none">{index + 1}</text>
  </>;
}
function StoryPanel({ step, title }: { step: string; title: readonly [string, string] }) {
  const lang = useShellLang(); const es = lang === 'es';
  return <section><h2>{title[0]}</h2><p>{title[1]}</p><ul>{['node-0', 'node-1', 'node-2'].map((id, i) => <PanelItem key={id} id={id} label={`${es ? ['Entrada', 'Cruce', 'Frente'][i] : ['Entry', 'Junction', 'Face'][i]} · ${i === 0 ? (es ? 'acceso' : 'access') : i === 1 ? (es ? 'nodo de ruta' : 'route junction') : (es ? 'tarea de inspección' : 'inspection task')}`} />)}</ul>
    <p>{step === 'decision' ? (es ? 'El cierre elimina la conectividad; la tarea permanece visible como no asignada.' : 'The closure removes connectivity; the task remains visible as unassigned.') : (es ? 'La asignación es una salida del ejemplo determinista, no una recomendación operativa.' : 'The assignment is an output of the deterministic example, not an operational recommendation.')}</p></section>;
}
function PanelItem({ id, label }: { id: string; label: string }) { return <li><button type="button" {...useLinkedItem(id, 'panel')}>{label}</button></li>; }

export function Story() {
  const { step = 'context' } = useParams(); const [query] = useSearchParams(); const navigate = useNavigate(); const lang = useShellLang(); const es = lang === 'es';
  const from = query.get('from'); const exit = from?.startsWith('/app') && !from.startsWith('//') && !from.includes('\\') ? from : '/app?case=open-drift';
  const steps: StoryStep[] = data.map((item, i) => { const title = es ? item.es : item.en;
    return { id: item.id, number: i + 1, verb: { en: item.en[0], es: item.es[0] }, headline: { en: item.en[1], es: item.es[1] }, summary: { en: item.en[1], es: item.es[1] }, href: `/story/${item.id}`, accent: (i + 1) as 1 | 2 | 3 | 4,
      stage: <StoryEvidence step={item.id} title={title} />, panel: <StoryPanel step={item.id} title={title} /> }; });
  return <LinkedViewProvider><StoryFrame className="minescout-story" steps={steps} activeId={steps.some((x) => x.id === step) ? step : 'context'} onStepChange={(next) => navigate(`/story/${next}${location.search}`)} onExit={() => navigate(exit)} /></LinkedViewProvider>;
}
