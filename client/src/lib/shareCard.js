// Build a pretty, shareable image of a saved tarot reading — her cards AND her
// words — composed on a canvas so there's no extra dependency. Colours are read
// from the current theme so the share card matches the app she made it in.
//
// Laid out as an 8×10 portrait page: title, question, then one BAND per card
// (art on the left; position, card name, and HER reflection on that card to the
// right), then her closing "My reading" thought. Every word she wrote is kept.

const W = 1080;
const PAD = 64;
const CONTENT = W - PAD * 2;
const MIN_H = Math.round(W * 10 / 8); // 8×10 portrait → 1350; grows if she wrote a lot

// Card art in a band
const ART_W = 176;
const ART_H = Math.round(ART_W * 8 / 5); // 282
const COL_GAP = 28;
const COL_X = PAD + ART_W + COL_GAP;
const COL_W = CONTENT - ART_W - COL_GAP;

const HEADING = '"Cinzel Decorative", serif';
const BODY = '"Cormorant Garamond", Georgia, serif';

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

// Pull the shareable pieces out of a saved reading's HTML body: the question,
// each main-spread card (art + position + name), the reflection she wrote under
// each card, and her closing "My reading" thought.
function parseReading(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');

  let question = '';
  for (const em of doc.querySelectorAll('em')) {
    const t = (em.textContent || '').trim();
    if (/^the question:/i.test(t)) { question = t.replace(/^the question:\s*/i, ''); break; }
  }

  const cards = [];
  let current = null;      // the card a plain paragraph currently belongs to
  let reflection = '';     // her closing thought (after the "My reading:" marker)
  let inClosing = false;

  for (const el of doc.body.children) {
    const tag = el.tagName;

    if (tag === 'FIGURE') {
      const src = el.querySelector('img')?.getAttribute('src') || '';
      if (!/\/deck\//.test(src) || /card-back/.test(src)) continue;
      const label = (el.querySelector('figcaption')?.textContent || '').trim();
      if (/^clarifier$/i.test(label)) continue; // clarifier art stays out; keeps it clean
      current = { src, label, note: '' };
      cards.push(current);
      continue;
    }

    if (tag === 'HR') { current = null; continue; }

    if (tag === 'P') {
      // Closing "My reading:" marker flips us into her final reflection.
      const strong = el.querySelector('strong');
      if (strong && /^my reading:/i.test((strong.textContent || '').trim())) {
        inClosing = true;
        current = null;
        continue;
      }
      const text = (el.textContent || '').trim();
      if (!text) continue;
      if (inClosing) {
        reflection = reflection ? `${reflection}\n${text}` : text;
        continue;
      }
      // Inside a card band: skip the canned meaning (<strong>) and keyword
      // (<em>Keywords:</em>) lines — what's left is HER writing on that card.
      if (!current) continue;
      if (strong) continue;
      const em = el.querySelector('em');
      if (em && /^keywords:/i.test((em.textContent || '').trim())) continue;
      current.note = current.note ? `${current.note}\n${text}` : text;
    }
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

  // ── Measurement pass ── figure out each block's height, then the page height.
  ctx.font = `700 46px ${HEADING}`;
  const titleLines = wrapLines(ctx, title || 'Tarot Reading', CONTENT);
  ctx.font = `italic 30px ${BODY}`;
  const qLines = question ? wrapLines(ctx, `“${question}”`, CONTENT) : [];

  const NOTE_LH = 38;
  const bands = cards.map((cd, i) => {
    ctx.font = `400 30px ${BODY}`;
    const noteLines = cd.note ? wrapLines(ctx, cd.note, COL_W) : [];
    // text column: position (28) + name (40) + gap (8) + notes
    const textH = 28 + 40 + (noteLines.length ? 8 + noteLines.length * NOTE_LH : 0);
    const bandH = Math.max(ART_H, textH);
    return { ...cd, img: imgs[i], noteLines, bandH };
  });

  ctx.font = `400 31px ${BODY}`;
  const rLines = reflection ? wrapLines(ctx, reflection, CONTENT) : [];

  let y = PAD + 16;
  y += titleLines.length * 56 + 6;   // title
  y += 44;                            // divider star
  if (qLines.length) y += qLines.length * 40 + 20;
  y += 10;
  for (const b of bands) y += b.bandH + 40; // band + gap/divider
  if (rLines.length) y += 10 + 46 + rLines.length * 42 + 16;
  y += 24; // footer room

  const H = Math.max(MIN_H, y + PAD);
  canvas.height = H;

  // ── Draw pass ──
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  let cy = PAD + 16;

  // Title (centred)
  ctx.textAlign = 'center';
  ctx.fillStyle = c.heading;
  ctx.font = `700 46px ${HEADING}`;
  for (const ln of titleLines) { ctx.fillText(ln, W / 2, cy + 40); cy += 56; }
  cy += 6;

  // Divider star
  ctx.fillStyle = c.accent;
  ctx.font = `400 22px ${BODY}`;
  ctx.fillText('✦ · ✦', W / 2, cy + 20);
  cy += 44;

  // Question (centred italic)
  if (qLines.length) {
    ctx.fillStyle = c.ink;
    ctx.font = `italic 30px ${BODY}`;
    for (const ln of qLines) { ctx.fillText(ln, W / 2, cy + 26); cy += 40; }
    cy += 20;
  }
  cy += 10;

  // Card bands (left-aligned: art | position + name + her note)
  ctx.textAlign = 'left';
  bands.forEach((b, i) => {
    const top = cy;
    // art
    ctx.save();
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(PAD, top, ART_W, ART_H, 12); ctx.clip(); }
    if (b.img) ctx.drawImage(b.img, PAD, top, ART_W, ART_H);
    else { ctx.fillStyle = c.surface; ctx.fillRect(PAD, top, ART_W, ART_H); }
    ctx.restore();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(PAD, top, ART_W, ART_H, 12); ctx.stroke(); }

    // text column
    let ty = top;
    ctx.fillStyle = c.accent;
    ctx.font = `600 22px ${BODY}`;
    ctx.fillText(b.label || '', COL_X, ty + 22);
    ty += 28;
    ctx.fillStyle = c.heading;
    ctx.font = `400 28px ${HEADING}`;
    ctx.fillText(nameFor(b.src), COL_X, ty + 28);
    ty += 40;
    if (b.noteLines.length) {
      ty += 8;
      ctx.fillStyle = c.ink;
      ctx.font = `400 30px ${BODY}`;
      for (const ln of b.noteLines) { ctx.fillText(ln, COL_X, ty + 26); ty += NOTE_LH; }
    }

    cy = top + b.bandH + 40;
    // faint divider between bands
    if (i < bands.length - 1) {
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, cy - 20);
      ctx.lineTo(W - PAD, cy - 20);
      ctx.stroke();
    }
  });

  // Closing reflection (centred)
  if (rLines.length) {
    cy += 10;
    ctx.textAlign = 'center';
    ctx.fillStyle = c.accent;
    ctx.font = `700 26px ${HEADING}`;
    ctx.fillText('My reading', W / 2, cy + 20);
    cy += 46;
    ctx.fillStyle = c.ink;
    ctx.font = `400 31px ${BODY}`;
    for (const ln of rLines) { ctx.fillText(ln, W / 2, cy + 26); cy += 42; }
    cy += 16;
  }

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = c.muted;
  ctx.font = `400 22px ${BODY}`;
  ctx.fillText('Devine Journal · Art © Debbie', W / 2, H - PAD + 6);

  return canvas;
}
