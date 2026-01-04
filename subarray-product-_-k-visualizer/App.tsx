import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sparkles, Terminal } from 'lucide-react';
import { generateSimulation } from './utils/simulator';
import { generateTestCase } from './services/geminiService';
import { SimulationStep, PlaybackSpeed } from './types';
import CodeDisplay from './components/CodeDisplay';
import ArrayVisualizer from './components/ArrayVisualizer';
import Controls from './components/Controls';

const App: React.FC = () => {
  const [inputVal, setInputVal] = useState("10, 5, 2, 6; 100");
  const [steps, setSteps] = useState<SimulationStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(PlaybackSpeed.NORMAL);
  const [isGenerating, setIsGenerating] = useState(false);

  // Initialize simulation when input changes
  useEffect(() => {
    const newSteps = generateSimulation(inputVal);
    setSteps(newSteps);
    setCurrentStepIndex(0);
    setIsPlaying(false);
  }, [inputVal]);

  // Playback timer
  const timerRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const play = useCallback(() => {
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentStepIndex(prev => {
          if (prev < steps.length - 1) {
            return prev + 1;
          } else {
            stop();
            return prev;
          }
        });
      }, speed);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
        if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, steps.length, speed, stop]);

  // Handlers
  const handleStepForward = () => {
    stop();
    setCurrentStepIndex(prev => Math.min(prev + 1, steps.length - 1));
  };

  const handleStepBack = () => {
    stop();
    setCurrentStepIndex(prev => Math.max(prev - 1, 0));
  };

  const handleReset = () => {
    stop();
    setCurrentStepIndex(0);
  };

  const handleGenerateCase = async () => {
    setIsGenerating(true);
    stop();
    const newCase = await generateTestCase();
    setInputVal(newCase);
    setIsGenerating(false);
  };

  const currentStep = steps[currentStepIndex];

  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-100 font-sans selection:bg-blue-500/30">
      
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 sticky top-0 z-20 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg">
            <Terminal size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Subarray Product
            </h1>
            <p className="text-xs text-slate-400 font-mono">Count Subarrays &lt; K</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
             <input 
                type="text" 
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="10, 5, 2, 6; 100"
             />
             <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 pointer-events-none">nums; k</div>
          </div>
          <button 
            onClick={handleGenerateCase}
            disabled={isGenerating}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 text-white rounded-lg text-sm font-medium transition-all"
          >
            {isGenerating ? (
                <span className="animate-spin">⌛</span>
            ) : (
                <Sparkles size={16} />
            )}
            <span className="hidden sm:inline">AI Case</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Left Panel: Code */}
        <section className="w-full md:w-5/12 p-4 h-[40vh] md:h-auto overflow-hidden">
           {currentStep && <CodeDisplay currentLine={currentStep.line} />}
        </section>

        {/* Right Panel: Visualization */}
        <section className="w-full md:w-7/12 bg-slate-900/50 p-4 flex flex-col gap-4 overflow-y-auto">
           
           {/* Info / Description Card */}
           <div className="bg-gradient-to-r from-slate-800 to-slate-800/50 border border-slate-700 rounded-xl p-6 shadow-lg min-h-[100px] flex items-center">
             {currentStep ? (
               <div className="w-full">
                  <div className="flex items-center gap-2 mb-2">
                     <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-900/50 text-blue-300 border border-blue-800 uppercase tracking-wide">
                        Line {currentStep.line}
                     </span>
                     <h3 className="text-lg font-medium text-slate-200">{currentStep.description}</h3>
                  </div>
                  {isPlaying && (
                    <div className="h-1 w-full bg-slate-700/30 rounded-full mt-2 overflow-hidden">
                        <div className="h-full bg-blue-500/50 w-0 animate-[loading_1s_ease-in-out_infinite]"></div>
                    </div>
                  )}
               </div>
             ) : (
                <span className="text-slate-500">Initialize simulation...</span>
             )}
           </div>

           {/* Array Visualizer */}
           <div className="flex-1 flex min-h-[300px]">
             {currentStep && (
               <ArrayVisualizer 
                  nums={currentStep.nums}
                  k={currentStep.k}
                  left={currentStep.left}
                  right={currentStep.right}
                  prod={currentStep.prod}
                  ans={currentStep.ans}
                  highlightIndices={currentStep.highlightIndices}
                  action={currentStep.action}
               />
             )}
           </div>
        </section>
      </main>

      {/* Footer Controls */}
      <Controls 
         isPlaying={isPlaying}
         onPlayPause={isPlaying ? stop : play}
         onStepForward={handleStepForward}
         onStepBack={handleStepBack}
         onReset={handleReset}
         speed={speed}
         setSpeed={setSpeed}
         canStepBack={currentStepIndex > 0}
         canStepForward={currentStepIndex < steps.length - 1}
         progress={(currentStepIndex / (steps.length - 1)) * 100}
      />
    </div>
  );
};

export default App;
