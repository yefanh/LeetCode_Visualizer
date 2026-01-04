"use client";

import React from 'react';
import { HighlightInfo } from '../../types';

interface GenericArrayProps {
  data: any[];
  highlights: HighlightInfo[];
  label?: string;
}

const GenericArray: React.FC<GenericArrayProps> = ({ data, highlights, label }) => {
  const shouldScroll = data.length > 20;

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
    <div className={`flex flex-col ${shouldScroll ? 'w-full' : ''}`}>
      {label && (
        <h3 className="mb-2 text-sm font-bold text-blue-100 drop-shadow-md">
          {label}
        </h3>
      )}
      <div
        className={
          `flex min-h-[72px] flex-nowrap items-center gap-2 p-2 ` +
          (shouldScroll ? 'w-full overflow-x-auto' : 'overflow-visible')
        }
      >
        {data.map((val, idx) => {
          const hls = highlights.filter(h => h.indices.includes(idx));
          const changeHl = hls.find(h => h.color === 'yellow');
          const pointerHl = hls.find(h => h.color !== 'yellow');
          
          // Default style: White block with dark text
          let bgClass = "bg-white";
          let textClass = "text-slate-900";
          let borderClass = "border-transparent";
          let ringClass = "shadow-md";
          let scaleClass = "";

          // Apply change highlight (background)
          if (changeHl) {
            bgClass = "bg-amber-400";
            textClass = "text-amber-950 font-bold";
            ringClass = "ring-4 ring-amber-400/30 shadow-lg";
            scaleClass = "scale-110 z-10";
          }

          // Apply pointer highlight (ring/border) - overrides change ring if present
          if (pointerHl) {
            scaleClass = "scale-110 z-10";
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
            <div key={idx} className={`flex flex-col items-center gap-1 transition-transform duration-200 ${scaleClass} flex-none`}>
              <div 
                className={`
                  w-12 h-12 md:w-14 md:h-14 flex items-center justify-center 
                  rounded-lg border font-mono text-base md:text-lg
                  ${bgClass} ${textClass} ${borderClass} ${ringClass}
                `}
              >
                {formatValue(val)}
              </div>
              <div className="h-4 w-full flex justify-center relative">
                 <span className="text-xs text-blue-200 font-mono tabular-nums">{idx}</span>
                 {pointerHl && pointerHl.label && (
                    <span className={`
                        absolute top-5 text-xs font-bold whitespace-nowrap px-1.5 py-0.5 rounded bg-slate-900/80 text-white shadow-sm z-20
                    `}>
                      {pointerHl.label}
                    </span>
                 )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default GenericArray;
