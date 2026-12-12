// Puffer Party: hot-potato pass-and-play. One hidden fuse per round; each valid, unused answer passes the puffer on.
import { TIERS, matchAnswer } from './rules.mjs';
import { BANK } from './bank.mjs';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
let root, S, cfg = { n: 3, lives: 3, names: [] };
const alive = () => S.players.filter(p => p.lives > 0);
const nextAlive = from => { for (let k = 1; k <= S.players.length; k++) { const i = (from + k) % S.players.length; if (S.players[i].lives > 0) return i; } return from; };
function ensure() { if (root) return; root = document.createElement('div'); root.id = 'party'; root.className = 'pp'; root.hidden = true; document.body.appendChild(root); root.addEventListener('click', onClick); root.addEventListener('submit', onSubmit); }
function open() { ensure(); root.hidden = false; setup(); }
function close() { clearInterval(S?.tick); root.hidden = true; }
function setup() {
  clearInterval(S?.tick);
  root.innerHTML = `<div class="pp-box"><button class="pp-x" data-a="close" aria-label="Close">×</button><div class="pp-fish">🐡</div><h2>PUFFER PARTY</h2>
  <p class="pp-sub">Pass the puffer. Name a coaster answer, hand it on. The hidden fuse pops on someone. Rare answers score big.</p>
  <div class="pp-row"><span>PLAYERS</span><span><button data-a="n-" aria-label="Fewer players">−</button> <b>${cfg.n}</b> <button data-a="n+" aria-label="More players">+</button></span></div>
  <div class="pp-row"><span>LIVES</span><span><button data-a="l-" aria-label="Fewer lives">−</button> <b>${cfg.lives}</b> <button data-a="l+" aria-label="More lives">+</button></span></div>
  <div class="pp-names">${Array.from({ length: cfg.n }, (_, i) => `<input maxlength="14" data-i="${i}" placeholder="Player ${i + 1}" value="${esc(cfg.names[i] || '')}">`).join('')}</div>
  <button class="pp-go" data-a="start">▼ START PARTY ▼</button></div>`;
}
function startGame() {
  S = { players: Array.from({ length: cfg.n }, (_, i) => ({ name: (cfg.names[i] || '').trim() || `Player ${i + 1}`, lives: cfg.lives, score: 0 })), cur: 0, deck: shuffle(BANK), round: 0 };
  newRound(0);
}
function newRound(starter) {
  const p = S.deck[S.round++ % S.deck.length];
  const total = (16 + Math.random() * 26) * 1000;
  Object.assign(S, { prompt: p, used: new Map(), cur: starter, total, end: performance.now() + total, msg: '' });
  clearInterval(S.tick); S.tick = setInterval(frame, 100); play(); frame();
}
function chips() { return [...S.used.entries()].map(([a, v]) => `<span class="pp-chip" style="border-color:${TIERS[v.tier].color};color:${TIERS[v.tier].color}">${TIERS[v.tier].emoji} ${esc(a)} +${TIERS[v.tier].score}</span>`).join(''); }
function board() { return S.players.map((p, i) => `<div class="pp-p${i === S.cur ? ' on' : ''}${p.lives ? '' : ' out'}"><b>${esc(p.name)}</b><span>${'❤'.repeat(p.lives) || '✖'}</span><span>${p.score}</span></div>`).join(''); }
function play() {
  root.innerHTML = `<div class="pp-box"><button class="pp-x" data-a="close" aria-label="Close">×</button><div class="pp-board">${board()}</div>
  <div class="pp-fish" id="pp-fish">🐡</div><p class="pp-turn">${esc(S.players[S.cur].name)} HAS THE PUFFER</p>
  <h3 class="pp-q">${esc(S.prompt.text)}</h3>
  <form id="pp-form" autocomplete="off"><input id="pp-in" placeholder="type an answer" autocapitalize="words" enterkeyhint="go"><button>PASS ▶</button></form>
  <p class="pp-msg" id="pp-msg">${esc(S.msg)}</p><div class="pp-chips">${chips()}</div></div>`;
  setTimeout(() => document.getElementById('pp-in')?.focus(), 30);
}
function frame() {
  const left = S.end - performance.now(), prog = 1 - Math.max(0, left) / S.total, fish = document.getElementById('pp-fish');
  if (fish) { fish.style.transform = `scale(${1 + prog * .55}) rotate(${prog > .65 ? Math.sin(performance.now() / (60 - prog * 30)) * (prog * 9) : 0}deg)`; }
  if (left <= 0) pop();
}
function onSubmit(e) {
  if (e.target.id !== 'pp-form') return; e.preventDefault();
  const input = document.getElementById('pp-in'), v = input.value.trim(); if (!v) return;
  const m = matchAnswer(v, S.prompt.answers), say = t => { S.msg = t; document.getElementById('pp-msg').textContent = t; input.value = ''; input.focus(); };
  if (!m) return say(`“${v}” is not on the list. keep going!`);
  if (S.used.has(m.answer)) return say(`${m.answer} is already taken!`);
  S.used.set(m.answer, { tier: m.tier, by: S.cur }); S.players[S.cur].score += TIERS[m.tier].score;
  S.cur = nextAlive(S.cur); S.msg = `${TIERS[m.tier].emoji} ${m.answer}: ${TIERS[m.tier].name} +${TIERS[m.tier].score}`; play();
}
function pop() {
  clearInterval(S.tick); const loser = S.cur, p = S.players[loser]; p.lives--;
  const rarest = [...S.prompt.answers].filter(a => !S.used.has(a.answer)).sort((a, b) => TIERS[b.tier].score - TIERS[a.tier].score).slice(0, 3).map(a => esc(a.answer)).join(', ');
  const over = alive().length <= 1;
  root.innerHTML = `<div class="pp-box"><div class="pp-boom">💥</div><h2>${esc(p.name)} POPPED IT!</h2><p class="pp-sub">${p.lives ? `${'❤'.repeat(p.lives)} left` : 'out of lives'}</p>
  <div class="pp-board">${board()}</div><p class="pp-sub">Unclaimed: ${rarest || 'nothing'}</p>
  ${over ? `<button class="pp-go" data-a="end">SEE RESULTS</button>` : `<button class="pp-go" data-a="next" data-s="${p.lives ? loser : nextAlive(loser)}">NEXT ROUND ▶</button>`}</div>`;
}
function results() {
  const r = [...S.players].sort((a, b) => b.lives - a.lives || b.score - a.score), w = r[0];
  root.innerHTML = `<div class="pp-box"><div class="pp-boom">🏆</div><h2>${esc(w.name)} WINS!</h2>${r.map((p, i) => `<div class="pp-row"><span>${i + 1}. ${esc(p.name)}</span><span>${'❤'.repeat(p.lives) || '✖'} · ${p.score} pts</span></div>`).join('')}
  <button class="pp-go" data-a="start">PLAY AGAIN</button><button class="pp-go ghost" data-a="setup">CHANGE PLAYERS</button><button class="pp-go ghost" data-a="close">EXIT</button></div>`;
}
function onClick(e) {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'close') return close();
  root.querySelectorAll('.pp-names input').forEach(i => { cfg.names[+i.dataset.i] = i.value; });
  if (a === 'n-') { cfg.n = Math.max(2, cfg.n - 1); setup(); } else if (a === 'n+') { cfg.n = Math.min(8, cfg.n + 1); setup(); }
  else if (a === 'l-') { cfg.lives = Math.max(1, cfg.lives - 1); setup(); } else if (a === 'l+') { cfg.lives = Math.min(5, cfg.lives + 1); setup(); }
  else if (a === 'start') startGame(); else if (a === 'setup') setup();
  else if (a === 'next') newRound(+b.dataset.s); else if (a === 'end') results();
}
document.addEventListener('click', e => { if (e.target.closest('#party-btn')) open(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && root && !root.hidden) close(); });
