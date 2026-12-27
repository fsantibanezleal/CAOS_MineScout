import { Callout, Equation, Figure } from '@fasl-work/caos-app-shell';
import { P, useT } from '../content/bi';

type Pair = [string, string];
type Topic = { paragraphs: Pair[]; equations: [string, Pair][]; steps?: Pair[]; limit?: Pair };

const topics: Record<number, Topic> = {
  2: {
    paragraphs: [
      ['The bid denominator combines incremental elapsed time and a scaled weighted route cost. The coefficient has a fixed numerical value in the implementation and is a preference parameter. It is not inferred from a mine or calibrated against an operating fleet. Changing the units without changing that coefficient would change the ranking.', 'El denominador de la oferta combina tiempo incremental y costo ponderado de ruta. El coeficiente tiene un valor numérico fijo en la implementación y representa una preferencia. No se infiere de una mina ni se calibra con una flota. Cambiar las unidades sin ajustar el coeficiente cambiaría el orden.'],
      ['The auction commits only the winning task in each round. A robot that wins changes its position and remaining budget, so its next bid must use the new state. Reusing the first round bids would violate the sequential decision rule and could assign an infeasible task.', 'La subasta confirma sólo la tarea ganadora en cada ronda. Un robot ganador cambia de posición y presupuesto restante, por lo que su próxima oferta usa el estado nuevo. Reutilizar las ofertas iniciales violaría la regla secuencial y podría asignar una tarea inviable.']
    ],
    equations: [['t_i^{k+1}=t_i^k+d_{ij}/v_i+\\tau_j', ['Time update after a winning task with distance d, speed v and service duration τ.', 'Actualización de tiempo con distancia d, velocidad v y duración de servicio τ.']]]
  },
  3: {
    paragraphs: [
      ['A node is an identifier rather than a surveyed coordinate. An edge connects two nodes and carries a length, a closure flag and a dimensionless preference weight. The same identifiers must appear in task and robot records. The validator rejects broken references before any route is selected.', 'Un nodo es un identificador y no una coordenada topográfica. Un tramo conecta dos nodos y lleva longitud, indicador de cierre y peso de preferencia adimensional. Los identificadores deben aparecer en tareas y robots. El validador rechaza referencias rotas antes de seleccionar rutas.'],
      ['A feasible allocation is a collection of robot routes with no task assigned twice. The energy constraint uses each robot capacity after subtracting its declared reserve. The time limit applies separately to each robot route. These assumptions allow independent route arithmetic and make no statement about collisions or communication.', 'Una asignación factible reúne rutas sin tareas asignadas dos veces. La restricción energética usa la capacidad tras descontar la reserva declarada. El límite de tiempo se aplica por ruta de robot. Estos supuestos permiten aritmética independiente y no describen colisiones ni comunicaciones.']
    ],
    equations: [
      ['P=\\sum_{j\\in A}p_j', ['Covered priority P sums the declared priorities of assigned tasks A.', 'La prioridad cubierta P suma las prioridades declaradas de tareas asignadas A.']],
      ['E_i=q_i\\sum_{e\\in R_i}d_e', ['Estimated energy E for robot i is distance along its route R multiplied by its energy coefficient q.', 'La energía estimada E del robot i es distancia de su ruta R por su coeficiente energético q.']]
    ],
    steps: [['Input', 'Entrada'], ['Validate', 'Validar'], ['Allocate', 'Asignar']],
    limit: ['The model treats hazard weights as preferences. A closed edge is forbidden, and an open edge carries no safety clearance.', 'Los pesos de peligro son preferencias. Un tramo cerrado está prohibido y uno abierto no implica autorización de seguridad.']
  },
  4: {
    paragraphs: [
      ['A scenario combines a subset of the declared uncertain edges with one battery scale. The event budget counts each additional closure and counts a battery reduction as one event. Edges already closed in the input remain closed in every scenario and are excluded from the uncertain list.', 'Un escenario combina un subconjunto de tramos inciertos con una escala de batería. El presupuesto cuenta cada cierre adicional y una reducción de batería como un evento. Los tramos cerrados en la entrada permanecen cerrados en todos los escenarios y se excluyen de la lista incierta.'],
      ['Enumeration is deterministic and includes the base scenario. A larger budget can admit combinations that disconnect a task or make a robot infeasible. The solver evaluates each admitted scenario under the same graph and task definitions, which keeps differences attributable to the declared changes.', 'La enumeración es determinista e incluye el escenario base. Un presupuesto mayor admite combinaciones que desconectan tareas o vuelven inviable un robot. El solver evalúa cada escenario admitido con las mismas definiciones de grafo y tareas para atribuir diferencias a los cambios declarados.'],
      ['The sensitivity study reuses the same generated missions at budgets zero, one and two. It measures the change in worst covered priority as the scenario set grows. This is an exploratory comparison on reused synthetic missions and cannot estimate the frequency of closures at a mine.', 'El estudio de sensibilidad reutiliza las mismas misiones generadas con presupuestos cero, uno y dos. Mide el cambio en prioridad de peor caso al crecer el conjunto. Es una comparación exploratoria sobre misiones sintéticas reutilizadas y no estima frecuencias de cierre en una mina.']
    ],
    equations: [['B_s=b_s B', ['Scenario capacity equals nominal battery capacity B multiplied by scenario scale b.', 'La capacidad del escenario es la capacidad nominal B multiplicada por la escala b.']]],
    steps: [['Base graph', 'Grafo base'], ['Add events', 'Añadir eventos'], ['Finite set', 'Conjunto finito']],
    limit: ['The event budget limits enumeration. It is not a probability distribution and does not establish how often an event occurs.', 'El presupuesto limita la enumeración. No es una distribución de probabilidad ni establece la frecuencia de eventos.']
  },
  5: {
    paragraphs: [
      ['The common commitment is one task and robot pair, placed first on that robot route. A candidate is rejected if that first task cannot be reached within resources in any admitted scenario. The procedure also considers the empty commitment, which leaves all assignments to the scenario stage.', 'El compromiso común es una pareja de tarea y robot ubicada primero en la ruta del robot. Se rechaza si esa tarea inicial no es alcanzable con los recursos en algún escenario. El procedimiento también considera el compromiso vacío, que deja todas las asignaciones a la etapa de escenario.'],
      ['For a fixed commitment and scenario, the solver enumerates feasible task orders and subsets for each robot. It combines only disjoint task subsets so no task is duplicated. Exactness applies to the deterministic weighted shortest path for each leg and the independent resource model used by the implementation.', 'Para un compromiso y escenario fijos se enumeran órdenes y subconjuntos factibles por robot. Sólo se combinan subconjuntos disjuntos para evitar duplicaciones. La exactitud se limita a la ruta mínima ponderada determinista por tramo y al modelo de recursos independientes implementado.'],
      ['The worst coverage, worst time and worst energy may occur in different scenarios. The lexicographic comparison first considers coverage, then time and finally energy, with stable identifier ties. A smaller time can reflect fewer assigned tasks, so the components must be read together.', 'La cobertura, el tiempo y la energía de peor caso pueden ocurrir en escenarios distintos. La comparación lexicográfica considera primero cobertura, luego tiempo y energía, con empates estables por identificador. Un tiempo menor puede reflejar menos tareas asignadas, por lo que se deben leer juntos los componentes.']
    ],
    equations: [['P_{\\min}(x)=\\min_{s\\in\\mathcal U}P(x,s)', ['Worst covered priority for commitment x across the finite scenario set U.', 'Prioridad cubierta mínima para el compromiso x sobre el conjunto finito U.']]],
    steps: [['Commit', 'Comprometer'], ['Solve scenarios', 'Resolver escenarios'], ['Compare worst', 'Comparar peor caso']],
    limit: ['The exact search is bounded to small instances. It does not optimize continuous flight trajectories or provide a safety guarantee.', 'La búsqueda exacta se limita a instancias pequeñas. No optimiza trayectorias continuas ni ofrece garantías de seguridad.']
  },
  6: {
    paragraphs: [
      ['The registered comparison fixes twenty four generated missions and compares methods on identical scenario sets. Each mission contains two robots and three tasks. The primary outcome is the minimum covered priority across scenarios, so the mission is the unit of comparison and resampling.', 'La comparación registrada fija veinticuatro misiones generadas y compara métodos sobre escenarios idénticos. Cada misión contiene dos robots y tres tareas. El resultado principal es la prioridad cubierta mínima entre escenarios, por lo que la misión es la unidad de comparación y remuestreo.'],
      ['The observed paired mean differences were about 0.208 priority units against greedy and 0.125 against auction. Both bootstrap intervals included zero. Most missions tied, so these measurements do not establish a general advantage. The recorded results also retain the earlier restricted search and its negative findings.', 'Las diferencias medias pareadas fueron aproximadamente 0,208 unidades frente al método voraz y 0,125 frente a subasta. Ambos intervalos bootstrap incluyeron cero. La mayoría de misiones empató, así que no se establece ventaja general. Los registros conservan la búsqueda restringida anterior y sus resultados negativos.'],
      ['An improved experiment should compare protected and empty commitments under equal exact search and information. Independent field evaluation would need sourced access changes, measured robot resources and a defined site population. No such operational dataset has been used in these synthetic experiments.', 'Un experimento mejorado debería comparar compromisos protegidos y vacíos con igual búsqueda exacta e información. Una evaluación independiente de terreno requeriría cambios de acceso documentados, recursos medidos y una población de sitios definida. Estos experimentos sintéticos no han usado datos operacionales.']
    ],
    equations: [
      ['\\Delta_i=P^{\\mathrm{recourse}}_{\\min,i}-P^{\\mathrm{baseline}}_{\\min,i}', ['Paired difference in worst covered priority for mission i.', 'Diferencia pareada en prioridad mínima cubierta para la misión i.']],
      ['\\bar\\Delta=\\frac{1}{n}\\sum_{i=1}^{n}\\Delta_i', ['Mean paired difference across n missions; bootstrap resampling operates on missions.', 'Diferencia media sobre n misiones. El remuestreo bootstrap opera sobre misiones.']]
    ],
    steps: [['Pair missions', 'Parear misiones'], ['Resample', 'Remuestrear'], ['Report interval', 'Informar intervalo']],
    limit: ['A bootstrap interval on synthetic missions describes this generator and sample. It does not establish field efficacy or novelty.', 'Un intervalo bootstrap sobre misiones sintéticas describe este generador y muestra. No demuestra eficacia en terreno ni novedad.']
  }
};

