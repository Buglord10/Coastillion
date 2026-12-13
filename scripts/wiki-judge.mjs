// Free fallback for the static (GitHub Pages) build: when an answer is not in the bank, look it up on Wikipedia.
// It is accepted only if an article with a matching title exists AND its intro mentions what the prompt asks about.
import { normalize } from '../public/rules.mjs';
const STOP = new Set('a an the at in of on for with that is not you can find buy often people some something famous classic type kind named after its name from by to or and are would one any your have has theme'.split(' '));
const SYN = { movie: ['film', 'movie'], movies: ['film', 'movie'], show: ['series', 'show', 'television'], cartoon: ['animated', 'cartoon', 'series'], ride: ['ride', 'attraction'], character: ['character', 'fictional'], game: ['game', 'video game'], food: ['food', 'dish', 'snack'], candy: ['candy', 'chocolate', 'confection'], dinosaur: ['dinosaur'], coaster: ['coaster', 'roller coaster'], roller: ['roller coaster'] };
function dist(a, b) { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const c = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = c; } } return d[b.length]; }
export function topicOf(promptText) {
  const proper = [], common = [];
  promptText.replace(/[?,]/g, '').split(/\s+/).slice(1).forEach(raw => {
    const w = raw.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, ''); if (!w || STOP.has(w.toLowerCase())) return;
    (/^[A-Z]/.test(w) ? proper : common).push(w.toLowerCase());
  });
  return { proper, common, anyProper: / or /.test(promptText) };
}
export function acceptable(topic, text) {
  const t = text.toLowerCase(), has = w => t.includes(w) || t.includes(w.replace(/s$/, ''));
  const properOk = !topic.proper.length || (topic.anyProper ? topic.proper.some(has) : topic.proper.every(has));
  const commonOk = !topic.common.length || topic.common.some(c => (SYN[c] || [c]).some(has));
  return properOk && commonOk;
}
const WIKI = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=0&gsrlimit=6&prop=extracts&exintro=1&explaintext=1&exchars=900&gsrsearch=';
const closeTitle = (title, key) => { const tk = normalize(title); return tk === key || dist(tk, key) <= Math.max(2, Math.round(key.length * .25)) || (Math.min(tk.length, key.length) >= 5 && (tk.includes(key) || key.includes(tk))); };
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
// Returns { answer } when verified, null when the lookup worked but found nothing, { offline: true } when it could not connect.
export async function wikiJudge(promptText, raw, doFetch = fetch) {
  const key = normalize(raw); if (key.length < 3) return null;
  const topic = topicOf(promptText), hint = [...topic.proper, ...topic.common].join(' ');
  // Search "answer + what the prompt is about" first so ambiguous names (Gemini, Phoenix, Voyage) find the coaster, then the bare answer.
  const queries = [...new Set([`${raw} ${hint}`.trim(), raw])];
  let results; try { results = await Promise.all(queries.map(q => withTimeout(doFetch(WIKI + encodeURIComponent(q)).then(r => r.json()), 7000))); } catch { return { offline: true }; }
  const seen = new Set();
  for (const data of results) {
    for (const p of Object.values(data?.query?.pages || {}).sort((a, b) => a.index - b.index)) {
      if (seen.has(p.title)) continue; seen.add(p.title);
      const title = String(p.title || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
      if (closeTitle(title, key) && acceptable(topic, `${p.title} ${p.extract || ''}`)) return { answer: title.slice(0, 80) };
    }
  }
  return null;
}
// Optional second opinion from a free, key-less hosted model (Pollinations). Only used when Wikipedia found nothing.
export async function aiJudge(promptText, raw, listed = [], doFetch = fetch) {
  const key = normalize(raw); if (key.length < 3) return null;
  const q = `You are the judge for a roller coaster and theme park trivia game.\nQuestion: "${promptText}"\nPlayer answer: "${raw}"\nAlready accepted answers (incomplete): ${listed.slice(0, 25).join('; ')}\nIs the player answer a REAL and CORRECT answer? Accept alternate spellings and short names; if unsure say false. Reply with JSON only: {"valid":true,"canonical":"official name"} or {"valid":false}`;
  try {
    const r = await withTimeout(doFetch('https://text.pollinations.ai/' + encodeURIComponent(q) + '?model=openai&private=true'), 12000);
    const v = JSON.parse((await r.text()).match(/\{[\s\S]*\}/)?.[0] || '{}');
    const canonical = typeof v.canonical === 'string' ? v.canonical.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80) : '';
    const b = normalize(canonical);
    if (v.valid === true && b.length >= 2 && (dist(key, b) <= Math.max(3, Math.round(key.length * .4)) || b.includes(key) || key.includes(b))) return { answer: canonical };
  } catch { /* unavailable: treat as no verdict */ }
  return null;
}
