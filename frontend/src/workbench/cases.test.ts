import { describe, expect, it } from 'vitest';
import { plan } from '../engine/planner';
import { planRecourse } from '../engine/recourse';
import { isMissionId, missions, requestFor, type MissionId } from './cases';
import linear from '../../../data/derived/bake/linear-access/greedy.json';
import alternate from '../../../data/derived/bake/alternate-access/greedy.json';
import battery from '../../../data/derived/bake/battery-limited/greedy.json';
import contention from '../../../data/derived/bake/priority-contention/greedy.json';
import time from '../../../data/derived/bake/time-limited/greedy.json';
import isolated from '../../../data/derived/bake/isolated-face/greedy.json';
import robust from '../../../data/derived/bake/linear-access/recourse.json';

describe('authored mission workbench', () => {
  const references = { 'linear-access': linear, 'alternate-access': alternate, 'battery-limited': battery,
    'priority-contention': contention, 'time-limited': time, 'isolated-face': isolated };
  for (const id of Object.keys(missions) as MissionId[]) {
    it(`replays ${id} against the committed CPU export`, () => {
      const request = requestFor(id);
      const result = plan(request.mission, 'greedy');
      expect(result.assignments).toEqual(references[id].assignments);
      expect(result.unassigned.map(task => task.id)).toEqual(references[id].unassigned_task_ids);
      expect(planRecourse(request).scenario_results.length).toBeGreaterThan(0);
      expect(isMissionId(id)).toBe(true);
    });
  }
  it('adversarial: rejects unknown deep links', () => {
    expect(isMissionId('../unknown')).toBe(false);
    expect(isMissionId(null)).toBe(false);
  });
  it('adversarial: detects altered CPU exports for planning and recourse', () => {
    const request = requestFor('linear-access');
    const planned = plan(request.mission, 'greedy');
    const changed = structuredClone(linear.assignments);
    changed[0].task_ids.push('unknown-task');
    expect(planned.assignments).not.toEqual(changed);
    const recourse = planRecourse(request);
    expect(recourse.scenario_results).toEqual(robust.scenario_results);
    const changedScenario = structuredClone(robust.scenario_results);
    changedScenario[0].covered_priority += 1;
    expect(recourse.scenario_results).not.toEqual(changedScenario);
  });
});
