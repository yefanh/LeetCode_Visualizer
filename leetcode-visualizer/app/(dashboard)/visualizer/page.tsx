'use client';

import { useEffect } from 'react';

import App from '../../../App';
import { useVisualizerStore } from '../../../stores/visualizer-store';

export default function VisualizerPage() {
  const hydrateFromLocalStorage = useVisualizerStore(s => s.hydrateFromLocalStorage);
  const tryHydrateFromLastRun = useVisualizerStore(s => s.tryHydrateFromLastRun);

  useEffect(() => {
    const restored = tryHydrateFromLastRun();
    if (!restored) hydrateFromLocalStorage();
  }, [tryHydrateFromLastRun, hydrateFromLocalStorage]);

  return <App />;
}
