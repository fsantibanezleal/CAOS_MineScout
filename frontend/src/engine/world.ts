import { validateInput, type Input } from './planner';

export type WorldAction =
  | { kind: 'observe_closure'; edge_id: string; closed: boolean }
  | { kind: 'move'; robot_id: string; edge_id: string }
  | { kind: 'inspect'; robot_id: string; task_id: string };
export type WorldRequest = { schema: 'minescout.world-request/v1'; mission: Input; actions: WorldAction[] };
type RobotState = { node: string; elapsed_s: number; energy_wh: number };
type Frame = { event_index: number; robots: Record<string, RobotState>; completed_task_ids: string[]; closed_edge_ids: string[] };
export type WorldResult = {
  schema: 'minescout.world-result/v1'; synthetic_only: true; safety_clearance: null;
  robots: Record<string, RobotState>; completed_task_ids: string[]; history: Frame[];
};

export function simulate(request: WorldRequest): WorldResult {
  if (!request || request.schema !== 'minescout.world-request/v1') throw new Error('invalid world request schema');
  validateInput(request.mission);
  if (!Array.isArray(request.actions) || request.actions.length > 5000) throw new Error('invalid action list');
  const mission = request.mission;
  const edges = new Map(mission.edges.map((e) => [e.id, { ...e }]));
  const robots = new Map(mission.robots.map((r) => [r.id, r]));
  const tasks = new Map(mission.tasks.map((t) => [t.id, t]));
  const state: Record<string, RobotState> = Object.fromEntries(
    mission.robots.map((r) => [r.id, { node: r.node, elapsed_s: 0, energy_wh: 0 }]),
  );
  const completed = new Set<string>();
  const history: Frame[] = [];
  const snapshot = () => Object.fromEntries(Object.entries(state).map(([id, value]) => [id, { ...value }]));
  request.actions.forEach((action, event_index) => {
    if (action.kind === 'observe_closure') {
      const edge = edges.get(action.edge_id);
      if (!edge || typeof action.closed !== 'boolean') throw new Error(`action ${event_index}: invalid closure`);
      edge.closed = action.closed;
    } else if (action.kind === 'move' || action.kind === 'inspect') {
      const robot = robots.get(action.robot_id);
      const current = state[action.robot_id];
      if (!robot || !current) throw new Error(`action ${event_index}: unknown robot`);
      let node = current.node, elapsed = current.elapsed_s, energy = current.energy_wh;
      if (action.kind === 'move') {
        const edge = edges.get(action.edge_id);
        if (!edge || edge.closed || (node !== edge.from && node !== edge.to)) {
          throw new Error(`action ${event_index}: edge closed or not incident`);
        }
        node = node === edge.from ? edge.to : edge.from;
        elapsed += edge.length_m / robot.speed_mps;
        energy += edge.length_m * robot.wh_per_m;
      } else {
        const task = tasks.get(action.task_id);
        if (!task || completed.has(task.id) || node !== task.node) throw new Error(`action ${event_index}: invalid inspection`);
        elapsed += task.duration_s;
      }
      if (elapsed > mission.time_limit_s || energy > robot.battery_wh * (1 - robot.reserve_fraction)) {
        throw new Error(`action ${event_index}: resource limit exceeded`);
      }
      state[action.robot_id] = { node, elapsed_s: elapsed, energy_wh: energy };
      if (action.kind === 'inspect') completed.add(action.task_id);
    } else {
      throw new Error(`action ${event_index}: unknown kind`);
    }
    history.push({ event_index, robots: snapshot(), completed_task_ids: [...completed].sort(),
      closed_edge_ids: [...edges.values()].filter((e) => e.closed).map((e) => e.id).sort() });
  });
  return { schema: 'minescout.world-result/v1', synthetic_only: true, safety_clearance: null,
    robots: snapshot(), completed_task_ids: [...completed].sort(), history };
}
