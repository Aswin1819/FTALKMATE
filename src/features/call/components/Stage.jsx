import { useLayoutEffect, useRef, useState } from 'react';
import VideoTile from './VideoTile';

/**
 * Picks the column count that makes tiles as large as possible inside the
 * available box while keeping roughly 16:10 tiles.
 */
function useBestGrid(count) {
  const ref = useRef(null);
  const [cols, setCols] = useState(1);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const compute = () => {
      const { width, height } = el.getBoundingClientRect();
      const gap = 12;
      let best = 1; let bestArea = 0;
      for (let c = 1; c <= Math.max(1, count); c += 1) {
        const rows = Math.ceil(count / c);
        const w = (width - gap * (c - 1)) / c;
        const h = (height - gap * (rows - 1)) / rows;
        const tileW = Math.min(w, h * 1.6);
        const area = tileW * (tileW / 1.6);
        if (area > bestArea) { bestArea = area; best = c; }
      }
      setCols(best);
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count]);

  return [ref, cols];
}

export default function Stage({ tiles, screenTile }) {
  const [gridRef, cols] = useBestGrid(tiles.length);
  const [pipCorner, setPipCorner] = useState('br');

  if (screenTile) {
    return (
      <div className="flex h-full min-h-0 flex-col gap-3 lg:flex-row">
        <VideoTile {...screenTile} isScreen className="min-h-0 flex-1" />
        <div className="flex shrink-0 gap-3 overflow-auto lg:w-56 lg:flex-col">
          {tiles.map((t) => <VideoTile key={t.participant.user_id} {...t} compact className="aspect-video w-48 shrink-0 lg:w-full" />)}
        </div>
      </div>
    );
  }

  // Two people: the other person gets the stage, you float in a corner (click to move it).
  if (tiles.length === 2) {
    const self = tiles.find((t) => t.isSelf) || tiles[1];
    const other = tiles.find((t) => t !== self);
    const corner = { br: 'bottom-4 right-4', bl: 'bottom-4 left-4', tr: 'top-4 right-4', tl: 'top-4 left-4' }[pipCorner];
    const next = { br: 'bl', bl: 'tl', tl: 'tr', tr: 'br' };
    return (
      <div ref={gridRef} className="relative h-full min-h-0">
        <VideoTile {...other} className="h-full w-full" />
        <button
          type="button"
          onClick={() => setPipCorner((c) => next[c])}
          title="Move your preview"
          className={`absolute z-10 w-40 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10 transition-all sm:w-56 ${corner}`}
        >
          <VideoTile {...self} compact className="aspect-video w-full" />
        </button>
      </div>
    );
  }

  return (
    <div ref={gridRef} className="grid h-full min-h-0 content-center gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {tiles.map((t) => (
        <VideoTile key={t.participant.user_id} {...t} className="aspect-[16/10] max-h-full w-full" />
      ))}
    </div>
  );
}
