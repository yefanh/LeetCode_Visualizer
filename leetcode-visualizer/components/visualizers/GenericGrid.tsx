"use client";

import React from 'react';
import { HighlightInfo } from '../../types';

interface GenericGridProps {
  data: any[][];
  highlights: HighlightInfo[];
  label?: string;
}

const GenericGrid: React.FC<GenericGridProps> = ({ data, highlights, label }) => {
  const m = data.length;
  const n = m > 0 ? Math.max(...data.map(r => r.length)) : 0;

  const formatValue = (val: any) => {
    if (val === null) return 'null';
    if (val === undefined) return 'undefined';
    if (typeof val === 'object') {
      try {
        return JSON.stringify(val);
      } catch {
        return String(val);
      }
    }
    return String(val);
  };

  return (
    <div className="flex w-full flex-col items-center">
      {label && (
        <h3 className="mb-2 self-start text-sm font-bold text-blue-100 drop-shadow-md">
          {label}
        </h3>
      )}
      <div 
        className="grid w-full gap-1 p-2"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      >
        {data.map((row, r) => (
          <React.Fragment key={r}>
            {row.map((val, c) => {
              // Find active highlights for this cell
              const hls = highlights.filter(h => h.indices[0] === r && h.indices[1] === c);
              const changeHl = hls.find(h => h.color === 'yellow');
              const pointerHl = hls.find(h => h.color !== 'yellow');
              
              let bgClass = "bg-white";
              let textClass = "text-slate-900";
              let borderClass = "border-transparent";
              let scaleClass = "";
              let ringClass = "shadow-sm";

              if (val !== null) {
                bgClass = "bg-white";
                textClass = "text-slate-900";
              }

              // Apply change highlight (background)
              if (changeHl) {
                bgClass = "bg-amber-400";
                textClass = "text-amber-950 font-bold";
                ringClass = "ring-4 ring-amber-400/30 shadow-lg";
                scaleClass = "z-10 scale-110";
              }

              // Apply pointer highlight (ring/border)
              if (pointerHl) {
                scaleClass = "z-10 scale-110";
                if (pointerHl.color === 'green') {
                  if (!changeHl) bgClass = "bg-emerald-500";
                  if (!changeHl) textClass = "text-white font-bold";
                  ringClass = "ring-4 ring-emerald-500/50 shadow-lg";
                } else if (pointerHl.color === 'red') {
                  if (!changeHl) bgClass = "bg-rose-500";
                  if (!changeHl) textClass = "text-white font-bold";
                  ringClass = "ring-4 ring-rose-500/50 shadow-lg";
                } else if (pointerHl.color === 'blue') {
                  if (!changeHl) bgClass = "bg-sky-500";
                  if (!changeHl) textClass = "text-white font-bold";
                  ringClass = "ring-4 ring-sky-500/50 shadow-lg";
                }
              }

              return (
                <div 
                  key={`${r}-${c}`}
                  className={`
                    aspect-square flex items-center justify-center rounded-lg border
                    transition-all duration-200 font-mono text-xs sm:text-sm md:text-base relative
                    ${bgClass} ${textClass} ${borderClass} ${scaleClass} ${ringClass}
                  `}
                >
                   {formatValue(val)}
                   {pointerHl && pointerHl.label && (
                     <span className={`
                        absolute -top-3 -right-2 text-[10px] px-1.5 py-0.5 rounded shadow-sm z-30 whitespace-nowrap font-bold
                        ${pointerHl.color === 'green' ? 'bg-emerald-100 text-emerald-900' : ''}
                        ${pointerHl.color === 'red' ? 'bg-rose-100 text-rose-900' : ''}
                        ${pointerHl.color === 'blue' ? 'bg-sky-100 text-sky-900' : ''}
                        ${!pointerHl.color ? 'bg-slate-800 text-white' : ''}
                     `}>
                       {pointerHl.label}
                     </span>
                   )}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default GenericGrid;
