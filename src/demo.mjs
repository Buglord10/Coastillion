import { BANK, promptsForDay } from './bank.mjs';
// Test fixture: the first seven prompts in bank order. Live puzzles rotate via promptsForDay().
export const DEMO = { dayNumber: 1, source: 'Coastillion question bank', prompts: BANK.slice(0, 7).map((p, i) => ({ id: 'p' + (i + 1), ...p })) };
export { promptsForDay };
