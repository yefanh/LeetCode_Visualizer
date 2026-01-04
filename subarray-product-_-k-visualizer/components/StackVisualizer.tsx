import React from 'react';

interface StackVisualizerProps {
  stack: string[];
  cur: string;
  highlight: 'stack' | 'cur' | 'none';
}

const StackVisualizer: React.FC<StackVisualizerProps> = ({ stack, cur, highlight }) => {
  return (
    <div className="flex flex-col md:flex-row gap-4 h-full">
      {/* Current Variable Display */}
      <div className="flex-1 bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col">
        <div className="text-xs text-slate-400 mb-4 font-semibold uppercase tracking-wider">
          Variable: <span className="text-orange-300 font-mono">cur</span>
        </div>
        
        <div className="flex-1 flex flex-col items-center justify-center">
          <div 
            className={`
              relative px-6 py-4 rounded-xl text-2xl font-mono border-2 transition-all duration-300
              ${highlight === 'cur' 
                ? 'bg-purple-900/30 border-purple-500 text-purple-200 shadow-lg shadow-purple-500/20' 
                : 'bg-slate-900 border-slate-600 text-slate-300'
              }
            `}
          >
             <span className="text-slate-500 mr-2 text-base align-middle">value:</span>
             "{cur}"
             {highlight === 'cur' && (
               <span className="absolute -top-3 -right-3 flex h-4 w-4">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                 <span className="relative inline-flex rounded-full h-4 w-4 bg-purple-500"></span>
               </span>
             )}
          </div>
          <div className="mt-4 text-sm text-slate-500 text-center">
            Accumulates characters until a '/' is found.
          </div>
        </div>
      </div>

      {/* Stack Display */}
      <div className="flex-1 bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col relative overflow-hidden">
        <div className="text-xs text-slate-400 mb-2 font-semibold uppercase tracking-wider flex justify-between items-center">
           <span>Data Structure: <span className="text-orange-300 font-mono">stack</span></span>
           <span className="text-[10px] bg-slate-700 px-2 py-0.5 rounded text-slate-300">{stack.length} items</span>
        </div>

        <div className="flex-1 flex flex-col-reverse justify-start items-center gap-2 overflow-y-auto p-2 min-h-[200px] bg-slate-900/50 rounded-lg border border-slate-700/50">
          {stack.length === 0 ? (
            <div className="text-slate-600 italic text-sm my-auto">Stack is empty</div>
          ) : (
            stack.map((item, idx) => (
              <div 
                key={`${idx}-${item}`}
                className={`
                  w-full text-center py-2 px-4 rounded-md font-mono text-sm border transition-all duration-500 animate-[fadeIn_0.3s_ease-out]
                  ${idx === stack.length - 1 && highlight === 'stack'
                    ? 'bg-green-900/40 border-green-500 text-green-200 scale-105' 
                    : 'bg-slate-700 border-slate-600 text-slate-200'
                  }
                `}
              >
                {item}
              </div>
            ))
          )}
        </div>
        <div className="mt-2 text-center text-[10px] text-slate-500 font-mono">Bottom of Stack</div>
      </div>
    </div>
  );
};

export default StackVisualizer;
