import { SimulationStep } from '../types';

export const PYTHON_CODE = `class Solution:
    def numSubarrayProductLessThanK(self, nums: List[int], k: int) -> int:
        if k <= 1:
            return 0
        ans = left = 0
        prod = 1
        for right, x in enumerate(nums):
            prod *= x
            while prod >= k:  # 不满足要求
                prod //= nums[left]
                left += 1  # 缩小窗口
            # 对于固定的 right，有 right-left+1 个合法的左端点
            ans += right - left + 1
        return ans`;

export const generateSimulation = (inputStr: string): SimulationStep[] => {
  const steps: SimulationStep[] = [];
  
  // Parse input: "10, 5, 2, 6; 100" or just "10, 5, 2, 6"
  let nums: number[] = [];
  let k = 100;

  try {
      const parts = inputStr.split(/[;|]/);
      const numsPart = parts[0];
      nums = numsPart.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
      
      if (parts.length > 1) {
          k = parseInt(parts[1].trim());
      }
      if (isNaN(k)) k = 100;
  } catch (e) {
      nums = [10, 5, 2, 6];
      k = 100;
  }

  // State variables
  let ans = 0;
  let left = 0;
  let prod = 1;
  const n = nums.length;

  // Helper
  const snapshot = (line: number, desc: string, action: SimulationStep['action'], highlight: number[] = [], r: number = -1) => {
    steps.push({
      line,
      nums,
      k,
      left,
      right: r,
      prod,
      ans,
      description: desc,
      highlightIndices: highlight,
      action
    });
  };

  // Line 3: if k <= 1
  snapshot(3, `Check if k (${k}) <= 1`, 'check');
  if (k <= 1) {
      snapshot(4, `k <= 1, so no subarray product can be strictly less than k. Return 0.`, 'done');
      return steps;
  }

  // Line 5: ans = left = 0
  snapshot(5, "Initialize ans = 0, left = 0", 'init');

  // Line 6: prod = 1
  snapshot(6, "Initialize prod = 1", 'init');

  // Line 7: for right, x in enumerate(nums)
  for (let right = 0; right < n; right++) {
      const x = nums[right];
      snapshot(7, `Expand window: Move right to index ${right} (value: ${x})`, 'expand', [right], right);

      // Line 8: prod *= x
      prod *= x;
      snapshot(8, `Update prod: prod * ${x} = ${prod}`, 'expand', [left, right], right);

      // Line 9: while prod >= k
      snapshot(9, `Check while prod (${prod}) >= k (${k})`, 'check', [left, right], right);
      
      while (prod >= k && left <= right) { // Added left <= right safety for viz, though algo handles it naturally if k>1
          // Line 10: prod //= nums[left]
          const removedVal = nums[left];
          prod = Math.floor(prod / removedVal);
          snapshot(10, `prod >= k. Remove nums[left] (${removedVal}): prod becomes ${prod}`, 'shrink', [left], right);

          // Line 11: left += 1
          left += 1;
          snapshot(11, `Increment left pointer to ${left}`, 'shrink', [left], right);
          
          // Re-check loop
          snapshot(9, `Check while prod (${prod}) >= k (${k})`, 'check', left <= right ? [left, right] : [], right);
      }

      // Line 13: ans += right - left + 1
      const count = right - left + 1;
      ans += count;
      snapshot(13, `Window [${left}, ${right}] valid. Add ${count} subarrays ending at ${right}. ans = ${ans}`, 'count', left <= right ? [left, right] : [], right);
  }

  // Line 14: return ans
  snapshot(14, `Finished. Final Answer: ${ans}`, 'done');

  return steps;
};
