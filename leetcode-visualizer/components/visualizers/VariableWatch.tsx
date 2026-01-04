"use client";

import React from 'react';

interface VariableWatchProps {
  data: any;
  label: string;
  type: 'value' | 'map';
  compact?: boolean;
}

const VariableWatch: React.FC<VariableWatchProps> = ({ data, label, type, compact = false }) => {
  return (
    <div className={compact ? 'w-full' : 'flex flex-col mb-4 w-full'}>
      {/* If compact is true, label is handled by parent usually, but if we want to be safe: */}
      {/* Actually App.tsx passes label even if compact is true, but App.tsx renders a header. 
          Wait, App.tsx renders a header with the name. 
          So we might duplicate the label if we render it here.
          In App.tsx:
          <div className="truncate font-mono text-sm font-bold text-blue-100">{name}</div>
          {renderAutoVisualizer(name, value)}
          
          So App.tsx ALREADY renders the label.
          GenericArray/Grid render it again?
          In GenericArray: {label && <h3>{label}</h3>}
          
          So we have double labels.
          I should probably remove the label from App.tsx wrapper if the visualizer handles it.
          OR remove it from visualizer.
          
          Given GenericArray/Grid are "Generic", they should handle their own label.
          But VariableWatch is often used for simple values.
          
          Let's keep VariableWatch simple. If compact is true, assume label is handled externally or not needed.
          But wait, GenericArray uses label prop.
          
          Let's stick to the plan: Visualizers handle their own presentation.
          I will remove the label from App.tsx wrapper in a moment if I can, or just let it be double for now (one is header, one is internal).
          Actually, in App.tsx I kept the header:
          <div className="truncate font-mono text-sm font-bold text-blue-100">{name}</div>
          
          So I should probably NOT render label in VariableWatch if compact is true.
      */}
      
      {!compact && label && (
        <h3 className="text-blue-100 text-xs font-bold mb-1 tracking-wider drop-shadow-md">
          {label}
        </h3>
      )}
      
      {type === 'value' && (
        <div className="flex items-center">
           <div className="min-w-[3rem] px-3 py-2 rounded-lg bg-white text-slate-900 font-mono text-sm font-bold shadow-md text-center">
             {data === null ? <span className="text-slate-400 italic">null</span> : String(data)}
           </div>
        </div>
      )}

      {type === 'map' && (
        <div className="w-full font-mono text-xs">
          {!data || Object.keys(data).length === 0 ? (
            <span className="text-blue-300 italic">Empty</span>
          ) : (
            <div className="grid gap-2">
              {Object.entries(data).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/40 border border-blue-800/30 px-3 py-2">
                  <span className="text-blue-200 font-semibold">{k}</span>
                  <span className="px-2 py-1 rounded bg-white text-slate-900 font-bold shadow-sm min-w-[2rem] text-center">
                    {String(v)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default VariableWatch;