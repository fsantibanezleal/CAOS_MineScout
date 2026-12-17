import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const source=readFileSync(new URL('./Introduction.tsx',import.meta.url),'utf8');
describe('MineScout introduction',()=>{
 it('opens on the sourced bilingual executive problem view',()=>{expect(source).toContain('ExecutiveView');expect(source).toContain('content/executive.json');});
 it('adversarial: describes the actual planner boundary instead of template science',()=>{expect(source).toContain('does not detect gas');expect(source).toContain('does not authorize re-entry');expect(source).not.toMatch(/epidemic|infection|immunisation|Euler|β|gamma/i);});
});


