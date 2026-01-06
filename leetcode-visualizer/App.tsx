"use client";

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FastForward,
  LogIn,
  LogOut,
  Menu,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Terminal,
  Upload,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import CodePanel from './components/CodePanel';
import Whiteboard from './components/Whiteboard';
import GenericGrid from './components/visualizers/GenericGrid';
import GenericArray from './components/visualizers/GenericArray';
import VariableWatch from './components/visualizers/VariableWatch';
import { ALGORITHM_TYPES } from './utils/algorithmTypes';
import { runPythonWithTrace } from './utils/pythonRunner';
import { useVisualizerStore } from './stores/visualizer-store';
import { useSupabaseSession } from './hooks/useSupabaseSession';
import { usePlayback } from './hooks/usePlayback';
import { buildTemplateText, useEntryInference } from './hooks/useEntryInference';
import { downloadJson, isSnapshotV1, makeSnapshotV1, readJsonFile } from './lib/localSnapshot';
import { useCloudShare } from './hooks/useCloudShare';
import { useCloudNotebook } from './hooks/useCloudNotebook';
import { useShallow } from 'zustand/react/shallow';

import { Button } from '@/components/ui/button';
import Sidebar from './components/Sidebar';

const App: React.FC = () => {
  const router = useRouter();
  const { session, isConfigured: supabaseConfigured } = useSupabaseSession();

  const {
    selectedTypeId,
    sidebarOpen,
    code,
    inputsText,
    inputsError,
    steps,
    isRunning,
    currentStepIndex,
    isPlaying,
    speed,
    notebookRevision,
    problemsByType,
    exportProblemsState,
    importProblemsState,
    setSidebarOpen,
    selectType,
    setCode,
    updateInputsText,
    setInputsError,
    setSteps,
    setIsRunning,
    setIsPlaying,
    setSpeed,
    setCurrentStepIndex,
    persistLastRun,
    hydrateFromSnapshot,
  } = useVisualizerStore(
    useShallow((s) => ({
      selectedTypeId: s.selectedTypeId,
      sidebarOpen: s.sidebarOpen,
      code: s.code,
      inputsText: s.inputsText,
      inputsError: s.inputsError,
      steps: s.steps,
      isRunning: s.isRunning,
      currentStepIndex: s.currentStepIndex,
      isPlaying: s.isPlaying,
      speed: s.speed,
      notebookRevision: s.notebookRevision,
      problemsByType: s.problemsByType,
      exportProblemsState: s.exportProblemsState,
      importProblemsState: s.importProblemsState,
      setSidebarOpen: s.setSidebarOpen,
      selectType: s.selectType,
      setCode: s.setCode,
      updateInputsText: s.updateInputsText,
      setInputsError: s.setInputsError,
      setSteps: s.setSteps,
      setIsRunning: s.setIsRunning,
      setIsPlaying: s.setIsPlaying,
      setSpeed: s.setSpeed,
      setCurrentStepIndex: s.setCurrentStepIndex,
      persistLastRun: s.persistLastRun,
      hydrateFromSnapshot: s.hydrateFromSnapshot,
    })),
  );

  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const selectedType = ALGORITHM_TYPES.find(t => t.id === selectedTypeId) || ALGORITHM_TYPES[0];

  // Save code to local storage
  useEffect(() => {
    if (code !== selectedType.defaultCode) {
      localStorage.setItem(`code_${selectedTypeId}`, code);
    }
  }, [code, selectedTypeId, selectedType.defaultCode]);

  const entryInfo = useEntryInference(code);

  const headerInputsValue = (inputsText || '').replace(/\n+/g, '; ').trim();

  const applyHeaderInputs = (raw: string) => {
    // If user types JSON, keep as-is. Otherwise, accept semicolons as line separators.
    const trimmed = (raw || '').trim();
    if (!trimmed) {
      updateInputsText('');
      return;
    }
    if (trimmed[0] === '{' || trimmed[0] === '[') {
      updateInputsText(trimmed);
      return;
    }
    const lines = trimmed
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    updateInputsText(lines.join('\n'));
  };

  const currentStep = steps[currentStepIndex] || { 
    id: 0, lineNumber: 0, description: "Ready", variables: {}, highlights: {} 
  };
  const prevStep = currentStepIndex > 0 ? steps[currentStepIndex - 1] : null;
  const isFinished = currentStepIndex === steps.length - 1;

  usePlayback({
    isPlaying,
    isFinished,
    stepsLength: steps.length,
    speed,
    setIsPlaying,
    setCurrentStepIndex,
  });

  const { handleAuthClick, handleShare } = useCloudShare({
    supabaseConfigured,
    session,
    selectedTypeId,
    code,
    inputsText,
    steps,
    setStatus: setShareStatus,
  });

  const { backupProblems, restoreProblems, isBackingUp } = useCloudNotebook({
    supabaseConfigured,
    session,
    setStatus: setShareStatus,
  });

  const lastBackedUpRevisionRef = React.useRef<number>(-1);
  const autoBackupTimerRef = React.useRef<number | null>(null);
  const autoRestoreAttemptedRef = React.useRef(false);

  // Auto-backup notebook (local-first) when logged in: debounced to avoid high-frequency writes.
  useEffect(() => {
    if (!supabaseConfigured || !session) return;
    if (isBackingUp) return;

    // Avoid backing up before the user has done anything.
    if (notebookRevision <= 0) return;
    if (lastBackedUpRevisionRef.current === notebookRevision) return;

    if (autoBackupTimerRef.current) window.clearTimeout(autoBackupTimerRef.current);

    autoBackupTimerRef.current = window.setTimeout(() => {
      autoBackupTimerRef.current = null;
      const payload = exportProblemsState();
      void backupProblems(payload, { silent: true }).then((res) => {
        if (res.ok) lastBackedUpRevisionRef.current = notebookRevision;
      });
    }, 30_000);

    return () => {
      if (autoBackupTimerRef.current) {
        window.clearTimeout(autoBackupTimerRef.current);
        autoBackupTimerRef.current = null;
      }
    };
  }, [backupProblems, exportProblemsState, isBackingUp, notebookRevision, session, supabaseConfigured]);

  // Auto-restore notebook on a new device: only when local notebook looks "empty".
  useEffect(() => {
    if (!supabaseConfigured || !session) return;
    if (autoRestoreAttemptedRef.current) return;
    autoRestoreAttemptedRef.current = true;

    const localCounts = Object.values(problemsByType || {}).map((list) => list.length);
    const total = localCounts.reduce((a, b) => a + b, 0);
    const looksEmpty = total <= ALGORITHM_TYPES.length;

    if (!looksEmpty) return;

    void restoreProblems({ silent: true }).then((res) => {
      if (res.ok && res.problems) {
        importProblemsState(res.problems, 'merge');
        // Set a low-noise hint in the status line.
        setShareStatus('Cloud notebook restored.');
      }
    });
  }, [importProblemsState, problemsByType, restoreProblems, session, supabaseConfigured]);

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
      setIsPlaying(false);
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
      setIsPlaying(false);
    }
  };

  const handleSidebarSelect = (typeId: string) => {
    const nextType = ALGORITHM_TYPES.find(t => t.id === typeId) || ALGORITHM_TYPES[0];
    // Sidebar is no longer a primary navigation surface in this layout.
    selectType(typeId, nextType.defaultCode, false);
  };

  const handleRun = async () => {
    setShareStatus(null);
    setInputsError(null);
    const rawInputs = inputsText;
    setIsRunning(true);
    setIsPlaying(false);
    setCurrentStepIndex(0);
    try {
      const newSteps = await runPythonWithTrace(code, rawInputs);
      setSteps(newSteps);

      const persisted = persistLastRun({
        selectedTypeId,
        code,
        inputsText: rawInputs,
        steps: newSteps,
      });
      if (!persisted.ok) {
        setShareStatus(persisted.reason || 'Saved run (partial).');
      }
    } catch (e: any) {
      setSteps([
        {
          id: 0,
          lineNumber: 0,
          description: `Runtime error: ${e?.message || String(e)}`,
          variables: {},
          highlights: {},
        },
      ]);
    } finally {
      setIsRunning(false);
    }
  };

  const handleExport = () => {
    setShareStatus(null);
    if (steps.length === 0) {
      setShareStatus('Nothing to export. Run first.');
      return;
    }

    try {
      const payload = makeSnapshotV1({ selectedTypeId, code, inputsText, steps });
      downloadJson(`leetcode-visualizer-snapshot-${Date.now()}.json`, payload);
      setShareStatus('Exported snapshot JSON.');
    } catch {
      setShareStatus('Failed to export snapshot.');
    }
  };

  const handleImportClick = () => {
    setShareStatus(null);
    fileInputRef.current?.click();
  };

  const handleImportFile = async (file: File | null) => {
    if (!file) return;
    setShareStatus(null);

    try {
      const parsed = await readJsonFile(file);
      if (!isSnapshotV1(parsed)) {
        setShareStatus('Invalid snapshot format.');
        return;
      }

      hydrateFromSnapshot({
        selectedTypeId: parsed.selectedTypeId,
        code: parsed.code,
        inputsText: parsed.inputsText,
        steps: parsed.steps,
      });

      const persisted = persistLastRun({
        selectedTypeId: parsed.selectedTypeId,
        code: parsed.code,
        inputsText: parsed.inputsText,
        steps: parsed.steps,
      });

      setShareStatus(persisted.ok ? 'Imported snapshot.' : (persisted.reason || 'Imported snapshot.'));
    } catch (e: any) {
      setShareStatus(e?.message || 'Failed to import snapshot.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };


  const inferVisualizerType = (value: any): 'grid' | 'array' | 'map' | 'value' => {
    if (Array.isArray(value)) {
      if (value.length > 0 && value.every(v => Array.isArray(v))) return 'grid';
      return 'array';
    }
    if (value && typeof value === 'object') return 'map';
    return 'value';
  };

  const renderAutoVisualizer = (name: string, value: any) => {
    const type = inferVisualizerType(value);
    const highlights = currentStep.highlights?.[name] || [];

    switch (type) {
      case 'grid':
        return <GenericGrid key={name} data={value} highlights={highlights} label={name} />;
      case 'array':
        return <GenericArray key={name} data={value} highlights={highlights} label={name} />;
      case 'map':
        return <VariableWatch key={name} data={value} label={name} type="map" />;
      default:
        return <VariableWatch key={name} data={value} label={name} type="value" />;
    }
  };

  const variablesEntries = Object.entries(currentStep.variables || {});
  const sortedEntries = variablesEntries.sort(([aName, aVal], [bName, bVal]) => {
    const rank = (n: string, v: any) => {
      if (n === 'self') return 0;
      const isGrid = Array.isArray(v) && v.length > 0 && v.every((x) => Array.isArray(x));
      const isArray = Array.isArray(v);
      const isObj = v && typeof v === 'object' && !Array.isArray(v);
      if (isArray || isGrid) return 3;
      if (isObj) return 2;
      return 1;
    };
    const ra = rank(aName, aVal);
    const rb = rank(bName, bVal);
    if (ra !== rb) return ra - rb;
    return aName.localeCompare(bName);
  });

  const valueEntries = sortedEntries.filter(([, value]) => inferVisualizerType(value) === 'value');
  const nonValueEntries = sortedEntries.filter(([, value]) => inferVisualizerType(value) !== 'value');

  const stepsCount = steps.length;
  const canStepBack = stepsCount > 0 && currentStepIndex > 0;
  const canStepForward = stepsCount > 0 && currentStepIndex < stepsCount - 1;
  const canPlay = stepsCount > 0 && currentStepIndex < stepsCount - 1;
  const progress = stepsCount <= 1 ? 0 : (currentStepIndex / (stepsCount - 1)) * 100;

  const SPEED_PRESETS = [
    { label: '1x', ms: 1200 },
    { label: '2x', ms: 800 },
    { label: '5x', ms: 250 },
  ];

  const handleResetPlayback = () => {
    setCurrentStepIndex(0);
    setIsPlaying(false);
  };

  const randInt = (min: number, max: number) => {
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    return Math.floor(Math.random() * (hi - lo + 1)) + lo;
  };

  const randString = (len: number) => {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz';
    let out = '';
    for (let i = 0; i < len; i++) out += alphabet[randInt(0, alphabet.length - 1)];
    return out;
  };

  const toPythonLiteral = (value: any): string => {
    if (value === null || value === undefined) return 'None';
    if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '0';
    if (typeof value === 'string') return JSON.stringify(value);
    if (typeof value === 'boolean') return value ? 'True' : 'False';
    if (Array.isArray(value)) return `[${value.map(toPythonLiteral).join(', ')}]`;
    if (typeof value === 'object') {
      const entries = Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${toPythonLiteral(v)}`);
      return `{${entries.join(', ')}}`;
    }
    return 'None';
  };

  const randomValueForParam = (paramName: string) => {
    const n = (paramName || '').toLowerCase();

    const looksLikeString = n === 's' || n.includes('str') || n.includes('word') || n.includes('text') || n.includes('pattern');
    const looksLikeGrid = n.includes('grid') || n.includes('matrix') || n.includes('board');
    const looksLikeArray =
      n === 'nums' ||
      n.includes('nums') ||
      n.includes('arr') ||
      n.includes('array') ||
      n.includes('heights') ||
      n.includes('prices') ||
      n.includes('values') ||
      n.includes('costs') ||
      n.includes('scores');

    if (looksLikeGrid) {
      const rows = randInt(2, 4);
      const cols = randInt(2, 5);
      const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => randInt(0, 9)));
      return grid;
    }

    if (looksLikeArray) {
      const len = randInt(4, 8);
      return Array.from({ length: len }, () => randInt(1, 9));
    }

    if (n.includes('edges') || n.includes('interval') || n.includes('queries')) {
      const nodes = randInt(4, 7);
      const pairs = randInt(3, 7);
      return Array.from({ length: pairs }, () => {
        const a = randInt(0, nodes - 1);
        let b = randInt(0, nodes - 1);
        if (b === a) b = (b + 1) % nodes;
        return [a, b];
      });
    }

    if (looksLikeString) {
      return randString(randInt(4, 10));
    }

    if (n === 'k') return randInt(2, 15);
    if (n === 'n' || n === 'm') return randInt(1, 12);
    if (n.includes('target')) return randInt(1, 30);

    return randInt(0, 30);
  };

  const buildRandomInputsText = (params: string[]) => {
    if (params.length === 0) {
      return `input = ${toPythonLiteral(Array.from({ length: randInt(4, 8) }, () => randInt(1, 9)))}`;
    }

    if (params.length === 1 && params[0] === 'inputs') {
      const obj = {
        nums: Array.from({ length: randInt(4, 8) }, () => randInt(1, 9)),
        k: randInt(2, 20),
      };
      return `inputs = ${toPythonLiteral(obj)}`;
    }

    return params.map((p) => `${p} = ${toPythonLiteral(randomValueForParam(p))}`).join('\n');
  };

  const handleGenerateTemplate = () => {
    setShareStatus(null);
    if (entryInfo.ambiguous) {
      setShareStatus('Multiple methods detected. Add solve(inputs).');
      return;
    }
    if (entryInfo.params.length > 0) {
      applyHeaderInputs(buildRandomInputsText(entryInfo.params));
      return;
    }
    applyHeaderInputs(buildRandomInputsText([]));
  };

  return (
    <div className="min-h-screen flex bg-slate-900 text-slate-100 font-sans selection:bg-blue-500/30 overflow-hidden">
      {/* Sidebar (mobile overlay + desktop) */}
      <div
        className={
          (sidebarOpen ? 'translate-x-0' : '-translate-x-full') +
          ' fixed inset-y-0 left-0 z-40 transition-transform duration-200 lg:static lg:translate-x-0'
        }
      >
        <div className={`h-full ${sidebarCollapsed ? 'w-16' : 'w-72'}`}>
          <div className="flex items-center justify-between gap-2 border-b border-slate-700 bg-slate-900 p-3">
            <div className="text-sm font-semibold text-slate-200">{sidebarCollapsed ? 'LC' : 'LeetCode'}</div>
            <Button
              className="hidden lg:inline-flex"
              variant="outline"
              size="icon"
              onClick={() => setSidebarCollapsed((v) => !v)}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </Button>
          </div>
          <Sidebar selectedTypeId={selectedTypeId} onSelectType={handleSidebarSelect} collapsed={sidebarCollapsed} />
        </div>
      </div>

      {/* Main column */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-slate-800 border-b border-slate-700 px-6 py-4 flex flex-col md:flex-row md:flex-wrap items-start md:items-center justify-between gap-4 sticky top-0 z-20 shadow-xl">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
                title={sidebarOpen ? 'Close menu' : 'Open menu'}
              >
                {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
              </Button>
            </div>

            <div className="p-2 bg-blue-600 rounded-lg shrink-0">
              <Terminal size={22} className="text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold bg-linear-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent truncate">
                LeetCode Visualizer
              </h1>
              <p className="text-xs text-slate-400 font-mono truncate">{selectedType.title}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-start md:items-center gap-3 w-full md:w-auto md:justify-end">
            <div className="relative flex-1 min-w-64 md:w-80">
              <input
                type="text"
                value={headerInputsValue}
                onChange={(e) => applyHeaderInputs(e.target.value)}
                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder={
                  entryInfo.params.length > 0 && !entryInfo.ambiguous
                    ? `${entryInfo.params.join('=…; ')}=…`
                    : '{"input": ...}  or  x=1; y=[1,2,3]'
                }
              />
              <div className="mt-1 flex items-center justify-between gap-2">
                <div className="text-[11px] text-slate-500 truncate">
                  Tip: JSON works best here. Use <span className="font-mono">;</span> to separate multiple inputs.
                </div>
                {inputsError && <div className="text-[11px] text-red-300 truncate">{inputsError}</div>}
                {shareStatus && !inputsError && <div className="text-[11px] text-slate-400 truncate">{shareStatus}</div>}
              </div>
            </div>

            <button
              onClick={handleGenerateTemplate}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 text-white rounded-lg text-sm font-medium transition-all"
              title="Generate a random input for detected parameters"
            >
              <Sparkles size={16} />
              <span className="hidden sm:inline">AI Case</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => void handleImportFile(e.target.files?.[0] ?? null)}
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={handleRun} disabled={isRunning} title="Run Python and capture steps">
                {isRunning ? 'Running…' : 'Run'}
              </Button>

              <div className="hidden md:flex items-center gap-2">
                <Button
                  onClick={async () => {
                    const payload = exportProblemsState();
                    await backupProblems(payload);
                  }}
                  disabled={!supabaseConfigured || !session}
                  variant="outline"
                  title={!supabaseConfigured ? 'Configure Supabase to enable cloud backup' : !session ? 'Login to back up' : 'Back up your notebook to cloud'}
                >
                  Backup
                </Button>
                <Button
                  onClick={async () => {
                    const res = await restoreProblems();
                    if (res.ok && res.problems) {
                      importProblemsState(res.problems, 'merge');
                    }
                  }}
                  disabled={!supabaseConfigured || !session}
                  variant="outline"
                  title={!supabaseConfigured ? 'Configure Supabase to enable cloud restore' : !session ? 'Login to restore' : 'Restore your notebook from cloud (merge)'}
                >
                  Restore
                </Button>

                <Button onClick={handleExport} variant="outline" title="Export current run as JSON" disabled={steps.length === 0}>
                  <Download size={16} />
                </Button>
                <Button onClick={handleImportClick} variant="outline" title="Import a snapshot JSON">
                  <Upload size={16} />
                </Button>
                <Button
                  onClick={handleAuthClick}
                  disabled={!supabaseConfigured}
                  variant="outline"
                  title={supabaseConfigured ? (session ? 'Sign out' : 'Sign in') : 'Configure Supabase to enable auth'}
                >
                  {session ? <LogOut size={16} /> : <LogIn size={16} />}
                </Button>
                <Button
                  onClick={handleShare}
                  disabled={!supabaseConfigured || !session || steps.length === 0}
                  variant="outline"
                  title={!supabaseConfigured ? 'Configure Supabase to enable sharing' : !session ? 'Login to share' : steps.length === 0 ? 'Run first' : 'Create share link'}
                >
                  <Share2 size={16} />
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Main */}
        <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Left: Code */}
          <section className="w-full md:w-5/12 p-4 h-[45vh] md:h-auto overflow-hidden">
            <div className="h-full flex flex-col gap-4 overflow-y-auto">
              <CodePanel
                activeLine={currentStep.lineNumber}
                code={code}
                defaultCode={selectedType.defaultCode}
                inlineVars={currentStep.variables}
                prevInlineVars={prevStep?.variables || {}}
                onCodeChange={(next) => {
                  setCode(next);
                  setSteps([]);
                  setCurrentStepIndex(0);
                  setIsPlaying(false);
                }}
              />
            </div>
          </section>

          {/* Right: Visualization */}
          <section className="w-full md:w-7/12 bg-slate-900/50 p-4 flex flex-col gap-4 overflow-y-auto">
            <div className="bg-linear-to-r from-slate-800 to-slate-800/50 border border-slate-700 rounded-xl p-6 shadow-lg min-h-25 flex items-center">
              <div className="w-full">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-900/50 text-blue-300 border border-blue-800 uppercase tracking-wide">
                    {stepsCount > 0 ? `Line ${currentStep.lineNumber}` : 'Ready'}
                  </span>
                  <h3 className="text-lg font-medium text-slate-200">
                    {currentStep.description || (stepsCount === 0 ? 'Click Run to generate steps.' : '—')}
                  </h3>
                </div>
                {isPlaying && (
                  <div className="h-1 w-full bg-slate-700/30 rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-blue-500/50 w-0 animate-[loading_1s_ease-in-out_infinite]" />
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 flex min-h-80">
              <Whiteboard className="h-full w-full" theme="slate" showToolbar={false}>
                <div className="min-w-160 p-4">
                  {steps.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-blue-300/30 bg-blue-900/20 p-8 text-center text-sm text-blue-200 backdrop-blur-sm">
                      <div className="mb-2 text-lg font-semibold text-blue-100">Ready to Visualize</div>
                      <p>
                        Click <span className="font-bold text-white">Run</span> to execute your Python code and see the visualization.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {valueEntries.length > 0 && (
                        <div className="flex flex-wrap gap-3">
                          {valueEntries.map(([name, value]) => (
                            <div
                              key={name}
                              className="rounded-xl border border-blue-800/30 bg-slate-900/40 px-4 py-3 backdrop-blur-sm"
                            >
                              <div className="mb-2 flex items-center justify-between gap-3">
                                <div className="text-sm font-bold text-blue-100 drop-shadow-md">{name}</div>
                                <div className="text-[10px] text-blue-300/70 font-mono">{typeof value}</div>
                              </div>
                              <VariableWatch data={value} label={name} type="value" compact />
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-start gap-6">
                        {nonValueEntries.map(([name, value]) => (
                          <div
                            key={name}
                            className="shrink-0 rounded-xl border border-blue-800/30 bg-slate-900/40 p-4 backdrop-blur-sm transition-all hover:border-blue-500/50 hover:bg-slate-900/60"
                          >
                            <div className="mb-2 flex justify-end">
                              <div className="text-[10px] text-blue-300/70 font-mono">
                                {Array.isArray(value) ? `len: ${value.length}` : typeof value}
                              </div>
                            </div>
                            {renderAutoVisualizer(name, value)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Whiteboard>
            </div>
          </section>
        </main>

        {/* Footer Controls */}
        <footer className="bg-slate-800 border-t border-slate-700 p-4 sticky bottom-0 z-20">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="w-full md:w-1/3 flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400 w-20 text-right tabular-nums">
                {stepsCount > 0 ? `${currentStepIndex + 1}/${stepsCount}` : '0/0'}
              </span>
              <div className="flex-1 bg-slate-700 h-2 rounded-full overflow-hidden">
                <div className="bg-blue-500 h-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleResetPlayback}
                className="p-2 rounded-full hover:bg-slate-700 text-slate-300 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                title="Reset"
                disabled={stepsCount === 0}
              >
                <RotateCcw size={20} />
              </button>

              <button
                onClick={handlePrev}
                disabled={!canStepBack}
                className="p-2 rounded-full hover:bg-slate-700 text-slate-300 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                title="Step Back"
              >
                <ChevronLeft size={24} />
              </button>

              <button
                onClick={() => setIsPlaying(!isPlaying)}
                disabled={!canPlay && !isPlaying}
                className="p-3 bg-blue-600 rounded-full hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all active:scale-95 disabled:opacity-40 disabled:hover:bg-blue-600"
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
              </button>

              <button
                onClick={handleNext}
                disabled={!canStepForward}
                className="p-2 rounded-full hover:bg-slate-700 text-slate-300 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                title="Step Forward"
              >
                <ChevronRight size={24} />
              </button>
            </div>

            <div className="flex items-center gap-2 bg-slate-900/50 p-1 rounded-lg border border-slate-700">
              <FastForward size={16} className="text-slate-500 ml-2" />
              <div className="flex">
                {SPEED_PRESETS.map((p) => (
                  <button
                    key={p.ms}
                    onClick={() => setSpeed(p.ms)}
                    className={
                      `px-3 py-1 text-xs font-medium rounded-md transition-colors ` +
                      (speed === p.ms ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300')
                    }
                    title={`Playback speed ${p.label}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default App;
