// Incomplete applications: pins how the apply flow uses the draft saver. The real
// Apply Job carries the draftID, a failed apply keeps saving, a successful one
// forgets the draft, and the draft never reads the password field.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'legacy.js'), 'utf8');

function body(marker: string): string {
  const start = src.indexOf(marker);
  expect(start, `marker not found: ${marker}`).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(`unbalanced braces after ${marker}`);
}

describe('draft wiring in the apply flow', () => {
  const apply = body('let apply = (u) => {');

  it('closes the draft, then sends its draftID with Apply Job', () => {
    expect(apply).toMatch(/draft\.close\(\)[\s\S]*a\.draftID = draft\.id\(\)[\s\S]*action: 'Apply Job'/);
  });

  it('forgets the draft after a successful apply and reopens it after a failed one', () => {
    expect(apply).toMatch(/action\.clearKeys\(\);[\s\S]*draft\.forget\(\)/);
    expect(apply).toMatch(/\.catch\( err => \{\s*if \(draft\) \{\s*draft\.reopen\(\);/);
  });

  it('never reads the password or the side-effecting register collector', () => {
    const collect = body('const collectDraftForm = () => {');
    expect(collect).not.toContain('#passwordInput');
    expect(collect).not.toContain('collectRegisterFormValues');
  });

  it('saves while typing, not only on blur', () => {
    expect(src).toContain("on('input.shmDraft change.shmDraft'");
  });
});
