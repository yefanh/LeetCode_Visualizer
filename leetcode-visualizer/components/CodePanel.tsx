"use client";

import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { ArrowRight, FileCode2, GripHorizontal, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface CodePanelProps {
  activeLine: number;
  code: string;
  defaultCode: string;
  onCodeChange: (code: string) => void;
  inlineVars?: Record<string, any>;
  prevInlineVars?: Record<string, any>;
}

const CodePanel: React.FC<CodePanelProps> = ({
  activeLine,
  code,
  defaultCode,
  onCodeChange,
  inlineVars,
  prevInlineVars,
}) => {
  const [height, setHeight] = useState(520);
  const [isResizing, setIsResizing] = useState(false);
  const [lineHeightPx, setLineHeightPx] = useState(24);
  const [paddingTopPx, setPaddingTopPx] = useState(16);
  const [paddingBottomPx, setPaddingBottomPx] = useState(16);
  const [scrollHeightPx, setScrollHeightPx] = useState<number | null>(null);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const highlightLayerRef = useRef<HTMLDivElement>(null);
  const inlineLayerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const measureMetrics = () => {
    const el = textareaRef.current;
    if (!el) return;
    const style = window.getComputedStyle(el);
    const lh = parseFloat(style.lineHeight || '');
    const pt = parseFloat(style.paddingTop || '');
    const pb = parseFloat(style.paddingBottom || '');
    setLineHeightPx(Number.isFinite(lh) && lh > 0 ? lh : 24);
    setPaddingTopPx(Number.isFinite(pt) && pt >= 0 ? pt : 16);
    setPaddingBottomPx(Number.isFinite(pb) && pb >= 0 ? pb : 16);

    // Match background layer height to actual textarea layout for pixel-perfect sync.
    setScrollHeightPx(el.scrollHeight || null);
  };

  useLayoutEffect(() => {
    measureMetrics();
  }, []);

  useLayoutEffect(() => {
    // Update scroll metrics when content changes.
    measureMetrics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  useEffect(() => {
    const onResize = () => measureMetrics();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Resize logic
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !panelRef.current) return;
      const rect = panelRef.current.getBoundingClientRect();
      const newHeight = e.clientY - rect.top;
      setHeight(Math.max(320, newHeight)); // Min height 320px
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'row-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  // Sync scrolling between textarea and background layers
  const handleScroll = () => {
    if (textareaRef.current) {
      const scrollTop = textareaRef.current.scrollTop;
      if (lineNumbersRef.current) lineNumbersRef.current.scrollTop = scrollTop;
      if (highlightLayerRef.current) highlightLayerRef.current.scrollTop = scrollTop;
      if (inlineLayerRef.current) inlineLayerRef.current.scrollTop = scrollTop;
    }
  };

  // Auto-scroll to active line when it changes
  useEffect(() => {
    if (textareaRef.current && activeLine > 0) {
      const targetTop = (activeLine - 1) * lineHeightPx + paddingTopPx;
      const containerHeight = textareaRef.current.clientHeight;
      
      textareaRef.current.scrollTo({
         top: targetTop - containerHeight / 2 + lineHeightPx / 2,
         behavior: 'smooth'
      });
    }
  }, [activeLine, lineHeightPx, paddingTopPx]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const value = target.value;
      const newValue = value.substring(0, start) + "    " + value.substring(end);
      onCodeChange(newValue);
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      }, 0);
    }
  };

  const lines = code.split('\n');
  const lineCount = lines.length;
  const lineHeightClass = "leading-6";
  // Calculate total scrollable height to ensure sync (measured, not hardcoded)
  const totalHeight = scrollHeightPx ?? (lineCount * lineHeightPx + paddingTopPx + paddingBottomPx);

  const formatInlineValue = (val: any, maxLen = 72): string => {
    const truncate = (s: string) => (s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s);
    if (val === null) return 'null';
    if (val === undefined) return 'undefined';
    if (typeof val === 'string') return truncate(JSON.stringify(val));
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);

    if (Array.isArray(val)) {
      const len = val.length;
      const previewCount = len <= 12 ? len : 8;
      const preview = val.slice(0, previewCount).map((x) => formatInlineValue(x, 18)).join(', ');
      const suffix = len > previewCount ? ', …' : '';
      const body = `[${preview}${suffix}]`;
      return truncate(len > 12 ? `len=${len} ${body}` : body);
    }

    if (val && typeof val === 'object') {
      try {
        const keys = Object.keys(val);
        const previewKeys = keys.slice(0, 6);
        const parts = previewKeys.map((k) => `${k}: ${formatInlineValue((val as any)[k], 18)}`);
        const suffix = keys.length > previewKeys.length ? ', …' : '';
        return truncate(`{${parts.join(', ')}${suffix}}`);
      } catch {
        return truncate(String(val));
      }
    }

    return truncate(String(val));
  };

  const PY_KEYWORDS = new Set([
    'False', 'None', 'True',
    'and', 'as', 'assert', 'async', 'await',
    'break', 'class', 'continue',
    'def', 'del', 'elif', 'else', 'except',
    'finally', 'for', 'from', 'global', 'if',
    'import', 'in', 'is', 'lambda', 'nonlocal',
    'not', 'or', 'pass', 'raise', 'return',
    'try', 'while', 'with', 'yield',
  ]);

  const extractIdentifiers = (lineText: string): string[] => {
    const matches = lineText.match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
    const uniq = new Set<string>();
    for (const raw of matches) {
      if (PY_KEYWORDS.has(raw)) continue;
      // Ignore common typing / builtins that often appear in signatures.
      if (raw === 'List' || raw === 'Dict' || raw === 'Set' || raw === 'Tuple' || raw === 'Optional') continue;
      uniq.add(raw);
    }
    return Array.from(uniq);
  };

  const buildInlinePairs = () => {
    const cur = inlineVars || {};
    const prev = prevInlineVars || {};

    const lineText = activeLine > 0 && activeLine <= lines.length ? lines[activeLine - 1] : '';
    const referenced = extractIdentifiers(lineText);
    const referencedSet = new Set(referenced);

    const entriesAll = Object.entries(cur)
      .filter(([name]) => !name.startsWith('__'))
      .map(([name, value]) => {
        const curText = formatInlineValue(value);
        const prevHas = Object.prototype.hasOwnProperty.call(prev, name);
        const prevText = prevHas ? formatInlineValue((prev as any)[name]) : null;
        const changed = prevHas ? prevText !== curText : true;
        return { name, value, curText, prevText, prevHas, changed };
      });

    const referencedEntries = entriesAll.filter((x) => referencedSet.has(x.name));
    const entries = referencedEntries.length > 0 ? referencedEntries : entriesAll;

    entries.sort((a, b) => {
      const rank = (x: { name: string; changed: boolean }) => {
        if (x.name === 'self') return 0;
        if (x.changed) return 1;
        return 2;
      };
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      return a.name.localeCompare(b.name);
    });

    const maxItems = 10;
    const shown = entries.slice(0, maxItems);
    const hiddenCount = Math.max(0, entries.length - shown.length);

    return { shown, hiddenCount };
  };

  const inlinePairs = buildInlinePairs();

  return (
    <div 
      ref={panelRef}
      style={{ height: `${height}px` }}
      className="rounded-xl border border-slate-700 bg-slate-900 overflow-hidden font-mono text-sm shadow-2xl flex flex-col relative transition-all duration-75"
    >
      <div className="bg-slate-800 px-4 py-2 border-b border-slate-700 flex items-center justify-between shrink-0 select-none">
        <span className="text-xs font-semibold tracking-wide uppercase flex items-center gap-2 text-slate-300">
          <FileCode2 size={14} className="text-slate-400" />
          <span className="text-slate-200">Solution.py</span>
        </span>
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onCodeChange(defaultCode)}
            aria-label="Reset code"
            title="Reset code"
            className="text-slate-200 hover:text-white hover:bg-slate-700"
          >
            <RotateCcw size={16} />
          </Button>
        </div>
      </div>

      <div className="relative flex-1 bg-slate-900 overflow-hidden">
        {/* Highlight Layer */}
        <div ref={highlightLayerRef} className="absolute inset-0 pointer-events-none z-0 overflow-auto custom-scrollbar">
          <div
            className="relative"
            style={{ height: `${totalHeight}px`, paddingTop: `${paddingTopPx}px`, paddingBottom: `${paddingBottomPx}px` }}
          >
            {activeLine > 0 && (
              <div
                style={{ top: `${(activeLine - 1) * lineHeightPx + paddingTopPx}px`, height: `${lineHeightPx}px` }}
                className="absolute left-0 right-0 bg-slate-800/80 border-l-2 border-blue-500 transition-all duration-100"
              />
            )}
          </div>
        </div>

        {/* Inline Variables Layer (above textarea) */}
        <div ref={inlineLayerRef} className="absolute inset-0 pointer-events-none z-30 overflow-auto custom-scrollbar">
          <div
            className="relative"
            style={{ height: `${totalHeight}px`, paddingTop: `${paddingTopPx}px`, paddingBottom: `${paddingBottomPx}px` }}
          >
            {activeLine > 0 && inlinePairs.shown.length > 0 && (
              <div
                style={{ top: `${(activeLine - 1) * lineHeightPx + paddingTopPx}px` }}
                className="absolute right-3 max-w-md"
              >
                <div className="rounded-md border border-slate-700 bg-slate-900/90 px-2 py-1 text-[11px] text-slate-200 shadow-lg backdrop-blur">
                  <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                    {inlinePairs.shown.map((x) => (
                      <span key={x.name} className={x.changed ? 'font-semibold text-white' : ''}>
                        <span className="text-slate-400">{x.name}</span>
                        {x.prevHas && x.changed && x.prevText ? (
                          <span className="font-mono">
                            <span className="text-slate-500">: </span>
                            <span className="text-slate-300">{x.prevText}</span>
                            <span className="text-slate-500"> → </span>
                            <span>{x.curText}</span>
                          </span>
                        ) : (
                          <span className="font-mono">
                            <span className="text-slate-500">=</span>
                            <span>{x.curText}</span>
                          </span>
                        )}
                      </span>
                    ))}
                    {inlinePairs.hiddenCount > 0 && (
                      <span className="text-slate-500">+{inlinePairs.hiddenCount} more</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Line Numbers Layer */}
        <div ref={lineNumbersRef} className="absolute left-0 top-0 bottom-0 w-12 bg-slate-900 border-r border-slate-700 z-10 overflow-auto custom-scrollbar text-right text-slate-500 select-none pointer-events-none">
          <div style={{ height: `${totalHeight}px`, paddingTop: `${paddingTopPx}px`, paddingBottom: `${paddingBottomPx}px` }} className="px-2">
            {lines.map((_, i) => {
               const isCurrent = (i + 1) === activeLine;
               return (
                 <div key={i} style={{ height: `${lineHeightPx}px`, lineHeight: `${lineHeightPx}px` }} className={`${lineHeightClass} flex justify-end items-center pr-1 relative`}>
                   <span className={`${isCurrent ? 'text-slate-200 font-semibold' : ''}`}>{i + 1}</span>
                   {isCurrent && <ArrowRight size={12} className="text-blue-400 absolute -right-2 top-1.5" strokeWidth={3} />}
                 </div>
               )
            })}
          </div>
        </div>

        {/* Textarea Layer */}
        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onScroll={handleScroll}
          spellCheck={false}
          className={`
             absolute inset-0 h-full w-full pl-14 pr-4 pt-4 pb-4
             bg-transparent text-slate-100 resize-none outline-none caret-blue-300
             font-mono text-sm ${lineHeightClass}
             custom-scrollbar z-20 whitespace-pre
          `}
        />
      </div>

      <div 
        onMouseDown={() => setIsResizing(true)}
        className="h-4 bg-slate-800 border-t border-slate-700 flex items-center justify-center cursor-row-resize hover:bg-slate-700 transition-colors shrink-0 z-50 group"
        title="Drag to resize"
      >
        <GripHorizontal size={16} className="text-slate-500 group-hover:text-slate-300" />
      </div>
    </div>
  );
};

export default CodePanel;
