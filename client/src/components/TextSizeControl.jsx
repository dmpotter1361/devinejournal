import { useEffect, useRef, useState } from 'react';
import { getTextScale, setTextScale, MIN, MAX, STEP } from '../lib/textscale';
import './TextSizeControl.css';

// A little accessibility control in the header: A− / A+ to grow or shrink the
// whole app's text, live and remembered on this device. Built for Debbie.
export default function TextSizeControl() {
  const [open, setOpen] = useState(false);
  const [scale, setScale] = useState(getTextScale);
  const wrapRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const bump = (dir) => setScale(setTextScale(scale + dir * STEP));

  return (
    <div className="ts-wrap" ref={wrapRef}>
      <button
        className="ts-btn"
        onClick={() => setOpen(o => !o)}
        title="Text size"
        aria-label="Text size"
      >
        <span className="ts-a-small">A</span><span className="ts-a-big">A</span>
      </button>
      {open && (
        <div className="ts-pop" role="dialog" aria-label="Text size">
          <p className="ts-pop-title">Text size</p>
          <div className="ts-controls">
            <button
              className="ts-step"
              onClick={() => bump(-1)}
              disabled={scale <= MIN + 1e-9}
              aria-label="Smaller text"
            >A−</button>
            <span className="ts-pct">{Math.round(scale * 100)}%</span>
            <button
              className="ts-step"
              onClick={() => bump(1)}
              disabled={scale >= MAX - 1e-9}
              aria-label="Larger text"
            >A+</button>
          </div>
          {scale !== 1 && (
            <button className="ts-reset" onClick={() => setScale(setTextScale(1))}>Reset to normal</button>
          )}
        </div>
      )}
    </div>
  );
}
