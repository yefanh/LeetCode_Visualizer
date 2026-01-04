import React from 'react';
import { ArrowUp } from 'lucide-react';

interface TapeVisualizerProps {
  path: string;
  currentIndex: number;
}

const TapeVisualizer: React.FC<TapeVisualizerProps> = ({ path, currentIndex }) => {
  const fullInput = path + "/";
  const chars = fullInput.split('');

  return (
    <div className="w-full bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col items-center overflow-hidden">
      <div className="text-xs text-slate-400 mb-2 w-full text-left font-semibold uppercase tracking-wider">Input Iterator (path + "/")</div>
      <div className="flex items-center overflow-x-auto w-full pb-4 px-2 no-scrollbar">
        <div className="flex space-x-2 mx-auto">
          {chars.map((char, idx) => {
            const isCurrent = idx === currentIndex;
            const isPast = idx < currentIndex;
            
            return (
              <div key={idx} className="flex flex-col items-center">
                <div 
                  className={`
                    w-10 h-10 flex items-center justify-center rounded-lg text-lg font-mono font-bold border-2 transition-all duration-300
                    ${isCurrent 
                      ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-500/50 scale-110' 
                      : isPast 
                        ? 'bg-slate-700 border-slate-600 text-slate-500' 
                        : 'bg-slate-800 border-slate-600 text-slate-300'
                    }
                  `}
                >
                  {char}
                </div>
                <div className={`mt-2 transition-opacity duration-300 ${isCurrent ? 'opacity-100 text-blue-400' : 'opacity-0'}`}>
                  <ArrowUp size={16} />
                </div>
                <div className="text-[10px] text-slate-500 mt-0 font-mono">{idx}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TapeVisualizer;
