import { create } from 'zustand';

import { ALGORITHM_TYPES } from '@/utils/algorithmTypes';
import type { SimulationStep } from '@/types';

type Updater<T> = T | ((prev: T) => T);

function safeGetLocalStorageItem(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetLocalStorageItem(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

function safeRemoveLocalStorageItem(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

const LAST_RUN_KEY = 'algoVision:lastRun:v2';
const LAST_RUN_MAX_BYTES = 1_500_000; // ~1.5MB safety cap

const PROBLEMS_KEY = 'algoVision:problems:v1';

export type Problem = {
  id: string;
  typeId: string;
  title: string;
  code: string;
  createdAt: string;
  updatedAt: string;
};

type ProblemsState = {
  problemsByType: Record<string, Problem[]>;
  selectedProblemIdByType: Record<string, string>;
};

export type { ProblemsState };

function nowIso() {
  return new Date().toISOString();
}

function genId(prefix = 'p') {
  // Use crypto.randomUUID when available; fallback keeps IDs stable enough for local use.
  const rand =
    typeof crypto !== 'undefined' && typeof (crypto as any).randomUUID === 'function'
      ? (crypto as any).randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

function sanitizeProblemsState(raw: unknown): ProblemsState {
  const empty: ProblemsState = { problemsByType: {}, selectedProblemIdByType: {} };
  if (!raw || typeof raw !== 'object') return empty;
  const anyRaw = raw as any;
  const pb = anyRaw.problemsByType;
  const sel = anyRaw.selectedProblemIdByType;

  const problemsByType: Record<string, Problem[]> = {};
  if (pb && typeof pb === 'object') {
    for (const [typeId, list] of Object.entries(pb)) {
      if (!Array.isArray(list)) continue;
      const cleaned: Problem[] = list
        .filter((x) => x && typeof x === 'object')
        .map((x: any) => {
          const id = typeof x.id === 'string' ? x.id : genId('p');
          const title = typeof x.title === 'string' && x.title.trim() ? x.title : 'Untitled';
          const code = typeof x.code === 'string' ? x.code : '';
          const createdAt = typeof x.createdAt === 'string' ? x.createdAt : nowIso();
          const updatedAt = typeof x.updatedAt === 'string' ? x.updatedAt : createdAt;
          return { id, typeId, title, code, createdAt, updatedAt };
        });
      problemsByType[typeId] = cleaned;
    }
  }

  const selectedProblemIdByType: Record<string, string> = {};
  if (sel && typeof sel === 'object') {
    for (const [typeId, pid] of Object.entries(sel)) {
      if (typeof pid === 'string' && pid) selectedProblemIdByType[typeId] = pid;
    }
  }

  return { problemsByType, selectedProblemIdByType };
}

function loadProblemsState(): ProblemsState {
  const raw = safeGetLocalStorageItem(PROBLEMS_KEY);
  if (!raw) return { problemsByType: {}, selectedProblemIdByType: {} };
  try {
    return sanitizeProblemsState(JSON.parse(raw));
  } catch {
    return { problemsByType: {}, selectedProblemIdByType: {} };
  }
}

let persistProblemsTimer: number | null = null;
function schedulePersistProblems(next: ProblemsState) {
  if (typeof window === 'undefined') return;
  if (persistProblemsTimer) window.clearTimeout(persistProblemsTimer);
  persistProblemsTimer = window.setTimeout(() => {
    persistProblemsTimer = null;
    try {
      safeSetLocalStorageItem(PROBLEMS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, 250);
}

export type LocalRunSnapshotV1 = {
  version: 1;
  createdAt: string;
  selectedTypeId: string;
  code: string;
  inputsText: string;
  steps: SimulationStep[];
};

interface VisualizerState {
  // Navigation
  selectedTypeId: string;
  sidebarOpen: boolean;

  // Problems (per type)
  problemsByType: Record<string, Problem[]>;
  selectedProblemIdByType: Record<string, string>;
  notebookRevision: number;

  // Code + Inputs
  code: string;
  inputsText: string;
  inputsError: string | null;

  // Steps generated from Python trace
  steps: SimulationStep[];
  isRunning: boolean;

  // Simulation State
  currentStepIndex: number;
  isPlaying: boolean;
  speed: number;

  // Actions
  setSidebarOpen: (open: Updater<boolean>) => void;

  // Type switching (also resets simulation + inputs)
  selectType: (typeId: string, defaultCode: string, closeSidebarOnMobile: boolean) => void;

  // Problem CRUD
  selectProblem: (problemId: string) => void;
  addProblem: (opts: { typeId: string; title?: string; code?: string }) => void;
  renameProblem: (problemId: string, title: string) => void;
  deleteProblem: (problemId: string) => void;

  // Optional cloud sync helpers
  exportProblemsState: () => ProblemsState;
  importProblemsState: (incoming: ProblemsState, mode: 'merge' | 'overwrite') => void;

  // Code
  setCode: (code: string) => void;
  resetCodeToDefault: (defaultCode: string) => void;

  // Inputs
  updateInputsText: (next: string) => void;
  setInputsError: (err: string | null) => void;

  // Simulation
  setSteps: (steps: SimulationStep[]) => void;
  setIsRunning: (running: boolean) => void;
  setIsPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  setCurrentStepIndex: (index: Updater<number>) => void;
  resetSimulation: () => void;

  // Hydration
  hydrateFromLocalStorage: () => void;
  hydrateFromSnapshot: (snapshot: {
    selectedTypeId: string;
    code: string;
    inputsText: string;
    steps: SimulationStep[];
  }) => void;

  // Local run snapshot (self-use MVP)
  tryHydrateFromLastRun: () => boolean;
  persistLastRun: (snapshot: Omit<LocalRunSnapshotV1, 'version' | 'createdAt'>) => { ok: boolean; reason?: string };
  clearLastRun: () => void;
}

const defaultType = ALGORITHM_TYPES[0];

function ensureTypeHasScratchpad(state: ProblemsState, typeId: string, defaultCode: string): ProblemsState {
  const existing = state.problemsByType[typeId] || [];
  if (existing.length > 0) return state;
  const createdAt = nowIso();
  const scratch: Problem = {
    id: genId('scratch'),
    typeId,
    title: 'Scratchpad',
    code: defaultCode,
    createdAt,
    updatedAt: createdAt,
  };
  return {
    problemsByType: { ...state.problemsByType, [typeId]: [scratch] },
    selectedProblemIdByType: { ...state.selectedProblemIdByType, [typeId]: scratch.id },
  };
}

function pickSelectedProblem(state: ProblemsState, typeId: string): Problem | null {
  const list = state.problemsByType[typeId] || [];
  if (list.length === 0) return null;
  const selectedId = state.selectedProblemIdByType[typeId];
  const found = selectedId ? list.find((p) => p.id === selectedId) : null;
  return found || list[0];
}

function mergeProblemsState(local: ProblemsState, incoming: ProblemsState): ProblemsState {
  const nextProblemsByType: Record<string, Problem[]> = { ...local.problemsByType };
  const nextSelectedByType: Record<string, string> = { ...local.selectedProblemIdByType };

  const typeIds = new Set<string>([
    ...Object.keys(local.problemsByType || {}),
    ...Object.keys(incoming.problemsByType || {}),
  ]);

  for (const typeId of typeIds) {
    const a = local.problemsByType[typeId] || [];
    const b = incoming.problemsByType[typeId] || [];

    const map = new Map<string, Problem>();
    for (const p of a) map.set(p.id, p);
    for (const p of b) {
      const existing = map.get(p.id);
      if (!existing) {
        map.set(p.id, p);
        continue;
      }

      const existingTime = Date.parse(existing.updatedAt);
      const incomingTime = Date.parse(p.updatedAt);
      if (!Number.isNaN(incomingTime) && (Number.isNaN(existingTime) || incomingTime >= existingTime)) {
        map.set(p.id, p);
      }
    }

    const merged = Array.from(map.values()).sort((x, y) => Date.parse(y.updatedAt) - Date.parse(x.updatedAt));
    nextProblemsByType[typeId] = merged;

    const incomingSelected = incoming.selectedProblemIdByType[typeId];
    if (incomingSelected && merged.some((p) => p.id === incomingSelected)) {
      nextSelectedByType[typeId] = incomingSelected;
    } else if (!nextSelectedByType[typeId] && merged[0]) {
      nextSelectedByType[typeId] = merged[0].id;
    }
  }

  return { problemsByType: nextProblemsByType, selectedProblemIdByType: nextSelectedByType };
}

export const useVisualizerStore = create<VisualizerState>((set, get) => ({
  selectedTypeId: defaultType.id,
  sidebarOpen: true,

  ...(() => {
    // Initialize problems state from localStorage (client-side only).
    const loaded = loadProblemsState();
    const ensured = ensureTypeHasScratchpad(loaded, defaultType.id, defaultType.defaultCode);
    const selected = pickSelectedProblem(ensured, defaultType.id);
    return {
      problemsByType: ensured.problemsByType,
      selectedProblemIdByType: ensured.selectedProblemIdByType,
      code: selected?.code ?? defaultType.defaultCode,
    };
  })(),

  inputsText: '',
  inputsError: null,

  notebookRevision: 0,

  steps: [],
  isRunning: false,

  currentStepIndex: 0,
  isPlaying: false,
  speed: 800,

  setSidebarOpen: (open) => {
    set((state) => ({
      sidebarOpen: typeof open === 'function' ? open(state.sidebarOpen) : open,
    }));
  },

  selectType: (typeId, defaultCode, closeSidebarOnMobile) => {
    const cur = { problemsByType: get().problemsByType, selectedProblemIdByType: get().selectedProblemIdByType };
    const ensured = ensureTypeHasScratchpad(cur, typeId, defaultCode);
    const selected = pickSelectedProblem(ensured, typeId);

    set({
      selectedTypeId: typeId,
      problemsByType: ensured.problemsByType,
      selectedProblemIdByType: {
        ...ensured.selectedProblemIdByType,
        [typeId]: selected?.id ?? ensured.selectedProblemIdByType[typeId],
      },
      notebookRevision: get().notebookRevision + 1,
      code: selected?.code ?? defaultCode,
      steps: [],
      currentStepIndex: 0,
      isPlaying: false,
      inputsText: '',
      inputsError: null,
      sidebarOpen: closeSidebarOnMobile ? false : get().sidebarOpen,
    });

    schedulePersistProblems({
      problemsByType: ensured.problemsByType,
      selectedProblemIdByType: {
        ...ensured.selectedProblemIdByType,
        [typeId]: selected?.id ?? ensured.selectedProblemIdByType[typeId],
      },
    });

    safeSetLocalStorageItem('selectedTypeId', typeId);
  },

  selectProblem: (problemId) => {
    const typeId = get().selectedTypeId;
    const list = get().problemsByType[typeId] || [];
    const found = list.find((p) => p.id === problemId);
    if (!found) return;
    set({
      selectedProblemIdByType: { ...get().selectedProblemIdByType, [typeId]: problemId },
      notebookRevision: get().notebookRevision + 1,
      code: found.code,
      steps: [],
      currentStepIndex: 0,
      isPlaying: false,
      inputsError: null,
    });
    schedulePersistProblems({
      problemsByType: get().problemsByType,
      selectedProblemIdByType: { ...get().selectedProblemIdByType, [typeId]: problemId },
    });
  },

  addProblem: ({ typeId, title, code }) => {
    const defaultCode = ALGORITHM_TYPES.find((t) => t.id === typeId)?.defaultCode ?? '';
    const createdAt = nowIso();
    const problem: Problem = {
      id: genId('p'),
      typeId,
      title: (title || '').trim() || `Problem ${((get().problemsByType[typeId] || []).length + 1)}`,
      code: typeof code === 'string' ? code : defaultCode,
      createdAt,
      updatedAt: createdAt,
    };
    const nextList = [problem, ...(get().problemsByType[typeId] || [])];
    const nextProblemsByType = { ...get().problemsByType, [typeId]: nextList };
    const nextSelected = { ...get().selectedProblemIdByType, [typeId]: problem.id };
    set({
      problemsByType: nextProblemsByType,
      selectedProblemIdByType: nextSelected,
      notebookRevision: get().notebookRevision + 1,
      selectedTypeId: typeId,
      code: problem.code,
      steps: [],
      currentStepIndex: 0,
      isPlaying: false,
      inputsText: '',
      inputsError: null,
    });
    schedulePersistProblems({ problemsByType: nextProblemsByType, selectedProblemIdByType: nextSelected });
  },

  renameProblem: (problemId, title) => {
    const t = (title || '').trim();
    if (!t) return;
    const pb = { ...get().problemsByType };
    let updated = false;
    for (const [typeId, list] of Object.entries(pb)) {
      const idx = list.findIndex((p) => p.id === problemId);
      if (idx === -1) continue;
      const cur = list[idx];
      const next = { ...cur, title: t, updatedAt: nowIso() };
      pb[typeId] = [...list.slice(0, idx), next, ...list.slice(idx + 1)];
      updated = true;
      break;
    }
    if (!updated) return;
    set({ problemsByType: pb, notebookRevision: get().notebookRevision + 1 });
    schedulePersistProblems({ problemsByType: pb, selectedProblemIdByType: get().selectedProblemIdByType });
  },

  deleteProblem: (problemId) => {
    const pb = { ...get().problemsByType };
    const sel = { ...get().selectedProblemIdByType };
    let deletedTypeId: string | null = null;
    for (const [typeId, list] of Object.entries(pb)) {
      const next = list.filter((p) => p.id !== problemId);
      if (next.length === list.length) continue;
      pb[typeId] = next;
      deletedTypeId = typeId;
      // If we deleted the selected one, pick another.
      if (sel[typeId] === problemId) {
        sel[typeId] = next[0]?.id || '';
      }
      break;
    }
    if (!deletedTypeId) return;

    // Never leave a type empty: re-create a scratchpad.
    const defaultCode = ALGORITHM_TYPES.find((t) => t.id === deletedTypeId)?.defaultCode ?? '';
    const ensured = ensureTypeHasScratchpad({ problemsByType: pb, selectedProblemIdByType: sel }, deletedTypeId, defaultCode);
    const nextSelProblem = pickSelectedProblem(ensured, get().selectedTypeId);

    set({
      problemsByType: ensured.problemsByType,
      selectedProblemIdByType: ensured.selectedProblemIdByType,
      notebookRevision: get().notebookRevision + 1,
      code: nextSelProblem?.code ?? get().code,
      steps: [],
      currentStepIndex: 0,
      isPlaying: false,
    });
    schedulePersistProblems({
      problemsByType: ensured.problemsByType,
      selectedProblemIdByType: ensured.selectedProblemIdByType,
    });
  },

  exportProblemsState: () => {
    return {
      problemsByType: get().problemsByType,
      selectedProblemIdByType: get().selectedProblemIdByType,
    };
  },

  importProblemsState: (incoming, mode) => {
    const current = { problemsByType: get().problemsByType, selectedProblemIdByType: get().selectedProblemIdByType };
    const nextRaw = mode === 'overwrite' ? incoming : mergeProblemsState(current, incoming);

    // Ensure every known type has at least one problem.
    let next = nextRaw;
    for (const t of ALGORITHM_TYPES) {
      next = ensureTypeHasScratchpad(next, t.id, t.defaultCode);
    }

    const typeId = get().selectedTypeId;
    const selected = pickSelectedProblem(next, typeId);

    set({
      problemsByType: next.problemsByType,
      selectedProblemIdByType: next.selectedProblemIdByType,
      code: selected?.code ?? get().code,
      steps: [],
      currentStepIndex: 0,
      isPlaying: false,
      inputsError: null,
    });

    schedulePersistProblems(next);
  },

  setCode: (code) => {
    const typeId = get().selectedTypeId;
    const selectedProblemId = get().selectedProblemIdByType[typeId];
    const list = get().problemsByType[typeId] || [];
    const idx = selectedProblemId ? list.findIndex((p) => p.id === selectedProblemId) : -1;

    if (idx >= 0) {
      const cur = list[idx];
      const next: Problem = { ...cur, code, updatedAt: nowIso() };
      const nextList = [...list.slice(0, idx), next, ...list.slice(idx + 1)];
      const nextProblemsByType = { ...get().problemsByType, [typeId]: nextList };
      set({ code, problemsByType: nextProblemsByType, notebookRevision: get().notebookRevision + 1 });
      schedulePersistProblems({ problemsByType: nextProblemsByType, selectedProblemIdByType: get().selectedProblemIdByType });
      return;
    }

    set({ code });
  },

  resetCodeToDefault: (defaultCode) => {
    set({
      code: defaultCode,
      steps: [],
      currentStepIndex: 0,
      isPlaying: false,
    });
  },

  updateInputsText: (next) => {
    set({
      inputsText: next,
      steps: [],
      currentStepIndex: 0,
      isPlaying: false,
      inputsError: null,
    });
  },

  setInputsError: (err) => {
    set({ inputsError: err });
  },

  setSteps: (steps) => {
    set({ steps });
  },

  setIsRunning: (running) => {
    set({ isRunning: running });
  },

  setIsPlaying: (playing) => {
    set({ isPlaying: playing });
  },

  setSpeed: (speed) => {
    set({ speed });
  },

  setCurrentStepIndex: (index) => {
    set((state) => ({
      currentStepIndex: typeof index === 'function' ? index(state.currentStepIndex) : index,
    }));
  },

  resetSimulation: () => {
    set({
      steps: [],
      currentStepIndex: 0,
      isPlaying: false,
    });
  },

  hydrateFromLocalStorage: () => {
    const storedTypeId = safeGetLocalStorageItem('selectedTypeId');
    const nextType = ALGORITHM_TYPES.find(t => t.id === storedTypeId) || ALGORITHM_TYPES[0];
    const loaded = loadProblemsState();
    const ensured = ensureTypeHasScratchpad(loaded, nextType.id, nextType.defaultCode);
    const selected = pickSelectedProblem(ensured, nextType.id);

    set({
      selectedTypeId: nextType.id,
      problemsByType: ensured.problemsByType,
      selectedProblemIdByType: {
        ...ensured.selectedProblemIdByType,
        [nextType.id]: selected?.id ?? ensured.selectedProblemIdByType[nextType.id],
      },
      notebookRevision: get().notebookRevision + 1,
      code: selected?.code || nextType.defaultCode,
      steps: [],
      currentStepIndex: 0,
      isPlaying: false,
      inputsText: '',
      inputsError: null,
    });

    schedulePersistProblems({
      problemsByType: ensured.problemsByType,
      selectedProblemIdByType: {
        ...ensured.selectedProblemIdByType,
        [nextType.id]: selected?.id ?? ensured.selectedProblemIdByType[nextType.id],
      },
    });
  },

  hydrateFromSnapshot: (snapshot) => {
    const typeId = snapshot.selectedTypeId;
    const defaultCode = ALGORITHM_TYPES.find((t) => t.id === typeId)?.defaultCode ?? '';
    const cur = { problemsByType: get().problemsByType, selectedProblemIdByType: get().selectedProblemIdByType };
    const ensured = ensureTypeHasScratchpad(cur, typeId, defaultCode);
    const selected = pickSelectedProblem(ensured, typeId);
    const targetId = selected?.id;
    const list = ensured.problemsByType[typeId] || [];
    const idx = targetId ? list.findIndex((p) => p.id === targetId) : -1;
    const nextList =
      idx >= 0
        ? [...list.slice(0, idx), { ...list[idx], code: snapshot.code, updatedAt: nowIso() }, ...list.slice(idx + 1)]
        : list;

    const nextProblemsByType = { ...ensured.problemsByType, [typeId]: nextList };
    const nextSelected = { ...ensured.selectedProblemIdByType, [typeId]: targetId || ensured.selectedProblemIdByType[typeId] };

    set({
      selectedTypeId: typeId,
      problemsByType: nextProblemsByType,
      selectedProblemIdByType: nextSelected,
      notebookRevision: get().notebookRevision + 1,
      code: snapshot.code,
      inputsText: snapshot.inputsText,
      inputsError: null,
      steps: snapshot.steps,
      currentStepIndex: 0,
      isPlaying: false,
    });

    schedulePersistProblems({ problemsByType: nextProblemsByType, selectedProblemIdByType: nextSelected });
  },

  tryHydrateFromLastRun: () => {
    const raw = safeGetLocalStorageItem(LAST_RUN_KEY);
    if (!raw) return false;

    try {
      const parsed = JSON.parse(raw) as LocalRunSnapshotV1;
      if (!parsed || parsed.version !== 1) return false;
      if (!parsed.selectedTypeId || typeof parsed.code !== 'string' || typeof parsed.inputsText !== 'string') return false;
      if (!Array.isArray(parsed.steps)) return false;

      set({
        selectedTypeId: parsed.selectedTypeId,
        code: parsed.code,
        inputsText: parsed.inputsText,
        inputsError: null,
        steps: parsed.steps,
        currentStepIndex: 0,
        isPlaying: false,
      });

      // Also mirror last run code into the currently selected problem for that type.
      try {
        const typeId = parsed.selectedTypeId;
        const defaultCode = ALGORITHM_TYPES.find((t) => t.id === typeId)?.defaultCode ?? '';
        const cur = { problemsByType: get().problemsByType, selectedProblemIdByType: get().selectedProblemIdByType };
        const ensured = ensureTypeHasScratchpad(cur, typeId, defaultCode);
        const selected = pickSelectedProblem(ensured, typeId);
        if (selected) {
          const list = ensured.problemsByType[typeId] || [];
          const idx = list.findIndex((p) => p.id === selected.id);
          if (idx >= 0) {
            const nextList = [...list.slice(0, idx), { ...list[idx], code: parsed.code, updatedAt: nowIso() }, ...list.slice(idx + 1)];
            const nextProblemsByType = { ...ensured.problemsByType, [typeId]: nextList };
            const nextSelected = { ...ensured.selectedProblemIdByType, [typeId]: selected.id };
            set({ problemsByType: nextProblemsByType, selectedProblemIdByType: nextSelected, notebookRevision: get().notebookRevision + 1 });
            schedulePersistProblems({ problemsByType: nextProblemsByType, selectedProblemIdByType: nextSelected });
          }
        }
      } catch {
        // ignore
      }

      return true;
    } catch {
      return false;
    }
  },

  persistLastRun: (snapshot) => {
    const payload: LocalRunSnapshotV1 = {
      version: 1,
      createdAt: new Date().toISOString(),
      selectedTypeId: snapshot.selectedTypeId,
      code: snapshot.code,
      inputsText: snapshot.inputsText,
      steps: snapshot.steps,
    };

    try {
      const json = JSON.stringify(payload);
      if (json.length > LAST_RUN_MAX_BYTES) {
        return { ok: false, reason: 'Snapshot too large to persist locally.' };
      }
      safeSetLocalStorageItem(LAST_RUN_KEY, json);
      return { ok: true };
    } catch {
      return { ok: false, reason: 'Failed to persist snapshot.' };
    }
  },

  clearLastRun: () => {
    safeRemoveLocalStorageItem(LAST_RUN_KEY);
  },
}));
