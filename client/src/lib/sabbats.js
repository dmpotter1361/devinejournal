// Wheel of the Year — the eight sabbats (Northern Hemisphere dates;
// solar festivals use their common fixed approximations).
export const SABBATS = [
  { month: 1,  day: 1,  name: 'Imbolc',     emoji: '🕯️', meaning: 'first stirrings of spring' },
  { month: 2,  day: 20, name: 'Ostara',     emoji: '🌱', meaning: 'the spring equinox' },
  { month: 4,  day: 1,  name: 'Beltane',    emoji: '🔥', meaning: 'the height of spring' },
  { month: 5,  day: 21, name: 'Litha',      emoji: '☀️', meaning: 'the summer solstice' },
  { month: 7,  day: 1,  name: 'Lughnasadh', emoji: '🌾', meaning: 'the first harvest' },
  { month: 8,  day: 22, name: 'Mabon',      emoji: '🍂', meaning: 'the autumn equinox' },
  { month: 9,  day: 31, name: 'Samhain',    emoji: '🎃', meaning: "the witches' new year" },
  { month: 11, day: 21, name: 'Yule',       emoji: '❄️', meaning: 'the winter solstice' },
];
// month is 0-indexed (JS Date convention)

export function sabbatOn(year, month, day) {
  return SABBATS.find(s => s.month === month && s.day === day) || null;
}

// Next upcoming sabbat from today: { name, emoji, daysAway }
export function nextSabbat(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let best = null;
  for (const s of SABBATS) {
    for (const y of [today.getFullYear(), today.getFullYear() + 1]) {
      const d = new Date(y, s.month, s.day);
      if (d >= today) {
        const daysAway = Math.round((d - today) / 86400000);
        if (!best || daysAway < best.daysAway) best = { ...s, daysAway };
        break;
      }
    }
  }
  return best;
}
