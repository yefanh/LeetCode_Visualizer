import React, { useMemo } from 'react';
import { PYTHON_CODE } from '../utils/simulator';

interface CodeDisplayProps {
  currentLine: number;
}

const CodeDisplay: React.FC<CodeDisplayProps> = ({ currentLine }) => {
  const lines = useMemo(() => PYTHON_CODE.split('\n'), []);

  return (
    <div className="bg-[#1e1e1e] rounded-xl overflow-hidden shadow-2xl border border-slate-700 h-full flex flex-col">
      <div className="flex items-center px-4 py-2 bg-[#252526] border-b border-[#3e3e42]">
        <div className="flex space-x-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
        </div>
        <span className="ml-4 text-xs text-slate-400 font-mono">solution.py</span>
      </div>
      <div className="p-4 overflow-auto flex-1 font-mono text-sm leading-6">
        {lines.map((line, idx) => {
          const lineNumber = idx + 1;
          const isActive = lineNumber === currentLine;
          
          return (
            <div 
              key={idx} 
              className={`flex group transition-colors duration-200 ${isActive ? 'bg-[#37373d]' : ''}`}
            >
              <span className={`w-8 text-right pr-3 select-none ${isActive ? 'text-slate-200 font-bold' : 'text-slate-600'}`}>
                {lineNumber}
              </span>
              <pre className="flex-1 text-slate-300 whitespace-pre">
                <span dangerouslySetInnerHTML={{ __html: syntaxHighlight(line) }} />
              </pre>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const syntaxHighlight = (code: string) => {
  // Regex for the new snippet
  const tokenRegex = /(".*?"|#.*$|\b(?:def|class|return|if|else|elif|for|in|and|or|not|while)\b|\b(?:self|nums|k|left|right|ans|prod|enumerate|int|List)\b|\b(?:Solution)\b|\b(?:numSubarrayProductLessThanK)\b)/gm;

  const parts = code.split(tokenRegex);

  return parts.map(part => {
    if (!part) return '';

    if (/^#/.test(part)) {
      return `<span class="text-slate-500 italic">${part}</span>`;
    }
    if (/^".*?"$/.test(part)) {
      return `<span class="text-green-300">${part}</span>`;
    }
    if (/^(def|class|return|if|else|elif|for|in|and|or|not|while)$/.test(part)) {
      return `<span class="text-pink-400">${part}</span>`;
    }
    if (/^(self|nums|k|left|right|ans|prod|enumerate|int|List)$/.test(part)) {
      return `<span class="text-orange-300">${part}</span>`;
    }
    if (/^(Solution)$/.test(part)) {
      return `<span class="text-yellow-300">${part}</span>`;
    }
    if (/^(numSubarrayProductLessThanK)$/.test(part)) {
      return `<span class="text-blue-300">${part}</span>`;
    }
    
    return part.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }).join('');
};

export default CodeDisplay;
