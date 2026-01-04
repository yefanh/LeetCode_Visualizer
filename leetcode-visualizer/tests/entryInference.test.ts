import { describe, expect, it } from 'vitest';

import { buildTemplateText, inferEntryInfoFromCode } from '../hooks/useEntryInference';

describe('entry inference', () => {
  it('prefers solve(inputs) when present', () => {
    const code = `
# comment

def solve(inputs):
    return 1

class Solution:
    def twoSum(self, nums, target):
        return []
`;

    const info = inferEntryInfoFromCode(code);
    expect(info.entryLabel).toBe('solve');
    expect(info.ambiguous).toBe(false);
    expect(info.params).toEqual(['inputs']);
  });

  it('infers a single public Solution method', () => {
    const code = `
class Solution:
    def _private(self, x):
        return x

    def maxProfit(self, prices: list[int]) -> int:
        return 0
`;

    const info = inferEntryInfoFromCode(code);
    expect(info.entryLabel).toBe('Solution.maxProfit');
    expect(info.ambiguous).toBe(false);
    expect(info.params).toEqual(['prices']);
  });

  it('marks ambiguous when multiple public Solution methods exist', () => {
    const code = `
class Solution:
    def a(self, x):
        return x
    def b(self, y):
        return y
`;

    const info = inferEntryInfoFromCode(code);
    expect(info.entryLabel).toBe('Solution');
    expect(info.ambiguous).toBe(true);
    expect(info.params).toEqual([]);
  });

  it('infers a single top-level function when no solve/Solution found', () => {
    const code = `

  def _helper(x):
    return x

def two_sum(nums, target=0):
    return []
`;

    const info = inferEntryInfoFromCode(code);
    expect(info.entryLabel).toBe('two_sum');
    expect(info.ambiguous).toBe(false);
    expect(info.params).toEqual(['nums', 'target']);
  });

  it('buildTemplateText renders expected templates', () => {
    expect(buildTemplateText([])).toBe('');
    expect(buildTemplateText(['inputs'])).toContain('inputs is a dict');
    expect(buildTemplateText(['nums', 'k'])).toBe('nums = None\nk = None');
  });
});
