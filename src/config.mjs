export const SITE = {
  name: 'Coastillion', origin: 'https://coastillion.example',
  repository: 'https://github.com/YOUR-USERNAME/coastillion-service',
  description: 'Play Coastillion online: an independent open-source daily roller coaster trivia game. Seven prompts, 25 seconds each. Think rare, drop deeper, and share your score.',
  title: 'Coastillion — Daily Roller Coaster Trivia',
  languages: ['en', 'zh'], gameplayLanguage: 'en',
  price: { amount: 0, currency: 'USD', label: 'Free to play', checkout: false },
  rounds: 7, previewSeconds: 3, answerSeconds: 25, maxScore: 700, metresPerPoint: 10,
  models: [], credits: false, accounts: false,
  modes: ['daily', 'practice'],
  features: ['Daily seven-prompt trivia', 'Practice rides', 'Six rarity tiers', 'Typo correction with confirmation', 'Animated ocean descent', 'Synthesized sound effects', 'Score and depth report', 'Answer review', 'Local history and streaks', 'Shareable results', 'Low-power and colorblind modes'],
  analytics: { plausible: '' },
};
export const publicConfig = site => ({ name: site.name, origin: site.origin, repository: site.repository, price: site.price, rounds: site.rounds, previewSeconds: site.previewSeconds, answerSeconds: site.answerSeconds, maxScore: site.maxScore, metresPerPoint: site.metresPerPoint, models: site.models, credits: site.credits, accounts: site.accounts, modes: site.modes, features: site.features, languages: site.languages, gameplayLanguage: site.gameplayLanguage });
