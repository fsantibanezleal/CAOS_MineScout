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
  it('rejects unknown deep links', () => {
    expect(isMissionId('../unknown')).toBe(false);
    expect(isMissionId(null)).toBe(false);
  });
});
