// App version + a hand-curated, flat catalogue of what the journal can do.
// `since` marks the version each capability arrived, so recent ones can be
// badged NEW. This is maintained by hand to reflect the LIVE app — not derived
// from git history (which has reworked/removed things along the way).

export const APP_VERSION = '2.15.2';

export const FEATURES = [
  // Writing
  { text: 'Write with 12 themes and 4 kinds of paper', since: '2.0.0' },
  { text: 'Rich text — fonts, colours, highlights, lists', since: '2.0.0' },
  { text: 'Add, resize, and arrange photos in an entry', since: '2.0.0' },
  { text: 'Handwrite or sketch with a stylus or finger', since: '2.2.0' },
  { text: 'Record voice memos', since: '2.0.0' },
  { text: 'Your own text-size control', since: '2.13.0' },
  // Tarot
  { text: 'Your own tarot deck & a daily Card of the Day', since: '2.8.0' },
  { text: 'Tarot readings — three spreads, saved as entries', since: '2.8.0' },
  { text: 'A Card Library to look up any card', since: '2.8.0' },
  { text: 'Tap a card in a reading to see its meaning', since: '2.12.0' },
  { text: 'Draw a clarifier card for a murky position', since: '2.13.0' },
  { text: 'Share a reading as a pretty image', since: '2.13.0' },
  // Reflection & keepsakes
  { text: 'Gratitude Garden that grows as you write', since: '2.0.0' },
  { text: 'Charms to collect — with a guide on how', since: '2.14.0' },
  { text: 'Memory capsules you can seal until a date', since: '2.0.0' },
  { text: 'Year in Review, incl. the cards that visit most', since: '2.13.0' },
  // Sky & almanac
  { text: 'Moon phase, the sky today, and retrogrades', since: '2.3.0' },
  { text: 'Sky Today, tidied into neat aligned panels', since: '2.15.2' },
  { text: 'Sky Journal — capture today\'s sky & moon in an entry', since: '2.15.0' },
  { text: 'Crystal of the day and daily affirmations', since: '2.7.0' },
  { text: 'A breathing pause when you need one', since: '2.7.0' },
  { text: 'Almanac calendar with the Wheel of the Year', since: '2.14.0' },
  // Privacy & finding things
  { text: 'PIN lock to keep your journal private', since: '2.1.0' },
  { text: 'Search everything (Ctrl+K)', since: '1.6.0' },
];

const parse = (v) => String(v).split('.').map(n => parseInt(n, 10) || 0);
export function isNewer(a, b) {
  const pa = parse(a), pb = parse(b);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
}

const SEEN_KEY = 'dj_features_seen';
// First-time visitors see the recent goodies (2.13.0+) flagged NEW.
const DEFAULT_SEEN = '2.12.0';

export const getSeenVersion = () => localStorage.getItem(SEEN_KEY) || DEFAULT_SEEN;
export const markFeaturesSeen = () => localStorage.setItem(SEEN_KEY, APP_VERSION);
export const hasUnseenFeatures = () => {
  const seen = getSeenVersion();
  return FEATURES.some(f => isNewer(f.since, seen));
};
