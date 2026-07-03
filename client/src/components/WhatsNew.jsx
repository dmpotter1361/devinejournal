import { useEffect, useState } from 'react';
import { APP_VERSION, FEATURES, getSeenVersion, isNewer, markFeaturesSeen } from '../lib/appInfo';
import './WhatsNew.css';

// A friendly, flat catalogue of everything the journal can do. Anything added
// since she last opened this list is badged NEW. Opening it marks all as seen.
export default function WhatsNew({ onClose }) {
  // Capture what she'd seen BEFORE this open, so the NEW badges are meaningful,
  // then mark the current version as seen (clears the avatar dot).
  const [seenAtOpen] = useState(getSeenVersion);
  useEffect(() => { markFeaturesSeen(); }, []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="ne-overlay" onClick={onClose}>
      <div className="wn-modal" onClick={e => e.stopPropagation()} role="dialog" aria-label="What's new">
        <div className="wn-head">
          <h3 className="cinzel wn-title">✨ What your journal can do</h3>
          <button className="btn icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <p className="wn-sub">Everything in one place — the newest bits are marked <span className="wn-badge">NEW</span></p>
        <ul className="wn-list">
          {FEATURES.map((f, i) => (
            <li key={i} className="wn-item">
              <span className="wn-star" aria-hidden="true">✦</span>
              <span className="wn-text">{f.text}</span>
              {isNewer(f.since, seenAtOpen) && <span className="wn-badge">NEW</span>}
            </li>
          ))}
        </ul>
        <p className="wn-version">Devine Journal · v{APP_VERSION}</p>
      </div>
    </div>
  );
}
