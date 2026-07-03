// Build a pretty, shareable image of a saved tarot reading — her cards and her
// words — composed on a canvas so there's no extra dependency. Colours are read
// from the current theme so the share card matches the app she made it in.

const W = 1080;
const PAD = 64;
const CONTENT = W - PAD * 2;

function themeColors() {
  const cs = getComputedStyle(document.documentElement);
  const get = (name, fallback) => (cs.getPropertyValue(name).trim() || fallback);
  return {
    bg: get('--bg', '#0e0b18'),
    surface: get('--surface', '#1e1a40'),
    ink: get('--ink', '#ede6ff'),
    heading: get('--heading', '#c9a84c'),
    accent: get('--accent', '#c9a84c'),
    muted: get('--muted', '#8878b8'),
    line: get('--line', '#2d2460'),
  };
}

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(ctx, text, maxWidth) {
  const out = [];
  for (const para of String(text).split('\n')) {
    if (!para.trim()) { out.push(''); continue; }
    let line = '';
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

// Pull the shareable pieces out of a saved reading's HTML body.
function parseReading(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');

  let question = '';
  for (const em of doc.querySelectorAll('em')) {
    const t = (em.textContent || '').trim();
    if (/^the question:/i.test(t)) { question = t.replace(/^the question:\s*/i, ''); break; }
  }

  const cards = [];
  for (const fig of doc.querySelectorAll('figure')) {
    const img = fig.querySelector('img');
    const src = img?.getAttribute('src') || '';
    if (!/\/deck\//.test(src) || /card-back/.test(src)) continue;
    const label = (fig.querySelector('figcaption')?.textContent || '').trim();
    if (/^clarifier$/i.test(label)) continue; // main spread cards only, keeps it clean
    cards.push({ src, label });
  }

  // Her closing reflection — everything after the "My reading:" marker.
  let reflection = '';
  const strongs = [...doc.querySelectorAll('strong')];
  const marker = strongs.find(s => /^my reading:/i.test((s.textContent || '').trim()));
  if (marker) {
    const startP = marker.closest('p');
    const parts = [];
    let n = startP?.nextElementSibling;
    while (n) {
      if (n.tagName === 'P') {
        const t = (n.textContent || '').trim();
        if (t) parts.push(t);
      }
      n = n.nextElementSibling;
    }
    reflection = parts.join('\n');
  }

  return { question, cards, reflection };
}

export async function buildReadingCard(html, title, deck) {
  const c = themeColors();
  const { question, cards, reflection } = parseReading(html);

  // Resolve card names from the deck by image path (fallback to the label).
  const nameFor = (src) => {
    const path = (() => { try { return new URL(src, window.location.origin).pathname; } catch { return src; } })();
    return deck?.cards.find(cd => cd.image === path)?.name || '';
  };

  await (document.fonts?.ready || Promise.resolve());
  const imgs = await Promise.all(cards.map(cd => loadImg(cd.src)));

  const canvas = document.createElement('canvas');
  canvas.width = W;
  const ctx = canvas.getContext('2d');

  const HEADING = '"Cinzel Decorative", serif';
  const BODY = '"Cormorant Garamond", Georgia, serif';

  // Card geometry — a centred row of up to a few cards.
  const n = Math.max(1, cards.length);
  const gap = 24;
  const cardW = Math.min(210, Math.floor((CONTENT - gap * (n - 1)) / n));
  const cardH = Math.round(cardW * 8 / 5);

  // ── Measurement pass ──
  ctx.font = `700 46px ${HEADING}`;
  const titleLines = wrapLines(ctx, title || 'Tarot Reading', CONTENT);
  ctx.font = `italic 30px ${BODY}`;
  const qLines = question ? wrapLines(ctx, `“${question}”`, CONTENT) : [];
  ctx.font = `400 31px ${BODY}`;
  const rLines = reflection ? wrapLines(ctx, reflection, CONTENT) : [];

  let y = PAD;
  y += titleLines.length * 56 + 10;
  y += 40; // divider room
  if (qLines.length) y += qLines.length * 40 + 16;
  y += 34 + cardH + 12 + 34 + 40; // position label + card + name + row padding
  if (rLines.length) y += 46 + rLines.length * 42 + 16;
  y += 40; // footer
  const H = y + PAD;
  canvas.height = H;

  // ── Draw pass ──
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);
  // faint accent frame
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  let cy = PAD + 16;
  ctx.textAlign = 'center';

  // Title
  ctx.fillStyle = c.heading;
  ctx.font = `700 46px ${HEADING}`;
  for (const ln of titleLines) { ctx.fillText(ln, W / 2, cy + 40); cy += 56; }
  cy += 6;

  // Divider star
  ctx.fillStyle = c.accent;
  ctx.font = `400 22px ${BODY}`;
  ctx.fillText('✦ · ✦', W / 2, cy + 20);
  cy += 44;

  // Question
  if (qLines.length) {
    ctx.fillStyle = c.ink;
    ctx.font = `italic 30px ${BODY}`;
    for (const ln of qLines) { ctx.fillText(ln, W / 2, cy + 26); cy += 40; }
    cy += 16;
  }

  // Card row
  const rowW = n * cardW + (n - 1) * gap;
  let cx = (W - rowW) / 2;
  const cardTop = cy + 34;
  cards.forEach((cd, i) => {
    // position label
    ctx.fillStyle = c.accent;
    ctx.font = `600 22px ${BODY}`;
    ctx.fillText(cd.label || '', cx + cardW / 2, cardTop - 10);
    // art
    const img = imgs[i];
    ctx.save();
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx, cardTop, cardW, cardH, 12); ctx.clip(); }
    if (img) ctx.drawImage(img, cx, cardTop, cardW, cardH);
    else { ctx.fillStyle = c.surface; ctx.fillRect(cx, cardTop, cardW, cardH); }
    ctx.restore();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx, cardTop, cardW, cardH, 12); ctx.stroke(); }
    // name
    ctx.fillStyle = c.heading;
    ctx.font = `400 26px ${HEADING}`;
    ctx.fillText(nameFor(cd.src), cx + cardW / 2, cardTop + cardH + 32);
    cx += cardW + gap;
  });
  cy = cardTop + cardH + 12 + 34 + 40;

  // Reflection
  if (rLines.length) {
    ctx.fillStyle = c.accent;
    ctx.font = `700 26px ${HEADING}`;
    ctx.fillText('My reading', W / 2, cy + 20);
    cy += 46;
    ctx.fillStyle = c.ink;
    ctx.font = `400 31px ${BODY}`;
    ctx.textAlign = 'center';
    for (const ln of rLines) { ctx.fillText(ln, W / 2, cy + 26); cy += 42; }
    cy += 16;
  }

  // Footer
  ctx.fillStyle = c.muted;
  ctx.font = `400 22px ${BODY}`;
  ctx.fillText('Devine Journal · Art © Debbie', W / 2, H - PAD + 6);

  return canvas;
}
