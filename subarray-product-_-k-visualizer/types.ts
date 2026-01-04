export interface SimulationStep {
  line: number;
  nums: number[];
  k: number;
  left: number;
  right: number;
  prod: number;
  ans: number;
  description: string;
  highlightIndices: number[]; // Indices involved in current operation
  action: 'init' | 'expand' | 'check' | 'shrink' | 'count' | 'done' | 'none';
}

export interface SimulationState {
  inputString: string;
  steps: SimulationStep[];
}

export enum PlaybackSpeed {
  SLOW = 1000,
  NORMAL = 500,
  FAST = 100,
}
