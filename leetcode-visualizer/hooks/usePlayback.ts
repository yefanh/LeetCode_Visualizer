'use client';

import * as React from 'react';

type SetIsPlaying = (playing: boolean) => void;

type SetCurrentStepIndex = (index: number | ((prev: number) => number)) => void;

export function usePlayback(opts: {
  isPlaying: boolean;
  isFinished: boolean;
  stepsLength: number;
  speed: number;
  setIsPlaying: SetIsPlaying;
  setCurrentStepIndex: SetCurrentStepIndex;
}) {
  const { isPlaying, isFinished, stepsLength, speed, setIsPlaying, setCurrentStepIndex } = opts;
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (isPlaying && !isFinished && stepsLength > 0) {
      timerRef.current = window.setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev >= stepsLength - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, speed);
    } else {
      if (timerRef.current) window.clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [isPlaying, isFinished, stepsLength, speed, setCurrentStepIndex, setIsPlaying]);
}
