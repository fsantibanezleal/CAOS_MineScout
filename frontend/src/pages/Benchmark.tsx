import { Callout, Cite, DocPage, DocSection, Equation } from '@fasl-work/caos-app-shell';
import cpu from '../../../docs/evidence/cpu-benchmark.json';
import study from '../../../docs/evidence/synthetic-study-v2.json';
import sensitivity from '../../../docs/evidence/synthetic-sensitivity.json';
import { P, useT } from '../content/bi';

export function Benchmark() {
  const t = useT();
  return <DocPage title={{ en: 'Benchmark', es: 'Evaluación' }}
    lede={t('The committed study compares three planners on the same twenty four synthetic missions. Inspect paired results, uncertainty and sensitivity before interpreting the measurements. No field performance, safety or superiority claim follows from these experiments on authored scenarios.', 'El estudio versionado compara tres planificadores en las mismas veinticuatro misiones sintéticas. Revisa resultados pareados, incertidumbre y sensibilidad antes de interpretar las mediciones. Estos experimentos sintéticos no demuestran rendimiento operacional en terreno, seguridad minera ni superioridad general de los métodos.')}
    floorWaivers={[
      { floor: 'results', reason: { en: 'No real held-out dataset exists. The synthetic results below are software experiments only.', es: 'No existe un conjunto real retenido. Los resultados sintéticos siguientes son solo experimentos de software.' } },
      { floor: 'comparison', reason: { en: 'No learned or classical method has been evaluated on shared real mine data.', es: 'No se han evaluado métodos aprendidos o clásicos sobre datos mineros reales compartidos.' } },
      { floor: 'robustness', reason: { en: 'Synthetic event budget sensitivity was measured. Field perturbations and communication failures remain untested.', es: 'Se midió sensibilidad al presupuesto de eventos sintéticos. Las perturbaciones de terreno y fallas de comunicación siguen sin probarse.' } },
      { floor: 'live', reason: { en: 'No validated real held-out data is available for a live inference panel.', es: 'No hay datos reales retenidos validados para un panel de inferencia en vivo.' } },
    ]}>
    <DocSection title={{ en: 'Measured results', es: 'Resultados medidos' }} area="results" noRefsReason={{ en: 'Results come from the committed synthetic study artifact and its registered protocol.', es: 'Los resultados provienen del artefacto sintético versionado y su protocolo registrado.' }}>
      <P en="The registered comparison fixes twenty four missions with two robots and three tasks each. The primary measure is the minimum covered priority across the finite scenario set. Each mission contributes one paired difference, and bootstrap resampling operates on whole missions." es="La comparación registrada fija veinticuatro misiones con dos robots y tres tareas cada una. La medida principal es la prioridad cubierta mínima entre escenarios. Cada misión aporta una diferencia pareada y el remuestreo bootstrap utiliza misiones completas."/>
      <Equation tex={String.raw`\Delta_i = P_{\min,i}^{\mathrm{recourse}} - P_{\min,i}^{\mathrm{baseline}}`} caption={t('Paired difference in worst covered priority for mission i.', 'Diferencia pareada en prioridad mínima cubierta para la misión i.')}/>
    </DocSection>
    <DocSection title={{ en: 'Comparison', es: 'Comparación' }} area="comparison" refs={['multi-agent-mining']}>
      <P en="All methods receive identical missions and scenario sets. The table reports the mean difference of budgeted recourse against each baseline with a percentile bootstrap interval. Both intervals include zero, so the study does not establish a general advantage or novelty." es="Todos los métodos reciben misiones y escenarios idénticos. La tabla muestra la diferencia media de reasignación frente a cada referencia con un intervalo bootstrap percentil. Ambos intervalos incluyen cero, por lo que el estudio no establece ventaja general ni novedad."/>
      <table><caption>{t('Paired synthetic study', 'Estudio sintético pareado')}</caption><thead><tr><th>{t('Baseline', 'Referencia')}</th><th>{t('Mean', 'Media')}</th><th>{t('95% interval', 'Intervalo 95%')}</th><th>{t('Wins / ties / losses', 'Victorias / empates / pérdidas')}</th></tr></thead>
        <tbody>{(['greedy', 'auction'] as const).map(name => {
          const row = study.comparisons[name];
          const fmt = (n: number) => n.toLocaleString(t('en', 'es'), { maximumFractionDigits: 3 });
          return <tr key={name}><th>{name === 'greedy' ? t('Priority greedy', 'Prioridad voraz') : t('Sequential auction', 'Subasta secuencial')}</th><td>{fmt(row.paired_mean)}</td><td>{row.bootstrap_95_percentile.map(fmt).join(' – ')}</td><td>{row.wins} / {row.ties} / {row.losses}</td></tr>;
        })}</tbody></table>
      <p><Cite id="multi-agent-mining"/></p>
    </DocSection>
    <DocSection title={{ en: 'Sensitivity', es: 'Sensibilidad' }} area="robustness" noRefsReason={{ en: 'The exploratory sensitivity analysis uses the same synthetic missions.', es: 'El análisis exploratorio reutiliza las mismas misiones sintéticas.' }}>
      <P en={`The exploratory sensitivity artifact contains ${sensitivity.missions.length} missions evaluated at event budgets zero, one and two. Increasing the budget expands the finite scenario set. These reused missions do not estimate the frequency of closures or battery reductions at an operating mine.`} es={`El artefacto exploratorio contiene ${sensitivity.missions.length} misiones evaluadas con presupuestos de cero, uno y dos eventos. Un presupuesto mayor amplía el conjunto finito de escenarios. Estas misiones reutilizadas no estiman la frecuencia de cierres ni reducciones de batería en una mina real.`}/>
    </DocSection>
    <DocSection title={{ en: 'Live performance boundary', es: 'Límite de rendimiento en vivo' }} area="live" noRefsReason={{ en: 'The committed CPU measurements cover only the stated synthetic workloads.', es: 'Las mediciones CPU versionadas cubren solo las cargas sintéticas declaradas.' }}>
      <P en="The CPU benchmark records local timings for declared synthetic workloads. Results depend on the machine and process state. No physical flight, field latency or mine-scale performance has been measured. Reproduce the workload before applying its timing to another device." es="El benchmark CPU registra tiempos locales para cargas sintéticas declaradas. Los resultados dependen del equipo y del proceso. No se ha medido vuelo físico, latencia de terreno ni rendimiento a escala minera. Reproduce la carga antes de aplicar sus tiempos a otro equipo."/>
      <table><caption>{t('Median planning time including validation, seconds', 'Tiempo mediano de planificación con validación, segundos')}</caption>
        <thead><tr><th>{t('Nodes / edges / robots / tasks', 'Nodos / tramos / robots / tareas')}</th><th>{t('Method', 'Método')}</th><th>{t('Seconds', 'Segundos')}</th></tr></thead>
        <tbody>{cpu.workloads.map(row => {
          const samples = row.samples.map(sample => sample.plan_including_validation_s).sort((a, b) => a - b);
          const median = (samples[Math.floor((samples.length - 1) / 2)] + samples[Math.floor(samples.length / 2)]) / 2;
          return <tr key={row.size.join('-') + row.method}><td>{row.size.join(' / ')}</td><td>{row.method === 'greedy' ? t('Priority greedy', 'Prioridad voraz') : t('Sequential auction', 'Subasta secuencial')}</td><td>{median.toLocaleString(t('en', 'es'), { maximumFractionDigits: 4 })}</td></tr>;
        })}</tbody>
      </table>
    </DocSection>
    <DocSection title={{ en: 'Evidence provenance', es: 'Procedencia de evidencia' }} area="provenance" noRefsReason={{ en: 'The repository contains the study protocol, results and reproduction scripts.', es: 'El repositorio contiene el protocolo, resultados y scripts de reproducción.' }}>
      <P en="The registered protocol and synthetic study are versioned with the source. A historical restricted search and its negative evidence are retained separately. The corrected search considers task orders under the same simplified route model. No surveyed mine geometry or robot telemetry is included." es="El protocolo registrado y el estudio sintético están versionados con el código. Una búsqueda restringida histórica y su evidencia negativa se conservan por separado. La búsqueda corregida considera órdenes de tareas bajo el mismo modelo simplificado. No se incluyen geometría minera medida ni telemetría de robots."/>
      <table><caption>{t('Evidence sources', 'Fuentes de evidencia')}</caption>
        <thead><tr><th>{t('Artifact', 'Artefacto')}</th><th>{t('Scope', 'Alcance')}</th></tr></thead>
        <tbody>
          <tr><td>synthetic-study-v2.json</td><td>{t('Paired synthetic comparisons', 'Comparaciones sintéticas pareadas')}</td></tr>
          <tr><td>synthetic-sensitivity.json</td><td>{t('Reused missions across event budgets', 'Misiones reutilizadas con distintos presupuestos')}</td></tr>
          <tr><td>cpu-benchmark.json</td><td>{t('Local synthetic CPU timing', 'Tiempos CPU locales con datos sintéticos')}</td></tr>
        </tbody>
      </table>
    </DocSection>
    <DocSection title={{ en: 'Interpretation limits', es: 'Límites de interpretación' }} area="caveat" refs={['post-blast-uav']}>
      <Callout variant="honest" title={t('No field validation', 'Sin validación en terreno')}><P en="Published UAV work demonstrates post-blast inspection in a specific setting. It does not validate this planner. Synthetic experiments cannot establish operational benefit or safe conditions. Mine personnel retain all safety and re-entry authority." es="Estudios de UAV demuestran inspección posterior a tronadura en un contexto específico. No validan este planificador. Los experimentos sintéticos no establecen beneficio operacional ni condiciones seguras. El personal minero conserva la autoridad de seguridad y reingreso."/></Callout>
      <p><Cite id="post-blast-uav"/></p>
    </DocSection>
  </DocPage>;
}
