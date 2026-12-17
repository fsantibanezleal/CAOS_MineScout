import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import sample from '../../../data/examples/linear-drift.json';
import recourseSample from '../../../data/examples/recourse-request.json';
import { plan, validateInput, type Input } from './planner';
import { planRecourse, type RecourseRequest } from './recourse';

describe('synthetic mission planning', () => {
  it('adversarial: planner refuses blocked task', () => {
    const input = sample as Input;
    const planned = plan(input);
    expect(planned.assignments[0].task_ids).toEqual(['inspect-face']);
    expect(planned.assignments[0].edge_ids).toEqual(['e1', 'e2']);
    const blocked = plan({ ...input, edges: input.edges.map((edge) => ({ ...edge, closed: edge.id === 'e2' })) });
    expect(blocked.unassigned.map((task) => task.id)).toEqual(['inspect-face']);
    expect(blocked.assignments[0].edge_ids).toEqual([]);
  });
  it('matches the Python CPU planner on the committed synthetic fixture', () => {
    const input = sample as Input;
    const root = resolve('..');
    const temporary = mkdtempSync(join(tmpdir(), 'minescout-parity-'));
    const output = join(temporary, 'result.json');
    try {
      for (const method of ['greedy', 'auction'] as const) {
        execFileSync('python', [join(root, 'data-pipeline/run_minescout.py'), join(root, 'data/examples/linear-drift.json'), output, '--method', method], { cwd: root, stdio: 'pipe' });
        const python = JSON.parse(readFileSync(output, 'utf8')) as { assignments: unknown[]; unassigned_task_ids: string[] };
        const typescript = plan(input, method);
        expect(python.assignments, method).toEqual(typescript.assignments);
        expect(python.unassigned_task_ids, method).toEqual(typescript.unassigned.map((task) => task.id));
      }
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
  });

  it('auction mode is deterministic and preserves task and battery invariants', () => {
    const input = sample as Input;
    const first = plan(input, 'auction');
    expect(first).toEqual(plan(input, 'auction'));
    expect(first.assignments.flatMap((assignment) => assignment.task_ids).length + first.unassigned.length).toBe(input.tasks.length);
    for (const assignment of first.assignments) {
      const robot = input.robots.find((item) => item.id === assignment.robot_id)!;
      expect(assignment.estimated_energy_wh).toBeLessThanOrEqual(robot.battery_wh * (1 - robot.reserve_fraction));
      expect(assignment.elapsed_s).toBeLessThanOrEqual(input.time_limit_s);
    }
  });

  it('adversarial: browser input validation enforces dimensions and rejects unknown endpoints', () => {
    const input = sample as Input;
    expect(() => validateInput({ ...input, nodes: Array.from({ length: 501 }, (_, i) => ({ id: `n${i}` })) })).toThrow('nodes exceeds the 500 item limit');
    expect(() => plan({ ...input, edges: input.edges.map((edge, i) => i === 0 ? { ...edge, to: 'missing' } : edge) })).toThrow('edge endpoint does not exist');
  });

  it('adversarial: Python and TypeScript budgeted recourse agree on the finite uncertainty set', () => {
    const input = recourseSample as RecourseRequest;
    const temporary = mkdtempSync(join(tmpdir(), 'minescout-recourse-parity-'));
    const output = join(temporary, 'result.json');
    try {
      execFileSync('python', [join(resolve('..'), 'data-pipeline/run_recourse.py'), join(resolve('..'), 'data/examples/recourse-request.json'), output], { cwd: resolve('..'), stdio: 'pipe' });
      const python = JSON.parse(readFileSync(output, 'utf8')) as ReturnType<typeof planRecourse>;
      const typescript = planRecourse(input);
      expect(typescript.protected_commitment).toEqual(python.protected_commitment);
      expect(typescript.worst_case).toEqual(python.worst_case);
      expect(typescript.scenario_results).toEqual(python.scenario_results);
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
  });
});


