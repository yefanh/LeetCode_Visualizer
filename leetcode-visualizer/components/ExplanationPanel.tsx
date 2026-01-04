"use client";

import React from 'react';
import { SimulationStep } from '../types';

interface ExplanationPanelProps {
  step: SimulationStep;
}

const ExplanationPanel: React.FC<ExplanationPanelProps> = ({ step }) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Step</div>
        <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
          {step.id}
        </span>
      </div>

      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
        {step.description || '—'}
      </p>
    </div>
  );
};

export default ExplanationPanel;