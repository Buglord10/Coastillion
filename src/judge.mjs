// Free "is this a real answer?" check for answers that are not in the bank.
// Uses Cloudflare Workers AI (free daily allowance on the Workers Free plan, no card needed).
// Verdicts are cached in D1 so each unique answer costs at most one model call, and daily budgets stop runaway use.
import { normalize } from '../public/rules.mjs';
const MODEL = '@cf/meta/llama-3.1-8b-instruct';
const MAX_TIER = 'rare'; // AI-accepted answers never score above this, so a wrong "yes" can only earn a modest amount
function distance(a, b) { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const c = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = c; } } return d[b.length]; }
async function spend(env, key, cap) {
  const row = await env.DB.prepare('INSERT INTO ai_budget(key,count) VALUES(?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key).first();
  return row.count <= cap;
}
export async function judgeUnlisted(env, date, prompt, raw, player) {
  if (!env.AI || env.AI_JUDGE === 'false') return null;
  const key = normalize(prompt.text) + '|' + normalize(raw);
  if (normalize(raw).length < 3 || key.length > 300) return null;
  const hit = await env.DB.prepare('SELECT valid,canonical FROM judged WHERE key=?').bind(key).first();
  if (hit) return hit.valid ? { answer: hit.canonical, tier: MAX_TIER } : null;
  if (!(await spend(env, `day:${date}`, +env.AI_DAILY_LIMIT || 400)) || !(await spend(env, `p:${date}:${player}`, +env.AI_PLAYER_LIMIT || 15))) return null;
  let verdict = null;
  try {
    const listed = prompt.answers.slice(0, 40).map(a => a.answer).join('; ');
    const out = await env.AI.run(MODEL, {
      messages: [
        { role: 'system', content: 'You are a strict fact checker for a roller coaster and theme park trivia game. Reply with one line of JSON only.' },
        { role: 'user', content: `Question: "${prompt.text}"\nPlayer answer: "${raw}"\nSome already-accepted answers (not complete): ${listed}\n\nIs the player answer a REAL and CORRECT answer to the question? Accept alternate spellings and common short names. If you are not sure it is real, say false. Reply exactly as {"valid":true,"canonical":"official name"} or {"valid":false}.` },
      ],
      max_tokens: 60, temperature: 0,
    });
    const text = typeof out === 'string' ? out : out?.response || '';
    const parsed = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] || '{}');
    const canonical = typeof parsed.canonical === 'string' ? parsed.canonical.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80) : '';
    const a = normalize(raw), b = normalize(canonical);
    // Guard against hallucinated mappings: the canonical name has to look like what the player typed.
    if (parsed.valid === true && b.length >= 2 && (distance(a, b) <= Math.max(3, Math.round(a.length * 0.4)) || b.includes(a) || a.includes(b))) verdict = canonical;
  } catch { return null; }
  await env.DB.prepare('INSERT OR REPLACE INTO judged(key,valid,canonical,created_at) VALUES(?,?,?,?)').bind(key, verdict ? 1 : 0, verdict, Date.now()).run();
  return verdict ? { answer: verdict, tier: MAX_TIER } : null;
}
