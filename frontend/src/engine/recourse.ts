import { type Assignment, type Input, type Task, type Robot, shortest, validateInput } from './planner';

export type RecourseRequest = {
  schema: 'minescout.recourse-request/v1'; mission: Input; uncertain_edge_ids: string[]; battery_scales: number[]; uncertainty_budget: number;
};
type Scenario = { scenario_id: string; closed_edge_ids: string[]; battery_scale: number };
type Outcome = Scenario & { assignments: Assignment[]; unassigned_task_ids: string[]; covered_priority: number; total_time_s: number; total_energy_wh: number };
export type RecourseResult = {
  protected_commitment: { task_id: string; robot_id: string } | null; uncertainty_budget: number; uncertainty_scenarios: number;
  worst_case: { covered_priority: number; uncovered_priority: number; total_time_s: number; total_energy_wh: number };
  scenario_results: Outcome[];
};

function scenarios(request: RecourseRequest): Scenario[] {
  const out: Scenario[] = [{ scenario_id: 'base', closed_edge_ids: [], battery_scale: 1 }];
  const edges = [...request.uncertain_edge_ids].sort();
  const scales = [...new Set(request.battery_scales.filter((x) => x < 1))].sort((a, b) => a - b);
  const choose = (start: number, remaining: number, selected: string[]) => {
    if (remaining === 0) { out.push({ scenario_id: `closed-${selected.join('-')}`, closed_edge_ids: [...selected], battery_scale: 1 }); return; }
    for (let i = start; i <= edges.length - remaining; i += 1) choose(i + 1, remaining - 1, [...selected, edges[i]]);
  };
  for (let count = 1; count <= Math.min(edges.length, request.uncertainty_budget); count += 1) choose(0, count, []);
  if (request.uncertainty_budget >= 1) for (const scale of scales) out.push({ scenario_id: `battery-${scale}`, closed_edge_ids: [], battery_scale: scale });
  for (const scale of scales) for (let count = 1; count <= Math.min(edges.length, request.uncertainty_budget - 1); count += 1) {
    const mixed = (start: number, remaining: number, selected: string[]) => {
      if (remaining === 0) { out.push({ scenario_id: `mixed-${selected.join('-')}-battery-${scale}`, closed_edge_ids: [...selected], battery_scale: scale }); return; }
      for (let i = start; i <= edges.length - remaining; i += 1) mixed(i + 1, remaining - 1, [...selected, edges[i]]);
    };
    mixed(0, count, []);
  }
  return out;
}

function solve(mission: Input, scenario: Scenario, protectedTask: Task | undefined, protectedRobot: Robot | undefined): Outcome | null {
  const tasks = [...mission.tasks].sort((a, b) => a.id.localeCompare(b.id));
  const robots = [...mission.robots].sort((a, b) => a.id.localeCompare(b.id));
  const edges = mission.edges.map((edge) => ({ ...edge, closed: Boolean(edge.closed) || scenario.closed_edge_ids.includes(edge.id) }));
  const paths = new Map<string, ReturnType<typeof shortest>>();
  const leg = (start: string, goal: string) => {
    const key = JSON.stringify([start, goal]);
    if (!paths.has(key)) paths.set(key, shortest(edges, start, goal));
    return paths.get(key)!;
  };
  const options: Map<number, Assignment>[] = [];
  const routeCompare = (a: Assignment, b: Assignment) => a.elapsed_s - b.elapsed_s || a.estimated_energy_wh - b.estimated_energy_wh ||
    (JSON.stringify(a.task_ids) < JSON.stringify(b.task_ids) ? -1 : JSON.stringify(a.task_ids) > JSON.stringify(b.task_ids) ? 1 : 0);
  for (const robot of robots) {
    const routes = new Map<number, Assignment>();
    const required = protectedRobot?.id === robot.id ? protectedTask?.id : undefined;
    const capacity = robot.battery_wh * scenario.battery_scale * (1 - robot.reserve_fraction);
    const extend = (mask: number, node: string, elapsed: number, energy: number, taskIds: string[], edgeIds: string[]) => {
      const row: Assignment = { robot_id: robot.id, task_ids: taskIds, edge_ids: edgeIds, elapsed_s: elapsed, estimated_energy_wh: energy };
      if ((!required || mask !== 0) && (!routes.has(mask) || routeCompare(row, routes.get(mask)!) < 0)) routes.set(mask, row);
      tasks.forEach((task, i) => {
        if ((mask & (1 << i)) || (protectedTask && task.id === protectedTask.id && !required) || (required && !mask && task.id !== required)) return;
        const route = leg(node, task.node);
        if (!route) return;
        const e = energy + route.length * robot.wh_per_m;
        const t = elapsed + route.length / robot.speed_mps + task.duration_s;
        if (e <= capacity && t <= mission.time_limit_s) extend(mask | (1 << i), task.node, t, e, [...taskIds, task.id], [...edgeIds, ...route.path.map((edge) => edge.id)]);
      });
    };
    extend(0, robot.node, 0, 0, [], []);
    if (!routes.size) return null;
    options.push(routes);
  }
  type Allocation = { time: number; energy: number; rows: Assignment[] };
  const key = (a: Allocation): [number, number, number, string] => [0, a.time, a.energy, JSON.stringify(a.rows.map((r) => r.task_ids))];
  let allocations = new Map<number, Allocation>([[0, { time: 0, energy: 0, rows: [] }]]);
  for (const routes of options) {
    const following = new Map<number, Allocation>();
    for (const [mask, previous] of allocations) for (const [other, row] of routes) {
      if (mask & other) continue;
      const union = mask | other;
      const candidate = { time: previous.time + row.elapsed_s, energy: previous.energy + row.estimated_energy_wh, rows: [...previous.rows, row] };
      const old = following.get(union);
      if (!old || compare(key(candidate), key(old)) < 0) following.set(union, candidate);
    }
    allocations = following;
  }
  let best: { score: [number, number, number, string]; allocation: Allocation; mask: number } | undefined;
  for (const [mask, allocation] of allocations) {
    const priority = tasks.reduce((sum, task, i) => sum + ((mask & (1 << i)) ? task.priority : 0), 0);
    const score = [-priority, allocation.time, allocation.energy, key(allocation)[3]] as [number, number, number, string];
    if (!best || compare(score, best.score) < 0) best = { score, allocation, mask };
  }
  if (!best) return null;
  const assigned = new Set(best.allocation.rows.flatMap((row) => row.task_ids));
  return { ...scenario, assignments: best.allocation.rows, unassigned_task_ids: tasks.filter((task) => !assigned.has(task.id)).map((task) => task.id).sort(),
    covered_priority: -best.score[0], total_time_s: best.allocation.time, total_energy_wh: best.allocation.energy };
}

