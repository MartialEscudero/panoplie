import { describe, expect, it } from 'vitest';
import { blocksScripts, scriptBlockingRule } from './rule';

describe('blocksScripts', () => {
  const rules = [scriptBlockingRule(7, 'example.com')];

  it('finds the rule of the tab for its host', () => {
    expect(blocksScripts(rules, 7, 'example.com')).toBe(true);
  });

  it('ignores the rule of another tab or another host', () => {
    expect(blocksScripts(rules, 8, 'example.com')).toBe(false);
    expect(blocksScripts(rules, 7, 'example.org')).toBe(false);
  });
});
