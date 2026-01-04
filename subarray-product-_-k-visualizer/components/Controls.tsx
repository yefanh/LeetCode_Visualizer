import React from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw, FastForward } from 'lucide-react';
import { PlaybackSpeed } from '../types';

interface ControlsProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  onReset: () => void;
  speed: PlaybackSpeed;
  setSpeed: (speed: PlaybackSpeed) => void;
  canStepBack: boolean;
  canStepForward: boolean;
  progress: number;
}

const Controls: React.FC<ControlsProps> = ({ 
  isPlaying, 
  onPlayPause, 
  onStepForward, 
  onStepBack, 
  onReset,
  speed,
  setSpeed,
  canStepBack,
  canStepForward,
  progress
}) => {
  return (
    <div className="bg-slate-800 border-t border-slate-700 p-4 sticky bottom-0 z-10">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Progress Bar */}
        <div className="w-full md:w-1/3 flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400 w-12 text-right">{Math.round(progress)}%</span>
            <div className="flex-1 bg-slate-700 h-2 rounded-full overflow-hidden">
                <div 
                    className="bg-blue-500 h-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>

        {/* Main Buttons */}
        <div className="flex items-center gap-2">
          <button 
            onClick={onReset}
            className="p-2 rounded-full hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            title="Reset"
          >
            <RotateCcw size={20} />
          </button>
          
          <button 
            onClick={onStepBack}
            disabled={!canStepBack}
            className="p-2 rounded-full hover:bg-slate-700 text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
            title="Step Back"
          >
            <SkipBack size={24} />
          </button>

          <button 
            onClick={onPlayPause}
            className="p-3 bg-blue-600 rounded-full hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all hover:scale-105 active:scale-95"
          >
            {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
          </button>

          <button 
            onClick={onStepForward}
            disabled={!canStepForward}
            className="p-2 rounded-full hover:bg-slate-700 text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
            title="Step Forward"
          >
            <SkipForward size={24} />
          </button>
        </div>

        {/* Speed Control */}
        <div className="flex items-center gap-2 bg-slate-900/50 p-1 rounded-lg border border-slate-700">
            <FastForward size={16} className="text-slate-500 ml-2" />
            <div className="flex">
                <button 
                    onClick={() => setSpeed(PlaybackSpeed.SLOW)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${speed === PlaybackSpeed.SLOW ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                >
                    1x
                </button>
                <button 
                    onClick={() => setSpeed(PlaybackSpeed.NORMAL)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${speed === PlaybackSpeed.NORMAL ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                >
                    2x
                </button>
                <button 
                    onClick={() => setSpeed(PlaybackSpeed.FAST)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${speed === PlaybackSpeed.FAST ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                >
                    5x
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Controls;
