export type Edge = { id: string; from: string; to: string; length_m: number; hazard_index: number; closed?: boolean };
export type Robot = { id: string; node: string; speed_mps: number; battery_wh: number; reserve_fraction: number; wh_per_m: number };
export type Task = { id: string; node: string; priority: number; duration_s: number };
export type Input = { schema: 'minescout.input/v2'; time_limit_s: number; nodes: { id: string }[]; edges: Edge[]; robots: Robot[]; tasks: Task[] };
export type Assignment = { robot_id: string; task_ids: string[]; edge_ids: string[]; estimated_energy_wh: number; elapsed_s: number };

export function validateInput(input: Input): void {
  if (!input || typeof input !== 'object' || input.schema !== 'minescout.input/v2') throw new Error('schema must be minescout.input/v2');
  if (!Number.isFinite(input.time_limit_s) || input.time_limit_s <= 0) throw new Error('time_limit_s must be finite and positive');
  const groups = [['nodes', input.nodes, 500], ['edges', input.edges, 2000], ['robots', input.robots, 20], ['tasks', input.tasks, 200]] as const;
  const ids = new Map<string, Set<string>>();
  for (const [name, rows, maximum] of groups) {
    if (!Array.isArray(rows)) throw new Error(`${name} must be an array`);
    if (rows.length > maximum) throw new Error(`${name} exceeds the ${maximum} item limit`);
    const values = rows.map((row) => row && typeof row === 'object' ? row.id : null);
    if (values.some((id) => typeof id !== 'string' || !id) || new Set(values).size !== values.length) throw new Error(`${name} IDs must be nonempty and unique`);
    ids.set(name, new Set(values as string[]));
  }
  const number = (value: unknown, field: string, minimum: number, maximum?: number, exclusive = false) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${field} must be finite numeric`);
    if (exclusive ? value <= minimum : value < minimum) throw new Error(`${field} below allowed minimum`);
    if (maximum !== undefined && value > maximum) throw new Error(`${field} above allowed maximum`);
  };
  for (const edge of input.edges) {
    number(edge.length_m, 'length_m', 0); number(edge.hazard_index, 'hazard_index', 0, 1);
    if (!ids.get('nodes')!.has(edge.from) || !ids.get('nodes')!.has(edge.to)) throw new Error('edge endpoint does not exist');
    if (edge.closed !== undefined && typeof edge.closed !== 'boolean') throw new Error('edge closed must be boolean');
  }
  for (const robot of input.robots) {
    if (!ids.get('nodes')!.has(robot.node)) throw new Error('robot node does not exist');
    number(robot.speed_mps, 'speed_mps', 0, undefined, true); number(robot.battery_wh, 'battery_wh', 0);
    number(robot.reserve_fraction, 'reserve_fraction', 0, 1); number(robot.wh_per_m, 'wh_per_m', 0);
  }
  for (const task of input.tasks) {
    if (!ids.get('nodes')!.has(task.node)) throw new Error('task node does not exist');
    number(task.duration_s, 'duration_s', 0); number(task.priority, 'priority', 0);
  }
}

export function shortest(edges: Edge[], start: string, goal: string): { path: Edge[]; length: number; weightedLength: number } | null {
  const dist = new Map<string, number>([[start, 0]]);
  const prev = new Map<string, { node: string; edge: Edge }>();
  const queue: [number, string][] = [[0, start]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
    const [cost, node] = queue.shift()!;
    if (cost !== dist.get(node)) continue;
    if (node === goal) break;
    const outgoing = edges.filter((e) => !e.closed && (e.from === node || e.to === node)).sort((a, b) => a.id.localeCompare(b.id));
    for (const edge of outgoing) {
      const next = edge.from === node ? edge.to : edge.from;
      const nextCost = cost + edge.length_m * (1 + edge.hazard_index);
      if (nextCost < (dist.get(next) ?? Infinity)) {
        dist.set(next, nextCost); prev.set(next, { node, edge }); queue.push([nextCost, next]);
      }
    }
  }
  if (!dist.has(goal)) return null;
  const path: Edge[] = []; let node = goal;
  while (node !== start) { const step = prev.get(node); if (!step) return null; path.unshift(step.edge); node = step.node; }
  return { path, length: path.reduce((sum, edge) => sum + edge.length_m, 0), weightedLength: dist.get(goal)! };
}

export function plan(input: Input, method: 'greedy' | 'auction' = 'greedy'): { assignments: Assignment[]; unassigned: Task[] } {
  validateInput(input);
  if (method !== 'greedy' && method !== 'auction') throw new Error("method must be 'greedy' or 'auction'");
  const robots = [...input.robots].sort((a, b) => a.id.localeCompare(b.id));
  const tasks = [...input.tasks].sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  const states = new Map(robots.map((r) => [r.id, { node: r.node, time: 0, energy: 0, tasks: [] as string[], edges: [] as string[] }]));
  if (method === 'auction') return auction(input, robots, tasks);
  const unassigned: Task[] = [];
  for (const task of tasks) {
    const options = robots.flatMap((robot) => {
      const state = states.get(robot.id)!; const route = shortest(input.edges, state.node, task.node);
      if (!route) return [];
      const energy = route.length * robot.wh_per_m;
      const time = route.length / robot.speed_mps + task.duration_s;
      if (state.energy + energy > robot.battery_wh * (1 - robot.reserve_fraction) || state.time + time > input.time_limit_s) return [];
      return [{ robot, state, route, energy, time, totalTime: state.time + time }];
    }).sort((a, b) => a.totalTime - b.totalTime || a.robot.id.localeCompare(b.robot.id));
    const chosen = options[0];
    if (!chosen) { unassigned.push(task); continue; }
    chosen.state.node = task.node; chosen.state.time += chosen.time; chosen.state.energy += chosen.energy;
    chosen.state.tasks.push(task.id); chosen.state.edges.push(...chosen.route.path.map((e) => e.id));
  }
  return { assignments: robots.map((r) => { const s = states.get(r.id)!; return { robot_id: r.id, task_ids: s.tasks, edge_ids: s.edges, estimated_energy_wh: s.energy, elapsed_s: s.time }; }), unassigned };
}

function auction(input: Input, robots: Robot[], tasks: Task[]): { assignments: Assignment[]; unassigned: Task[] } {
  const states = new Map(robots.map((r) => [r.id, { node: r.node, time: 0, energy: 0, tasks: [] as string[], edges: [] as string[] }]));
  const pending = new Map(tasks.map((task) => [task.id, task]));
  while (pending.size) {
    const bids: { bid: number; task: Task; robot: Robot; route: NonNullable<ReturnType<typeof shortest>>; energy: number; time: number }[] = [];
    for (const task of pending.values()) for (const robot of robots) {
      const state = states.get(robot.id)!;
      const route = shortest(input.edges, state.node, task.node);
      if (!route) continue;
      const energy = route.length * robot.wh_per_m;
      const time = route.length / robot.speed_mps + task.duration_s;
      if (state.energy + energy > robot.battery_wh * (1 - robot.reserve_fraction) || state.time + time > input.time_limit_s) continue;
      const marginalCost = time + route.weightedLength * 0.01;
      bids.push({ bid: task.priority / Math.max(marginalCost, 1e-9), task, robot, route, energy, time });
    }
    bids.sort((a, b) => b.bid - a.bid || a.task.id.localeCompare(b.task.id) || a.robot.id.localeCompare(b.robot.id));
    const winner = bids[0];
    if (!winner) break;
    const state = states.get(winner.robot.id)!;
    state.node = winner.task.node;
    state.time += winner.time;
    state.energy += winner.energy;
    state.tasks.push(winner.task.id);
    state.edges.push(...winner.route.path.map((edge) => edge.id));
    pending.delete(winner.task.id);
  }
  return {
    assignments: robots.map((r) => { const s = states.get(r.id)!; return { robot_id: r.id, task_ids: s.tasks, edge_ids: s.edges, estimated_energy_wh: s.energy, elapsed_s: s.time }; }),
    unassigned: [...pending.values()].sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id)),
  };
}
