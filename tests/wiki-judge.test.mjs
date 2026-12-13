import test from 'node:test';
import assert from 'node:assert/strict';
import { wikiJudge, aiJudge, topicOf, acceptable } from '../scripts/wiki-judge.mjs';
const page = (title, extract, index = 1) => ({ title, extract, index });
const stub = pages => async () => ({ json: async () => ({ query: { pages: Object.fromEntries(pages.map((p, i) => [i, p])) } }) });
test('accepts a real answer whose article matches the prompt topic', async () => {
  const r = await wikiJudge('Name a roller coaster at Cedar Point', 'Gemini', stub([page('Gemini (roller coaster)', 'Gemini is a steel roller coaster at Cedar Point in Sandusky, Ohio.')]));
  assert.equal(r.answer, 'Gemini');
});
test('rejects an article about the wrong place', async () => {
  assert.equal(await wikiJudge('Name a roller coaster in Japan', 'Kingda Ka', stub([page('Kingda Ka', 'Kingda Ka is a roller coaster at Six Flags Great Adventure in New Jersey.')])), null);
});
test('rejects a title that does not match what was typed', async () => {
  assert.equal(await wikiJudge('Name a Pixar movie', 'Luca', stub([page('Pixar', 'Pixar Animation Studios is an American animation studio.')])), null);
});
test('movie prompts match film articles and "or" prompts accept either name', async () => {
  assert.equal((await wikiJudge('Name a Pixar movie', 'Luca', stub([page('Luca (2021 film)', 'Luca is a 2021 animated film produced by Pixar.')]))).answer, 'Luca');
  assert.equal(acceptable(topicOf('Name a Marvel or DC character with a theme park ride'), 'Cyborg is a DC Comics character'), true);
});
test('network failure is reported as offline, not as "not found"', async () => {
  assert.deepEqual(await wikiJudge('Name a Pixar movie', 'Luca', async () => { throw new Error('offline'); }), { offline: true });
});
test('searches with the prompt topic so ambiguous names find the right article', async () => {
  const urls = [];
  const f = async url => { urls.push(decodeURIComponent(url)); return { json: async () => ({ query: { pages: url.includes('roller') ? { 1: page('Gemini (roller coaster)', 'Gemini is a roller coaster at Cedar Point.') } : { 2: page('Gemini (constellation)', 'Gemini is a constellation.') } } }) }; };
  assert.equal((await wikiJudge('Name a roller coaster at Cedar Point', 'Gemini', f)).answer, 'Gemini');
  assert.ok(urls.some(u => u.includes('Gemini cedar point roller coaster')));
});
test('free model verdicts are accepted only when the name resembles the answer', async () => {
  const ok = async () => ({ text: async () => 'Sure: {"valid":true,"canonical":"Zorgon Express"}' });
  assert.equal((await aiJudge('Name a roller coaster', 'Zorgon Expres', [], ok)).answer, 'Zorgon Express');
  const wrong = async () => ({ text: async () => '{"valid":true,"canonical":"Millennium Force"}' });
  assert.equal(await aiJudge('Name a roller coaster', 'Zorgon', [], wrong), null);
  assert.equal(await aiJudge('Name a roller coaster', 'Zorgon', [], async () => { throw new Error('down'); }), null);
});