function compare(a: [number, number, number, string], b: [number, number, number, string]): number {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return Number(a[i]) - Number(b[i]);
  return a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : 0;
}

export function planRecourse(request: RecourseRequest): RecourseResult {
  validateInput(request.mission);
  if (request.schema !== 'minescout.recourse-request/v1' || request.mission.tasks.length > 6 || request.mission.robots.length > 3 || request.uncertainty_budget < 0 || request.uncertainty_budget > 4) throw new Error('invalid bounded recourse request');
  if (request.uncertain_edge_ids.some((id) => !request.mission.edges.some((edge) => edge.id === id))) throw new Error('uncertain edge does not exist in mission');
  const cases = scenarios(request);
  const candidates: { task?: Task; robot?: Robot }[] = [{}];
  for (const task of [...request.mission.tasks].sort((a, b) => a.id.localeCompare(b.id))) for (const robot of [...request.mission.robots].sort((a, b) => a.id.localeCompare(b.id))) candidates.push({ task, robot });
  const totalPriority = request.mission.tasks.reduce((sum, task) => sum + task.priority, 0);
  const choices = candidates.flatMap((candidate) => {
    const outcomes: Outcome[] = [];
    for (const scenario of cases) {
      const outcome = solve(request.mission, scenario, candidate.task, candidate.robot);
      if (!outcome) return [];
      outcomes.push(outcome);
    }
    const covered = Math.min(...outcomes.map((outcome) => outcome.covered_priority));
    const time = Math.max(...outcomes.map((outcome) => outcome.total_time_s));
    const energy = Math.max(...outcomes.map((outcome) => outcome.total_energy_wh));
    const taskId = candidate.task?.id ?? '~'; const robotId = candidate.robot?.id ?? '~';
    return [{ score: [-covered, time, energy, `${taskId}\u0000${robotId}`] as [number, number, number, string], candidate, outcomes }];
  });
  choices.sort((a, b) => compare(a.score, b.score));
  if (cases.length > 128) throw new Error('uncertainty set exceeds the 128-scenario product limit');
  const chosen = choices[0];
  if (!chosen) throw new Error('no common commitment is feasible across uncertainty set');
  const worst = chosen.score;
  return { uncertainty_budget: request.uncertainty_budget, uncertainty_scenarios: cases.length, protected_commitment: chosen.candidate.task && chosen.candidate.robot ? { task_id: chosen.candidate.task.id, robot_id: chosen.candidate.robot.id } : null,
    worst_case: { covered_priority: -worst[0], uncovered_priority: totalPriority + worst[0], total_time_s: worst[1], total_energy_wh: worst[2] }, scenario_results: chosen.outcomes };
}

