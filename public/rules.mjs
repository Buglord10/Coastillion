export const TIERS = {
  plankton: { name: 'Queue Line', score: 10, emoji: '🎟️', color: '#b9a3c4', blurb: 'The answer everyone blurts out.' },
  tooclever: { name: 'Too Clever', score: 15, emoji: '🤡', color: '#ff9f43', blurb: 'The obscure answer the whole queue thought of.' },
  schooler: { name: 'Lift Hill', score: 30, emoji: '🎢', color: '#ffb02e', blurb: 'Solid. Clicking steadily upward.' },
  rare: { name: 'Inversion', score: 60, emoji: '🌀', color: '#ff5252', blurb: 'An uncommon answer. Nice pull.' },
  deepcut: { name: 'Deep Track', score: 85, emoji: '🔥', color: '#9d7bff', blurb: 'True obscurity. Few ride this far.' },
  coastillion: { name: 'One in a Coastillion', score: 100, emoji: '🏆', color: '#ffd166', blurb: 'The designated gem. Bottom of the drop.' },
};
export const BANDS = [
  { min: 0, max: 150, tier: 'plankton', name: 'Queue Line', text: 'Still waiting at the turnstile.' },
  { min: 151, max: 250, tier: 'schooler', name: 'Lift Hill', text: 'Clicking up the chain.' },
  { min: 251, max: 350, tier: 'rare', name: 'Inversion', text: 'Upside down and loving it.' },
  { min: 351, max: 449, tier: 'deepcut', name: 'Deep track', text: 'Seriously deep drop.' },
  { min: 450, max: 700, tier: 'coastillion', name: 'One in a coastillion', text: 'Park historian. Absurd.' },
];
export const ROUND_MS = 25000;
export const PREVIEW_MS = 3000;
export const ROUNDS = 7;
export const bandFor = score => [...BANDS].reverse().find(b => score >= b.min) || BANDS[0];
export const normalize = value => String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
export function etDate(now = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
}
export function resetAt(date) {
  const next = new Date(date + 'T12:00:00Z'); next.setUTCDate(next.getUTCDate() + 1);
  const day = next.toISOString().slice(0, 10);
  const probe = new Date(day + 'T04:00:00Z');
  return etDate(probe) === day ? probe.getTime() : Date.parse(day + 'T05:00:00Z');
}
export function distance(a, b, limit = Infinity) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...next) > limit) return limit + 1;
    row = next;
  }
  return row[b.length];
}
const STOP = new Set(['the', 'of', 'a', 'an', 'and', 'at', 'in', 'ride', 'coaster', 'rollercoaster', 'roller']);
const words = value => String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
// Automatic variants so players are not punished for omitting "The", a subtitle, or "Coaster"/"The Ride".
function variants(word) {
  const out = new Set([word]), w = String(word);
  const strip = x => x.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  for (const base of [w, strip(w), w.split(/[:\u2013\u2014]| - /)[0], strip(w.split(/[:\u2013\u2014]| - /)[0])]) {
    out.add(base); out.add(base.replace(/^the\s+/i, ''));
    out.add(base.replace(/\s+(the\s+ride|roller\s*coaster|coaster|ride)$/i, '')); out.add(base.replace(/^the\s+/i, '').replace(/\s+(the\s+ride|roller\s*coaster|coaster|ride)$/i, ''));
  }
  return [...out].filter(x => normalize(x).length > 1);
}
export function matchAnswer(input, answers) {
  const key = normalize(input);
  if (!key || key.length > 256) return null;
  const entries = answers.flatMap(a => [a.answer, ...(a.aliases || [])].flatMap(variants).map(word => ({ word, a, key: normalize(word) })));
  const exact = entries.find(e => e.key === key);
  if (exact) return { ...exact.a, correction: key !== normalize(exact.a.answer) };
  const allowance = key.length < 4 ? 0 : key.length < 7 ? 1 : key.length < 11 ? 2 : 3;
  const candidates = entries.map(e => ({ ...e, d: distance(key, e.key, allowance) })).filter(e => e.d <= allowance).sort((a, b) => a.d - b.d);
  if (candidates.length && (!candidates[1] || candidates[0].d < candidates[1].d || candidates[0].a.answer === candidates[1].a.answer)) return { ...candidates[0].a, correction: true };
  // Partial name: every meaningful word the player typed appears in exactly one answer ("Millennium" -> Millennium Force).
  const typed = words(input).filter(w => !STOP.has(w));
  if (typed.length && typed.join('').length >= 4) {
    const hits = new Map();
    for (const a of answers) {
      const bag = new Set([a.answer, ...(a.aliases || [])].flatMap(x => words(x)));
      if (typed.every(w => bag.has(w) || [...bag].some(b => b.length > 4 && w.length > 4 && distance(w, b, 1) <= 1))) hits.set(a.answer, a);
    }
    if (hits.size === 1) return { ...[...hits.values()][0], correction: true };
  }
  return null;
}
export function shareText(day, results) {
  const score = results.reduce((s, r) => s + r.score, 0);
  return `Coastillion #${day} 🎢\n${score}/700 · ${score * 10}m drop\n${results.map(r => TIERS[r.tier]?.emoji || '⬛').join('')}\nhttps://coastillion.example`;
}
