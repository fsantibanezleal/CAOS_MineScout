import { describe, expect, it } from 'vitest';
import { validateExecutive } from '@fasl-work/caos-app-shell';
import executive from '../../../content/executive.json';

describe('MineScout executive evidence', () => {
  it('meets the shell contract and bilingual content rules', () => {
    expect(validateExecutive(executive)).toEqual([]);
  });
  it('uses only cited HTTPS sources', () => {
    const sourceIds = new Set(executive.sources.map((source) => source.id));
    expect(executive.sources.every((source) => source.url.startsWith('https://'))).toBe(true);
    expect(executive.sources.length).toBeGreaterThanOrEqual(3);
    expect(sourceIds.has('field-uav')).toBe(true);
    expect(sourceIds.has('multi-agent')).toBe(true);
    expect(sourceIds.has('msha')).toBe(true);
  });
  it('adversarial: output boundary remains explicit', () => {
    expect(JSON.stringify(executive)).not.toMatch(/safe to re-enter|robot-cleared/i);
  });
});


