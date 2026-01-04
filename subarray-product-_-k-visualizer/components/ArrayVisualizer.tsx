import React from 'react';
import { ArrowUp, ArrowDown, Calculator, Target } from 'lucide-react';

interface ArrayVisualizerProps {
  nums: number[];
  k: number;
  left: number;
  right: number;
  prod: number;
  ans: number;
  highlightIndices: number[];
  action: 'init' | 'expand' | 'check' | 'shrink' | 'count' | 'done' | 'none';
}

const VarCard = ({ label, value, highlight, color = "text-white", icon: Icon }: any) => (
  <div className={`
    flex flex-col p-3 rounded-lg border transition-all duration-300 min-w-[100px]
    ${highlight ? 'bg-blue-900/40 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.2)] scale-105' : 'bg-slate-900/60 border-slate-700'}
  `}>
    <div className="flex items-center gap-2 mb-1">
      {Icon && <Icon size={14} className="text-slate-400" />}
      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{label}</span>
    </div>
    <div className={`text-xl font-mono font-bold ${color}`}>
      {value}
    </div>
  </div>
);

const ArrayVisualizer: React.FC<ArrayVisualizerProps> = ({ 
  nums, k, left, right, prod, ans, highlightIndices, action 
}) => {
  
  const isValid = prod < k;
  
  // Dimensions for the visualizer
  const ITEM_WIDTH = 48; // w-12
  const GAP_WIDTH = 12;  // space-x-3 => 0.75rem = 12px
  const PITCH = ITEM_WIDTH + GAP_WIDTH;

  return (
    <div className="flex-1 bg-slate-800 p-4 md:p-6 rounded-xl border border-slate-700 flex flex-col gap-6 relative overflow-hidden">
      
      {/* 1. Variable Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
         <VarCard 
            label="Product (prod)" 
            value={prod} 
            highlight={action === 'expand' || action === 'shrink'} 
            color={!isValid && right !== -1 ? "text-red-400" : "text-green-400"}
            icon={Calculator}
         />
         <VarCard 
            label="Target (k)" 
            value={k} 
            highlight={action === 'check'}
            icon={Target}
         />
         <VarCard 
            label="Count (ans)" 
            value={ans} 
            highlight={action === 'count'} 
            color="text-yellow-400"
         />
         <VarCard 
             label="Left Pointer"
             value={left}
             highlight={action === 'shrink'}
         />
      </div>

      {/* 2. Array & Window Visualization */}
      {/* Added overflow-x-auto to parent to allow scrolling for large arrays */}
      <div className="flex-1 bg-slate-900/30 rounded-xl border border-dashed border-slate-700/50 relative overflow-hidden flex flex-col">
          <div className="absolute top-2 left-3 text-xs text-slate-500 font-mono font-semibold">nums array</div>
          
          <div className="flex-1 overflow-x-auto flex items-center justify-center p-8 custom-scrollbar">
             {/* Container for the array track */}
             <div className="relative">
                
                {/* Pointers Row (Above) - LEFT */}
                <div className="flex space-x-3 h-10 mb-2">
                    {nums.map((_, idx) => (
                       <div key={`ptr-l-${idx}`} className="w-12 flex-shrink-0 flex justify-center items-end">
                          {idx === left && (
                             <div className="flex flex-col items-center animate-bounce transition-all duration-300">
                                <span className="text-[10px] font-bold text-red-400 leading-none mb-1">left</span>
                                <ArrowDown size={20} className="text-red-500 drop-shadow-md" />
                             </div>
                          )}
                       </div>
                    ))}
                </div>

                {/* Boxes Row */}
                <div className="flex space-x-3 relative py-2">
                    
                    {/* Window Highlight Overlay */}
                    {right !== -1 && left <= right && (
                       <div 
                           className={`absolute -top-1 -bottom-1 rounded-xl border-2 transition-all duration-300 pointer-events-none z-0
                              ${isValid ? 'bg-green-500/20 border-green-500/60 shadow-[0_0_20px_rgba(34,197,94,0.2)]' : 'bg-red-500/20 border-red-500/60 shadow-[0_0_20px_rgba(239,68,68,0.2)]'}
                           `}
                           style={{
                               // Box width 48 (w-12), Gap 12 (space-x-3). Total pitch 60.
                               // Visual Padding: 8px on each side.
                               left: `${left * PITCH - 8}px`, 
                               width: `${(right - left + 1) * PITCH - GAP_WIDTH + 16}px`
                           }}
                       >
                           {/* Label for Window Product */}
                           <div className={`
                               absolute -bottom-8 left-1/2 -translate-x-1/2 text-[10px] font-mono font-bold px-2 py-0.5 rounded whitespace-nowrap shadow-sm
                               ${isValid ? 'bg-green-900 text-green-300 border border-green-700' : 'bg-red-900 text-red-300 border border-red-700'}
                           `}>
                               {isValid ? 'Prod < k' : 'Prod ≥ k'}
                           </div>
                       </div>
                    )}

                    {nums.map((num, idx) => {
                        const inWindow = idx >= left && idx <= right;
                        const isRight = idx === right;
                        const isHighlighted = highlightIndices.includes(idx);
                        
                        return (
                            <div key={idx} className="relative z-10 flex flex-col items-center flex-shrink-0">
                                <div className={`
                                   w-12 h-12 flex items-center justify-center rounded-lg text-lg font-mono font-bold border-2 shadow-lg transition-all duration-300
                                   ${isHighlighted 
                                      ? 'scale-110 border-orange-400 bg-slate-700 text-orange-100 z-20' 
                                      : inWindow 
                                        ? 'bg-slate-800 border-slate-500 text-white' 
                                        : 'bg-slate-900 border-slate-800 text-slate-500'
                                   }
                                   ${isRight && !isHighlighted ? 'border-blue-400 text-blue-100' : ''}
                                `}>
                                    {num}
                                </div>
                                <div className="text-[10px] text-slate-600 mt-2 font-mono">{idx}</div>
                            </div>
                        );
                    })}
                </div>

                {/* Pointers Row (Below) - RIGHT */}
                <div className="flex space-x-3 h-10 mt-2">
                    {nums.map((_, idx) => (
                       <div key={`ptr-r-${idx}`} className="w-12 flex-shrink-0 flex justify-center items-start">
                          {idx === right && (
                             <div className="flex flex-col items-center transition-all duration-300">
                                <ArrowUp size={20} className="text-blue-500 drop-shadow-md" />
                                <span className="text-[10px] font-bold text-blue-400 leading-none mt-1">right</span>
                             </div>
                          )}
                       </div>
                    ))}
                </div>
             </div>
          </div>
      </div>
      
      {/* 3. Logic Explanation Footer */}
      <div className="bg-slate-900/60 p-4 rounded-lg border border-slate-700/50 min-h-[60px] flex items-center justify-center text-center backdrop-blur-sm">
          {action === 'count' && (
              <span className="text-yellow-200 text-sm animate-pulse">
                  Found <span className="font-bold bg-yellow-900/50 px-1 rounded">{right - left + 1}</span> valid subarrays ending at index {right}.
                  <br/><span className="text-yellow-500/70 text-xs">(indices {left} to {right})</span>
              </span>
          )}
          {action === 'check' && !isValid && (
              <span className="text-red-300 text-sm">
                  Product <span className="font-mono font-bold">{prod}</span> ≥ k ({k}). 
                  <br/><span className="text-red-400/70 text-xs">Window invalid. Must shrink from left.</span>
              </span>
          )}
          {action === 'check' && isValid && (
              <span className="text-green-300 text-sm">
                  Product <span className="font-mono font-bold">{prod}</span> &lt; k ({k}). 
                  <br/><span className="text-green-400/70 text-xs">Window valid!</span>
              </span>
          )}
           {action === 'shrink' && (
              <span className="text-orange-200 text-sm">
                  Dividing by nums[{left}]. Left pointer moves.
              </span>
          )}
           {action === 'expand' && (
              <span className="text-blue-200 text-sm">
                  Multiplying by nums[{right}]. Window expands right.
              </span>
          )}
          {action === 'done' && (
              <span className="text-green-400 font-bold text-lg">
                  Algorithm Finished! Total Answer: {ans}
              </span>
          )}
          {action === 'init' && (
              <span className="text-slate-400 text-sm">
                  Initializing variables...
              </span>
          )}
      </div>

    </div>
  );
};

export default ArrayVisualizer;
