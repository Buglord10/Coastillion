-- Cache of free-model verdicts for answers that are not in the question bank, plus daily call budgets.
CREATE TABLE IF NOT EXISTS judged (key TEXT PRIMARY KEY, valid INTEGER NOT NULL, canonical TEXT, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ai_budget (key TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0);
