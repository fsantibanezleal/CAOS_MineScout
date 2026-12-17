import { type Assignment, type Input, type Task, type Robot, plan } from './planner';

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
  const tasks = [...mission.tasks].sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  const robots = [...mission.robots].sort((a, b) => a.id.localeCompare(b.id));
  const activeEdges = mission.edges.map((edge) => ({ ...edge, closed: Boolean(edge.closed) || scenario.closed_edge_ids.includes(edge.id) }));
  const state = new Map(robots.map((robot) => [robot.id, { node: robot.node, elapsed: 0, energy: 0, task_ids: [] as string[], edge_ids: [] as string[] }]));
  if (protectedTask && protectedRobot) {
    const initial = plan({ ...mission, edges: activeEdges, tasks: [protectedTask], robots: [{ ...protectedRobot, battery_wh: protectedRobot.battery_wh * scenario.battery_scale }] });
    const assignment = initial.assignments[0];
    if (initial.unassigned.length) return null;
    state.set(protectedRobot.id, { node: protectedTask.node, elapsed: assignment.elapsed_s, energy: assignment.estimated_energy_wh, task_ids: [protectedTask.id], edge_ids: assignment.edge_ids });
  }
  const pending = protectedTask ? tasks.filter((task) => task.id !== protectedTask.id) : tasks;
  type State = { node: string; elapsed: number; energy: number; task_ids: string[]; edge_ids: string[] };
  let best: { score: [number, number, number, string]; states: Map<string, State> } | null = null;
  const visit = (index: number) => {
    if (index === pending.length) {
      const covered = [...state.values()].flatMap((row) => row.task_ids).reduce((sum, id) => sum + (tasks.find((task) => task.id === id)?.priority ?? 0), 0);
      const time = [...state.values()].reduce((sum, row) => sum + row.elapsed, 0);
      const energy = [...state.values()].reduce((sum, row) => sum + row.energy, 0);
      const stable = JSON.stringify([...state.entries()].map(([id, row]) => [id, row.task_ids]));
      const score: [number, number, number, string] = [-covered, time, energy, stable];
      if (!best || compare(score, best.score) < 0) best = { score, states: new Map([...state].map(([id, row]) => [id, { ...row, task_ids: [...row.task_ids], edge_ids: [...row.edge_ids] }])) };
      return;
    }
    const task = pending[index];
    for (const robot of robots) {
      const current = state.get(robot.id)!;
      const one = plan({ ...mission, edges: activeEdges, tasks: [task], robots: [{ ...robot, node: current.node, battery_wh: robot.battery_wh * scenario.battery_scale }] });
      const assignment = one.assignments[0];
      const usedBefore = current.energy;
      const elapsedBefore = current.elapsed;
      if (one.unassigned.length || usedBefore + assignment.estimated_energy_wh > robot.battery_wh * scenario.battery_scale * (1 - robot.reserve_fraction) || elapsedBefore + assignment.elapsed_s > mission.time_limit_s) continue;
      const old = { ...current, task_ids: [...current.task_ids], edge_ids: [...current.edge_ids] };
      state.set(robot.id, { node: task.node, elapsed: current.elapsed + assignment.elapsed_s, energy: current.energy + assignment.estimated_energy_wh, task_ids: [...current.task_ids, task.id], edge_ids: [...current.edge_ids, ...assignment.edge_ids] });
      visit(index + 1);
      state.set(robot.id, old);
    }
    visit(index + 1);
  };
  visit(0);
  if (!best) return null;
  const assignments = robots.map((robot) => { const row = best!.states.get(robot.id)!; return { robot_id: robot.id, task_ids: row.task_ids, edge_ids: row.edge_ids, estimated_energy_wh: row.energy, elapsed_s: row.elapsed }; });
  const assigned = new Set(assignments.flatMap((assignment) => assignment.task_ids));
  const covered = tasks.filter((task) => assigned.has(task.id)).reduce((sum, task) => sum + task.priority, 0);
  return { ...scenario, assignments, unassigned_task_ids: tasks.filter((task) => !assigned.has(task.id)).map((task) => task.id).sort(), covered_priority: covered, total_time_s: assignments.reduce((sum, item) => sum + item.elapsed_s, 0), total_energy_wh: assignments.reduce((sum, item) => sum + item.estimated_energy_wh, 0) };
}

function compare(a: [number, number, number, string], b: [number, number, number, string]): number {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return Number(a[i]) - Number(b[i]);
  return a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : 0;
}

export function planRecourse(request: RecourseRequest): RecourseResult {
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