export function MethodSupplement({ topic }: { topic: number }) {
  const t = useT();
  const data = topics[topic];
  if (!data) return null;
  return <>
    {data.paragraphs.map(([en, es]) => <P key={en} en={en} es={es}/>)}
    {data.equations.map(([tex, [en, es]]) => <Equation key={tex} tex={tex} caption={t(en, es)}/>)}
    {data.steps && <Figure caption={t('Decision sequence for this topic, showing the input, processing step and resulting evidence.', 'Secuencia del tema con entrada, paso de procesamiento y evidencia resultante.')}>
      <svg className="fig-svg" viewBox="0 0 660 110" role="img" aria-label={t('Decision sequence', 'Secuencia de decisión')}>
        {data.steps.map(([en, es], i) => <g key={en}>
          <rect x={8 + 220 * i} y="22" width="200" height="62" rx="8" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="2"/>
          <text x={108 + 220 * i} y="59" textAnchor="middle" fill="var(--color-fg)" fontSize="16">{t(en, es)}</text>
        </g>)}
        <path d="M208 53H227 M428 53H447" stroke="var(--color-fg-subtle)" strokeWidth="3"/>
      </svg>
    </Figure>}
    {data.limit && <Callout variant="honest" title={t('Interpretation limit', 'Límite de interpretación')}><P en={data.limit[0]} es={data.limit[1]}/></Callout>}
  </>;
}
