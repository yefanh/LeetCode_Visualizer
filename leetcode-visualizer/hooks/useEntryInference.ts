'use client';

import * as React from 'react';

export type EntryInfo = {
  params: string[];
  entryLabel: string | null;
  ambiguous: boolean;
};

export function inferEntryInfoFromCode(source: string): EntryInfo {
  const stripComments = (s: string) => s.replace(/#.*$/gm, '');

  const leadingIndent = (line: string) => {
    const m = line.match(/^[\t ]*/);
    return m ? m[0].length : 0;
  };

  const parseParamList = (raw: string) => {
    return raw
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => p.replace(/:.*/, '').replace(/=.*/, '').trim())
      .filter((p) => p && p !== 'self' && p !== '*' && p !== '**');
  };

  const cleaned = stripComments(source);

  const solveMatch = cleaned.match(/^\s*def\s+solve\s*\(([^)]*)\)\s*(?:->\s*[^:]+)?\s*:/m);
  if (solveMatch) {
    const params = parseParamList(solveMatch[1]);
    return { params, entryLabel: 'solve', ambiguous: false };
  }

  // Look for Solution class public methods (only inside class Solution block)
  const lines = cleaned.split(/\r?\n/);
  const solutionLineIndex = lines.findIndex((l) => /^\s*class\s+Solution\b.*:\s*$/.test(l));
  if (solutionLineIndex !== -1) {
    const classIndent = leadingIndent(lines[solutionLineIndex]);
    const methodMatches: Array<{ name: string; rawParams: string }> = [];

    for (let i = solutionLineIndex + 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim()) continue;

      const indent = leadingIndent(line);
      if (indent <= classIndent) break;

      const m = line.match(/^\s*def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:->\s*[^:]+)?\s*:/);
      if (!m) continue;
      if (m[1].startsWith('_')) continue;
      methodMatches.push({ name: m[1], rawParams: m[2] });
    }

    if (methodMatches.length === 1) {
      const params = parseParamList(methodMatches[0].rawParams);
      return { params, entryLabel: `Solution.${methodMatches[0].name}`, ambiguous: false };
    }
    if (methodMatches.length > 1) {
      return { params: [], entryLabel: 'Solution', ambiguous: true };
    }
  }

  // Single top-level function
  const topFns = [...cleaned.matchAll(/^\s*def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:->\s*[^:]+)?\s*:/gm)].filter(
    (m) => m[1] !== 'solve' && !m[1].startsWith('_'),
  );

  if (topFns.length === 1) {
    const params = parseParamList(topFns[0][2]);
    return { params, entryLabel: topFns[0][1], ambiguous: false };
  }

  return { params: [], entryLabel: null, ambiguous: false };
}

export function buildTemplateText(params: string[]) {
  if (params.length === 0) return '';
  if (params.length === 1 && params[0] === 'inputs') {
    return '# inputs is a dict. Write any Python literals here.\n';
  }
  return params.map((p) => `${p} = None`).join('\n');
}

export function useEntryInference(code: string) {
  return React.useMemo(() => inferEntryInfoFromCode(code), [code]);
}
