import { HighlightInfo, SimulationStep } from '../types';
import { getPyodide } from './pyodideLoader';

export async function runPythonWithTrace(
  code: string,
  inputsText: string,
  maxSteps = 2000
): Promise<SimulationStep[]> {
  const pyodide = await getPyodide();

  const codeJson = JSON.stringify(code ?? '');
  const inputsTextJson = JSON.stringify(inputsText ?? '');

  const wrapper = `
import sys, json, inspect, ast

_steps = []
_max_steps = ${maxSteps}
_prefix_lines = 0
_last_lineno = {}

def _serialize(v, depth=0):
    if depth > 3:
        return '...'
    if isinstance(v, (int, float, str, bool)) or v is None:
        return v
    if isinstance(v, (list, tuple, set)):
        return [_serialize(x, depth + 1) for x in list(v)]
    if isinstance(v, dict):
        return {str(k): _serialize(val, depth + 1) for k, val in v.items()}
    return repr(v)

def _trace(frame, event, arg):
  if event not in ('line', 'return'):
    return _trace
  if frame.f_code.co_filename != 'user_code.py':
    return _trace
  if len(_steps) >= _max_steps:
    return None

  # sys.settrace fires 'line' BEFORE executing that line.
  # We want to show state AFTER executing a line, attributed to that executed line.
  if event == 'line':
    current_lineno = frame.f_lineno - _prefix_lines
    prev_lineno = _last_lineno.get(id(frame))
    _last_lineno[id(frame)] = current_lineno
    if prev_lineno is None:
      return _trace
    lineno = prev_lineno
  else:
    # 'return' event: capture final state at the return line.
    lineno = frame.f_lineno - _prefix_lines
    _last_lineno.pop(id(frame), None)

  if lineno <= 0:
    return _trace

  locals_serialized = {
    k: _serialize(v)
    for k, v in frame.f_locals.items()
    if not k.startswith('__')
  }
  _steps.append({'line': lineno, 'locals': locals_serialized})
  return _trace

code = ${codeJson}
_prefix_lines = 0
if not code.lstrip().startswith('from __future__ import annotations'):
    _prefix = 'from __future__ import annotations\\n'
    _prefix_lines = _prefix.count('\\n')
    code = _prefix + code

compiled = compile(code, 'user_code.py', 'exec')
globals_dict = {}
exec(compiled, globals_dict)

raw_inputs = ${inputsTextJson}

def _parse_inputs(raw: str):
    raw = (raw or '').strip()
    if not raw:
        return {}

    # 1) If it looks like JSON, try JSON first
    if raw[0] in '{[':
        try:
            val = json.loads(raw)
            if isinstance(val, dict):
                return val
            return {'input': val}
        except Exception:
            pass

    # 2) Otherwise accept Python-style assignments:
    #    n = 5
    #    nums = [1,2,3]
    data = {}
    for line in raw.splitlines():
        line = line.strip()
        if not line or line.startswith('#'):
            continue

        if '=' in line:
            key, value = line.split('=', 1)
        elif ':' in line:
            key, value = line.split(':', 1)
        else:
            # Single literal without key -> treat as "input"
            try:
                return {'input': ast.literal_eval(line)}
            except Exception:
                raise Exception('Inputs must be JSON or lines like name = value')

        key = key.strip()
        value = value.strip()
        try:
            data[key] = ast.literal_eval(value)
        except Exception:
            data[key] = value

    return data

inputs = _parse_inputs(raw_inputs)

def _resolve_entry():
    fn = globals_dict.get('solve', None)
    if callable(fn):
        return fn, 'solve'

    Sol = globals_dict.get('Solution', None)
    if inspect.isclass(Sol):
        public_methods = []
        for name, member in Sol.__dict__.items():
            if name.startswith('_'):
                continue
            if callable(member):
                public_methods.append(name)
        if len(public_methods) == 1:
            mname = public_methods[0]
            inst = Sol()
            return getattr(inst, mname), f'Solution.{mname}'

    public_fns = []
    for name, member in globals_dict.items():
        if name.startswith('_'):
            continue
        if callable(member) and not inspect.isclass(member):
            public_fns.append(name)
    if len(public_fns) == 1:
        name = public_fns[0]
        return globals_dict[name], name

    return None, None

def _call_with_inputs(fn, inputs):
    if not isinstance(inputs, dict):
        try:
            return fn(inputs)
        except TypeError:
            return fn()

    # If user provided a single anonymous literal, pass it positionally
    if set(inputs.keys()) == {'input'}:
        sig = inspect.signature(fn)
        params = [
            p for p in sig.parameters.values()
            if p.name != 'self' and p.kind in (inspect.Parameter.POSITIONAL_OR_KEYWORD, inspect.Parameter.KEYWORD_ONLY)
        ]
        if len(params) == 1 and params[0].name != 'inputs':
            try:
                return fn(inputs['input'])
            except TypeError:
                pass

    sig = inspect.signature(fn)
    kwargs = {}
    has_varkw = False

    for param in sig.parameters.values():
        if param.name == 'self':
            continue
        if param.kind == inspect.Parameter.VAR_KEYWORD:
            has_varkw = True
            continue
        if param.kind == inspect.Parameter.VAR_POSITIONAL:
            continue
        if param.name in inputs:
            kwargs[param.name] = inputs[param.name]
        elif param.name == 'inputs':
            kwargs[param.name] = inputs
        elif param.default is not inspect.Parameter.empty:
            continue
        else:
            raise Exception(f'Missing input for parameter: {param.name}')

    if has_varkw:
        for k, v in inputs.items():
            if k not in kwargs:
                kwargs[k] = v

    return fn(**kwargs)

sys.settrace(_trace)
try:
    fn, fn_name = _resolve_entry()
    if fn is None:
        raise Exception('Please define solve(inputs), or a single public method in class Solution, or a single top-level function.')
    _call_with_inputs(fn, inputs)
finally:
    sys.settrace(None)

_steps
`;

  const result = await pyodide.runPythonAsync(wrapper);
  const jsResult =
    result && typeof result.toJs === 'function'
      ? result.toJs({ create_proxies: false })
      : result;

  if (result && typeof result.destroy === 'function') result.destroy();

  const rawSteps: any[] = Array.isArray(jsResult) ? jsResult : [];
  const steps = rawSteps.map((s, i) => ({
    id: i,
    lineNumber: s.line ?? 0,
    description: s.line ? `Execute line ${s.line}` : 'Execute',
    variables: s.locals ?? {},
    highlights: {},
  }));

  return enhanceStepsWithHighlights(steps);
}

