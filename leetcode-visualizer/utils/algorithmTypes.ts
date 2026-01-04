export interface AlgorithmType {
  id: string;
  title: string;
  defaultCode: string;
}

const DEFAULT_PY_TEMPLATE = `def solve(inputs):
    """
    inputs: dict parsed from the JSON input panel.
    Write any algorithm here and return a result.
    """
    # TODO: implement your solution
    return None
`;

export const ALGORITHM_TYPES: AlgorithmType[] = [
  { id: 'arrays_hashing', title: 'Arrays & Hashing', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'two_pointers', title: 'Two Pointers', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'sliding_window', title: 'Sliding Window', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'stack', title: 'Stack', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'binary_search', title: 'Binary Search', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'linked_list', title: 'Linked List', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'trees', title: 'Trees', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'heap_priority_queue', title: 'Heap / Priority Queue', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'backtracking', title: 'Backtracking', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'tries', title: 'Tries', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'graphs', title: 'Graphs', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'advanced_graphs', title: 'Advanced Graphs', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'dp_1d', title: '1-D Dynamic Programming', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'dp_2d', title: '2-D Dynamic Programming', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'greedy', title: 'Greedy', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'intervals', title: 'Intervals', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'math_geometry', title: 'Math & Geometry', defaultCode: DEFAULT_PY_TEMPLATE },
  { id: 'bit_manipulation', title: 'Bit Manipulation', defaultCode: DEFAULT_PY_TEMPLATE },
];

