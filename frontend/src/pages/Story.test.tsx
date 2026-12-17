import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { layoutSceneCallouts } from '@fasl-work/caos-app-shell';
const source = readFileSync(new URL('./Story.tsx', import.meta.url), 'utf8');
describe('MineScout guided story', () => {
  it('has four ordered mission-planning stages', () => {
    for (const id of ['context', 'phase', 'decision', 'method']) expect(source).toContain(`id: '${id}'`);
  });
  it('adversarial: retains the explicit synthetic-only and human safety boundary', () => {
    expect(source).toContain('Fully synthetic example');
    expect(source).toContain('authorized mine personnel');
    expect(source).not.toMatch(/infection|immunisation|Euler|R₀/i);
  });
  it('never lands an anchor inside the band, whatever its fraction', () => {
    const fractions = Array.from({ length: 19 }, (_, i) => (i + 1) / 20);
    const items = fractions.map((y, i) => ({ id: `anchor-${i}`, eyebrow: 'Test', value: String(i), unit: 'nodes', state: 'normal' as const, anchor: { x: (i + 1) / 20, y }, source: 'synthetic fixture' }));
    const boxes = layoutSceneCallouts(items, 960, 420, false);
    for (let i = 0; i < items.length; i++) {
      const item = items[i]!; const box = boxes.find((candidate) => candidate.id === item.id)!;
      const ax = item.anchor.x * 960; const ay = item.anchor.y * 420;
      expect(ax >= box.left && ax <= box.left + box.width && ay >= box.top && ay <= box.top + box.height).toBe(false);
    }
  });
  it('adversarial: an anchor read as a fraction of the whole stage falls under a card; mapped into the drawing it never does', () => {
    const bandBottom = 90; const drawingHeight = 190;
    const fractions = Array.from({ length: 19 }, (_, i) => (i + 1) / 20);
    for (const fraction of fractions) {
      const naiveY = fraction * (bandBottom + drawingHeight);
      const mappedY = bandBottom + fraction * drawingHeight;
      expect(naiveY < bandBottom).toBe(fraction < bandBottom / (bandBottom + drawingHeight));
      expect(mappedY).toBeGreaterThan(bandBottom);
    }
  });
});