function enhanceStepsWithHighlights(steps: SimulationStep[]): SimulationStep[] {
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const prevStep = i > 0 ? steps[i - 1] : null;
    const highlights: Record<string, HighlightInfo[]> = {};

    // 1. Pointer Inference (i, j, k, etc.)
    const pointers: Record<string, number> = {};
    Object.entries(step.variables).forEach(([name, val]) => {
      if (typeof val === 'number' && Number.isInteger(val)) {
        pointers[name] = val;
      }
    });

    Object.entries(step.variables).forEach(([name, val]) => {
      // Arrays
      if (Array.isArray(val) && val.every(x => !Array.isArray(x))) {
        const arrLen = val.length;
        if (!highlights[name]) highlights[name] = [];

        // Check for pointers
        Object.entries(pointers).forEach(([pName, pIdx]) => {
          if (pIdx >= 0 && pIdx < arrLen) {
            // Heuristic: common names get specific colors
            let color: 'blue' | 'green' | 'red' = 'blue';
            if (['j', 'y', 'col'].includes(pName)) color = 'green';
            if (['k', 'mid', 'pivot'].includes(pName)) color = 'red';
            // Keep 'yellow' reserved for value-change highlights.

            highlights[name].push({
              indices: [pIdx],
              color,
              label: pName
            });
          }
        });
      }
      // Grids
      else if (Array.isArray(val) && val.length > 0 && Array.isArray(val[0])) {
        const rows = val.length;
        const cols = val[0].length;
        if (!highlights[name]) highlights[name] = [];

        // Heuristic for grid pointers: (r, c), (i, j), (row, col)
        // We need pairs. This is harder to infer automatically without semantic knowledge.
        // Simple fallback: if we have 'row'/'r' and 'col'/'c', use them.
        const r = pointers['row'] ?? pointers['r'] ?? pointers['i'];
        const c = pointers['col'] ?? pointers['c'] ?? pointers['j'];
        
        if (r !== undefined && c !== undefined && r >= 0 && r < rows && c >= 0 && c < cols) {
             highlights[name].push({
               indices: [r, c],
               color: 'blue',
               label: 'curr'
             });
        }
      }
    });

    // 2. Change Detection
    if (prevStep) {
      Object.entries(step.variables).forEach(([name, val]) => {
        const prevVal = prevStep.variables[name];
        if (!prevVal) return; // New variable, maybe highlight all? Skip for now.

        // Array changes
        if (Array.isArray(val) && Array.isArray(prevVal) && val.every(x => !Array.isArray(x))) {
           const changedIndices: number[] = [];
           val.forEach((item, idx) => {
             if (idx < prevVal.length && item !== prevVal[idx]) {
               changedIndices.push(idx);
             }
           });
           
           if (changedIndices.length > 0) {
             if (!highlights[name]) highlights[name] = [];
             // Add change highlight (Yellow)
             changedIndices.forEach(idx => {
               highlights[name].push({
                 indices: [idx],
                 color: 'yellow', // Modification color
                 label: undefined
               });
             });
           }
        }
        // Grid changes
        else if (Array.isArray(val) && Array.isArray(prevVal) && val.length > 0 && Array.isArray(val[0])) {
           // Simple cell-by-cell check
           val.forEach((row, r) => {
             if (!Array.isArray(row)) return;
             row.forEach((cell, c) => {
               const prevRow = prevVal[r];
               if (prevRow && Array.isArray(prevRow) && c < prevRow.length && cell !== prevRow[c]) {
                  if (!highlights[name]) highlights[name] = [];
                  highlights[name].push({
                    indices: [r, c],
                    color: 'yellow'
                  });
               }
             });
           });
        }
      });
    }

    step.highlights = highlights;
  }
  return steps;
}
