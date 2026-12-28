import { describe, expect, it } from 'vitest';
import request from '../../../docs/contracts/examples/world-request.json';
import expected from '../../../docs/contracts/examples/world-result.json';
import { simulate, type WorldRequest } from './world';

describe('ordered world replay', () => {
  it('matches the Python reference history', () => {
    expect(simulate(request as WorldRequest)).toEqual(expected);
  });
  it('rejects an action on a closed passage', () => {
    const input = structuredClone(request) as WorldRequest;
    input.actions.push({ kind: 'move', robot_id: 'uav-2', edge_id: 'e2' });
    expect(() => simulate(input)).toThrow(/closed/);
  });
});
