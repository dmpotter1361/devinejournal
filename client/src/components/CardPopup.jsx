import { useEffect, useRef, useState } from 'react';
import { prettify } from '../lib/prettify';
import './CardPopup.css';

/* ── A movable popup showing HER full card art + meaning — draggable by its bar.
   Shared by Card of the Day (Timeline) and tapping a card in a saved reading
   (EntryEditor), so the meaning looks the same everywhere she meets a card. ── */
export default function CardPopup({ card, onClose }) {
  const [pos, setPos] = useState(null); // {x,y} top-left once dragged; null = centered
  const drag = useRef(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onPointerDown = (e) => {
    // Don't start a drag when pressing the close button — pointer capture on the
    // bar would otherwise swallow the button's click and the popup never closes.
    if (e.target.closest('.card-pop-close')) return;
    const rect = e.currentTarget.parentElement.getBoundingClientRect();
    drag.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const w = window.innerWidth, h = window.innerHeight;
    setPos({
      x: Math.max(8, Math.min(e.clientX - drag.current.dx, w - 60)),
      y: Math.max(8, Math.min(e.clientY - drag.current.dy, h - 60)),
    });
  };
  const onPointerUp = (e) => {
    drag.current = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* noop */ }
  };

  const style = pos ? { left: pos.x, top: pos.y, transform: 'none' } : undefined;

  return (
    <div className="card-pop" style={style} role="dialog" aria-label={`${card.name} — card meaning`}>
      <div
        className="card-pop-bar"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <span className="card-pop-grip" aria-hidden="true">⠿</span>
        <span className="card-pop-title cinzel">{card.name}</span>
        <button type="button" className="card-pop-close" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <div className="card-pop-body">
        <img className="card-pop-art" src={card.image} alt={card.name} draggable="false" />
        <div className="card-pop-text">
          <div className="cod-keywords card-pop-kws">
            {card.keywords.split(',').map(k => <span key={k} className="cod-kw">{k.trim()}</span>)}
          </div>
          <p className="card-pop-brief">{card.brief}</p>
          {/* eslint-disable-next-line react/no-danger */}
          <div className="card-pop-desc" dangerouslySetInnerHTML={{ __html: prettify(card.description) }} />
        </div>
      </div>
    </div>
  );
}
