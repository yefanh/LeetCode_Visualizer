'use client';

import * as React from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';

type WhiteboardProps = {
  children: React.ReactNode;
  className?: string;
  showToolbar?: boolean;
  theme?: 'blue' | 'slate';
};

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export default function Whiteboard({ children, className, showToolbar = true, theme = 'blue' }: WhiteboardProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const draggingRef = React.useRef(false);
  const lastRef = React.useRef<{ x: number; y: number } | null>(null);

  const [scale, setScale] = React.useState(1);
  const [offset, setOffset] = React.useState({ x: 24, y: 24 });

  const setScaleAtCenter = (next: number) => {
    setScale(clamp(next, 0.25, 2.5));
  };

  const reset = () => {
    setScale(1);
    setOffset({ x: 24, y: 24 });
  };

  const isScrollable = (el: HTMLElement) => {
    const style = window.getComputedStyle(el);
    const overflowX = style.overflowX;
    const overflowY = style.overflowY;
    const canScrollX = (overflowX === 'auto' || overflowX === 'scroll') && el.scrollWidth > el.clientWidth;
    const canScrollY = (overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight;
    return canScrollX || canScrollY;
  };

  const hasScrollableAncestor = (target: EventTarget | null) => {
    const root = containerRef.current;
    let el = (target as HTMLElement | null) ?? null;
    while (el && root && el !== root) {
      if (el instanceof HTMLElement && isScrollable(el)) return true;
      el = el.parentElement;
    }
    return false;
  };

  const onWheel = (e: React.WheelEvent) => {
    // If the user is interacting with a scrollable child (e.g., horizontal array strip),
    // let the browser handle scrolling instead of zooming the whiteboard.
    if (hasScrollableAncestor(e.target)) return;

    // Zoom towards cursor
    const el = containerRef.current;
    if (!el) return;
    e.preventDefault();

    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.08 : 1 / 1.08;
    const nextScale = clamp(scale * zoomFactor, 0.25, 2.5);

    // Keep the point under cursor stable
    setOffset((prev) => {
      const x = px - ((px - prev.x) * nextScale) / scale;
      const y = py - ((py - prev.y) * nextScale) / scale;
      return { x, y };
    });
    setScale(nextScale);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    // Only pan with primary button
    if (e.button !== 0) return;
    draggingRef.current = true;
    lastRef.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current || !lastRef.current) return;
    const dx = e.clientX - lastRef.current.x;
    const dy = e.clientY - lastRef.current.y;
    lastRef.current = { x: e.clientX, y: e.clientY };
    setOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    draggingRef.current = false;
    lastRef.current = null;
    try {
      (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  return (
    <div className={className}>
      <div
        ref={containerRef}
        className={
          'relative h-full w-full overflow-hidden rounded-xl ' +
          (theme === 'slate'
            ? 'border border-slate-700 bg-slate-900/40 '
            : 'border border-blue-900 bg-[#172554] ') +
          // subtle grid
          (theme === 'slate'
            ? ' bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] '
            : ' bg-[linear-gradient(to_right,rgba(255,255,255,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.1)_1px,transparent_1px)] ') +
          ' bg-size-[40px_40px]'
        }
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        {showToolbar && (
          <div className="absolute right-3 top-3 z-20 flex items-center gap-2 rounded-lg border border-white/10 bg-white/90 px-2 py-2 backdrop-blur">
            <div className="px-1 text-xs tabular-nums text-slate-700">{Math.round(scale * 100)}%</div>
            <Button variant="outline" size="icon" onClick={() => setScaleAtCenter(scale / 1.15)} aria-label="Zoom out">
              <Minus size={16} />
            </Button>
            <Button variant="outline" size="icon" onClick={() => setScaleAtCenter(scale * 1.15)} aria-label="Zoom in">
              <Plus size={16} />
            </Button>
            <Button variant="outline" size="icon" onClick={reset} aria-label="Reset view">
              <RotateCcw size={16} />
            </Button>
          </div>
        )}

        <div
          className="absolute left-0 top-0 will-change-transform cursor-grab active:cursor-grabbing"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: '0 0',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
