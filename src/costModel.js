/* ─────────────────────────────────────────────────────────────
   AI agent vs human — cost model.
   Pure functions, no React. All money in USD.
───────────────────────────────────────────────────────────── */

// One person works at most 7 productive hours a day and at most 22 days a month,
// whatever the business schedule (a 30-day operation needs more people, not longer months).
export const HOURS_PER_PERSON_DAY = 7;
export const MAX_DAYS_PER_PERSON = 22;

/** Productive hours one full-time person covers in a month at this schedule */
export function personHoursMonth(days) {
  return HOURS_PER_PERSON_DAY * Math.min(Math.max(0, days), MAX_DAYS_PER_PERSON);
}

// One page of English text ≈ 500 words ≈ 700 tokens.
export const TOKENS_PER_PAGE = 700;

// Other languages use more tokens for the same text (approximate).
export const LANGUAGES = [
  { id: 'en', label: 'English',   factor: 1.0  },
  { id: 'uk', label: 'Ukrainian', factor: 1.6  },
  { id: 'ru', label: 'Russian',   factor: 1.6  },
  { id: 'pl', label: 'Polish',    factor: 1.4  },
  { id: 'es', label: 'Spanish',   factor: 1.2  },
  { id: 'de', label: 'German',    factor: 1.25 },
];

export const INSTRUCTION_SIZES = [
  { id: 'short',    label: 'Short',    hint: '~1 page',  pages: 1 },
  { id: 'medium',   label: 'Medium',   hint: '~3 pages', pages: 3 },
  { id: 'detailed', label: 'Detailed', hint: '~6 pages', pages: 6 },
];

export const REFERENCE_SIZES = [
  { id: 'none',   label: 'None',   hint: 'no lookups',              pages: 0 },
  { id: 'small',  label: 'Small',  hint: 'a price-list snippet',    pages: 0.75 },
  { id: 'medium', label: 'Medium', hint: '~3 pages per answer',     pages: 3 },
  { id: 'large',  label: 'Large',  hint: '~8 pages per answer',     pages: 8 },
];

// Tokens per customer message (English). The agent's reply is 1.5× longer.
export const MESSAGE_LENGTHS = [
  { id: 'short',     label: 'Short',     hint: 'chat-style line', tokens: 40 },
  { id: 'paragraph', label: 'Paragraph', hint: 'a few sentences', tokens: 120 },
  { id: 'long',      label: 'Long',      hint: 'detailed letter', tokens: 350 },
];
export const REPLY_TO_MESSAGE_RATIO = 1.5;

export const INPUT_SIZES = [
  { id: 'small',  label: 'Small',  hint: '5-min call / 1-page doc',   pages: 1.5 },
  { id: 'medium', label: 'Medium', hint: '15-min call / 5-page doc',  pages: 6 },
  { id: 'large',  label: 'Large',  hint: '1-hour call / 25-page doc', pages: 25 },
];

export const OUTPUT_SIZES = [
  { id: 'short',   label: 'Short',         hint: 'verdict + a few lines', tokens: 250 },
  { id: 'medium',  label: 'Medium',        hint: 'structured summary',    tokens: 700 },
  { id: 'long',    label: 'Long',          hint: 'full report',           tokens: 2000 },
  { id: 'asInput', label: 'Same as input', hint: 'translation, rewrite',  tokens: null },
];

export const COMPLEXITY = [
  { id: 'simple',  label: 'Simple',  hint: 'FAQ, sorting requests, reading forms',      percentile: 0.25 },
  { id: 'medium',  label: 'Medium',  hint: 'booking, support with rules',   percentile: 0.55 },
  { id: 'complex', label: 'Complex', hint: 'analysis, judgement, nuance',   percentile: 0.8  },
];

/* Work-type presets. Every value can be edited afterwards. */
export const PRESETS = [
  {
    id: 'chat_support', label: 'Chat support', unit: 'conversation', shape: 'dialog', complexity: 'medium',
    perDay: 150, days: 30, turns: 6, messageLength: 'short',
    instructions: 'medium', reference: 'medium',
    humanMinutes: 6, hourly: 10,
    outcome: 80, humanOutcome: 80, handoff: 25, review: 5, reviewMinutes: 2, retry: 20, fixed: 300, setup: 8000,
    missed: 5, value: 0,
  },
  {
    id: 'booking_sales', label: 'Booking & sales', unit: 'conversation', shape: 'dialog', complexity: 'medium',
    perDay: 100, days: 30, turns: 8, messageLength: 'short',
    instructions: 'medium', reference: 'medium',
    humanMinutes: 8, hourly: 10,
    outcome: 45, humanOutcome: 35, handoff: 20, review: 5, reviewMinutes: 2, retry: 20, fixed: 300, setup: 10000,
    missed: 10, value: 40,
  },
  {
    id: 'call_analysis', label: 'Call quality analysis', unit: 'call', shape: 'single', complexity: 'medium',
    perDay: 2000, days: 22, inputSize: 'small', outputSize: 'short',
    instructions: 'medium', reference: 'small',
    humanMinutes: 10, hourly: 10,
    outcome: 95, humanOutcome: 95, handoff: 10, review: 5, reviewMinutes: 3, retry: 10, fixed: 300, setup: 15000,
    missed: 0, value: 0,
  },
  {
    id: 'documents', label: 'Document & invoice processing', unit: 'document', shape: 'single', complexity: 'simple',
    perDay: 200, days: 22, inputSize: 'small', outputSize: 'medium',
    instructions: 'medium', reference: 'small',
    humanMinutes: 12, hourly: 10,
    outcome: 85, humanOutcome: 95, handoff: 15, review: 20, reviewMinutes: 2, retry: 15, fixed: 300, setup: 10000,
    missed: 0, value: 0,
  },
  {
    id: 'reports', label: 'Reports & summaries', unit: 'report', shape: 'single', complexity: 'complex',
    perDay: 5, days: 22, inputSize: 'large', outputSize: 'long',
    instructions: 'detailed', reference: 'medium',
    humanMinutes: 60, hourly: 20,
    outcome: 95, humanOutcome: 95, handoff: 0, review: 100, reviewMinutes: 10, retry: 15, fixed: 100, setup: 5000,
    missed: 0, value: 0,
  },
  {
    id: 'translation', label: 'Translation', unit: 'text', shape: 'single', complexity: 'medium',
    perDay: 50, days: 22, inputSize: 'medium', outputSize: 'asInput',
    instructions: 'short', reference: 'small',
    humanMinutes: 40, hourly: 15,
    outcome: 90, humanOutcome: 95, handoff: 5, review: 30, reviewMinutes: 10, retry: 10, fixed: 100, setup: 3000,
    missed: 0, value: 0,
  },
  {
    id: 'custom', label: 'Custom task', unit: 'task', shape: 'dialog', complexity: 'medium',
    perDay: 100, days: 22, turns: 4, messageLength: 'paragraph',
    inputSize: 'small', outputSize: 'medium',
    instructions: 'medium', reference: 'small',
    humanMinutes: 10, hourly: 10,
    outcome: 80, humanOutcome: 80, handoff: 20, review: 10, reviewMinutes: 2, retry: 20, fixed: 0, setup: 8000,
    missed: 0, value: 0,
  },
];

const byId = (list, id) => list.find(x => x.id === id) || list[0];

/**
 * Estimate tokens for one unit of work.
 * Dialog: every agent turn re-sends instructions, the reference snippet
 * and the whole conversation so far — that is why long dialogs get expensive.
 */
export function estimateTokens(cfg) {
  const lang = byId(LANGUAGES, cfg.language).factor;
  const S = byId(INSTRUCTION_SIZES, cfg.instructions).pages * TOKENS_PER_PAGE * lang;
  const K = byId(REFERENCE_SIZES, cfg.reference).pages * TOKENS_PER_PAGE * lang;

  if (cfg.shape === 'dialog') {
    const N = Math.max(1, Math.round(cfg.turns || 1));
    const m = byId(MESSAGE_LENGTHS, cfg.messageLength).tokens * lang;
    const r = m * REPLY_TO_MESSAGE_RATIO;
    const instructions = N * S;
    const reference    = N * K;
    const conversation = N * m + (m + r) * (N * (N - 1)) / 2;
    const output       = N * r;
    return { instructions, reference, conversation, output,
             input: instructions + reference + conversation };
  }

  const doc = byId(INPUT_SIZES, cfg.inputSize).pages * TOKENS_PER_PAGE * lang;
  const outCfg = byId(OUTPUT_SIZES, cfg.outputSize);
  const output = outCfg.tokens == null ? doc : outCfg.tokens * lang;
  return { instructions: S, reference: K, conversation: doc, output,
           input: S + K + doc };
}

/** Model cost of one unit of work, retries included */
export function aiCostPerUnit(tokens, model, retryPct) {
  const base = (tokens.input  * (model.price_input_per_1m  || 0) +
                tokens.output * (model.price_output_per_1m || 0)) / 1_000_000;
  return base * (1 + (retryPct || 0) / 100);
}

/** Where the model cost goes: share of each token bucket */
export function costDrivers(tokens, model) {
  const pin  = model.price_input_per_1m  || 0;
  const pout = model.price_output_per_1m || 0;
  const parts = {
    instructions: tokens.instructions * pin,
    reference:    tokens.reference    * pin,
    conversation: tokens.conversation * pin,
    output:       tokens.output       * pout,
  };
  const total = Object.values(parts).reduce((a, b) => a + b, 0) || 1;
  return Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v / total]));
}

/** Payback thresholds in months: up to 6 is good, up to 12 acceptable, longer means wait */
export const PAYBACK_GOOD = 6;
export const PAYBACK_MAX  = 12;

/** Whole people: 2.1 full-time loads means 3 salaries */
export const heads = n => (n <= 0 ? 0 : Math.ceil(n - 1e-9));

/**
 * Money side of one setup, counted in whole people on salary.
 * perDay and handoff can be overridden to probe break-even points.
 */
function money(cfg, aiPerUnit, perDay = cfg.perDay, handoff = cfg.handoff) {
  const days        = Math.max(0, cfg.days);
  const units       = Math.max(0, perDay) * days;
  const hourly      = Math.max(0, cfg.hourly);
  const personHours = personHoursMonth(days);
  const personCost  = personHours * hourly;              // one salary a month, taxes included
  const touchMin    = (handoff / 100) * cfg.humanMinutes + (cfg.review / 100) * cfg.reviewMinutes;
  const fte = mins => (personHours > 0 ? units * mins / 60 / personHours : 0);

  const fteToday = fte(cfg.humanMinutes);
  const fteAi    = fte(touchMin);
  const headsToday = heads(fteToday);
  const headsAi    = heads(fteAi);

  const aiModelMonth   = units * aiPerUnit;
  const humanOnlyMonth = headsToday * personCost;
  const humanWithAi    = headsAi * personCost;
  const fixed          = Math.max(0, cfg.fixed);
  const aiTotalMonth   = aiModelMonth + humanWithAi + fixed;

  return {
    units, personHours, personCost, touchMin, fteToday, fteAi, headsToday, headsAi,
    aiModelMonth, humanOnlyMonth, humanWithAi, fixed, aiTotalMonth,
    savingsMonth: humanOnlyMonth - aiTotalMonth,
  };
}

/** Full monthly comparison for one model */
export function compare(cfg, model) {
  const tokens    = estimateTokens(cfg);
  const aiPerUnit = aiCostPerUnit(tokens, model, cfg.retry);
  const m = money(cfg, aiPerUnit);
  const { units } = m;
  const hourly = Math.max(0, cfg.hourly);

  const aiResults    = units * (cfg.outcome / 100);
  const humanResults = units * (cfg.humanOutcome / 100);

  // Smallest daily volume at which AI saves money (whole people make this a step function, so scan)
  let breakevenPerDay = null;
  const cap = Math.min(50000, Math.max(2000, Math.ceil(cfg.perDay * 10)));
  for (let d = 1; d <= cap; d++) {
    if (money(cfg, aiPerUnit, d).savingsMonth > 0) { breakevenPerDay = d; break; }
  }

  // Highest share of cases handed to people at which AI still saves money
  let handoffLimit = null;
  for (let h = 100; h >= 0; h--) {
    if (money(cfg, aiPerUnit, cfg.perDay, h).savingsMonth > 0) { handoffLimit = h; break; }
  }

  const setup = Math.max(0, cfg.setup || 0);
  const paybackMonths = m.savingsMonth > 0 ? setup / m.savingsMonth : null;

  // Paid staff hours left over with AI: time the remaining people can spend on other work
  const slackHours = Math.max(0, m.headsAi * m.personHours - units * m.touchMin / 60);

  return {
    tokens,
    units,
    aiPerUnit,
    humanTimePerUnit:  cfg.humanMinutes * hourly / 60,          // a person's time on one unit
    humanPerUnit:      units > 0 ? m.humanOnlyMonth / units : 0, // salaries per unit today
    humanTouchPerUnit: units > 0 ? m.humanWithAi / units : 0,    // salaries per unit with AI
    aiAllInPerUnit:    units > 0 ? m.aiTotalMonth / units : 0,
    aiModelMonth:   m.aiModelMonth,
    humanWithAi:    m.humanWithAi,
    fixed:          m.fixed,
    aiTotalMonth:   m.aiTotalMonth,
    humanOnlyMonth: m.humanOnlyMonth,
    savingsMonth:   m.savingsMonth,
    savingsPct: m.humanOnlyMonth > 0 ? m.savingsMonth / m.humanOnlyMonth : 0,
    setup,
    paybackMonths,
    yearNet: m.savingsMonth * 12 - setup,
    costPerResultAi:    aiResults    > 0 ? m.aiTotalMonth   / aiResults    : null,
    costPerResultHuman: humanResults > 0 ? m.humanOnlyMonth / humanResults : null,
    extraResults: aiResults - humanResults,
    breakevenPerDay,
    handoffLimit,
    // People on shift per working day (7 h each), without and with AI
    peopleDayToday: Math.max(0, cfg.perDay) * cfg.humanMinutes / 60 / HOURS_PER_PERSON_DAY,
    peopleDayAi:    Math.max(0, cfg.perDay) * m.touchMin / 60 / HOURS_PER_PERSON_DAY,
    staffToday:  m.fteToday,   // full-time loads without AI
    staffWithAi: m.fteAi,      // full-time loads still needed for handoffs and checks
    headsToday:  m.headsToday,
    headsAi:     m.headsAi,
    slackHours,
    slackValue: slackHours * hourly,
    drivers: costDrivers(tokens, model),
    ...missedRequests(cfg, units),
  };
}

/**
 * Missed requests (from the SpaceLife calculator): today part of the requests is lost for good
 * (nobody answered in time, the person never came back). Of those, the share that would have turned
 * into a result is lost money. The agent answers every request, so the missed ones now go through it
 * and turn into a result at the agent's success rate (no more than people would have).
 */
export function missedRequests(cfg, units) {
  const missed = Math.max(0, Math.min(100, cfg.missed || 0)) / 100;
  const value  = Math.max(0, cfg.value || 0);
  const days   = Math.max(0, cfg.days) || 1;
  const lostResults      = units * missed * (cfg.humanOutcome / 100);
  // Capped at what was lost: a better success rate than people's is already counted in extraResults
  const recoveredResults = lostResults * Math.min(1, cfg.humanOutcome > 0 ? cfg.outcome / cfg.humanOutcome : 0);
  return {
    missedPerDay:     units * missed / days,
    lostResults,
    lostRevenue:      lostResults * value,
    recoveredResults,
    recoveredRevenue: recoveredResults * value,
  };
}

/* ── Model selection ── */

function usable(models) {
  return models.filter(m =>
    m.quality_score != null &&
    ((m.price_input_per_1m || 0) > 0 || (m.price_output_per_1m || 0) > 0));
}

function percentileValue(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))));
  return sorted[idx];
}

/**
 * Pick the single best model for the given complexity: among models that
 * clear the quality bar, the one with the lowest cost per unit (it gives the
 * biggest monthly savings). Ties go to the higher quality score.
 */
export function pickBestModel(models, cfg, complexityId) {
  const pool = usable(models);
  if (pool.length === 0) return [];
  const level = byId(COMPLEXITY, complexityId);
  const qualities = pool.map(m => m.quality_score).sort((a, b) => a - b);
  const bar = percentileValue(qualities, level.percentile);
  const tokens = estimateTokens(cfg);

  const best = pool
    .filter(m => m.quality_score >= bar)
    .map(m => ({ model: m, cost: aiCostPerUnit(tokens, m, cfg.retry) }))
    .filter(x => x.cost > 0)
    .sort((a, b) => (a.cost - b.cost) || (b.model.quality_score - a.model.quality_score))[0];

  return best ? [{ role: 'best', model: best.model }] : [];
}

export function selectableModels(models) {
  return usable(models).sort((a, b) =>
    a.creator.localeCompare(b.creator) || a.name.localeCompare(b.name));
}

/** Quality tier id (top | strong | routine | basic): where the model sits among all usable models */
export function qualityTier(model, models) {
  const qs = usable(models).map(m => m.quality_score).sort((a, b) => a - b);
  if (!qs.length || model.quality_score == null) return null;
  const below = qs.filter(q => q < model.quality_score).length / qs.length;
  if (below >= 0.8) return 'top';
  if (below >= 0.5) return 'strong';
  if (below >= 0.2) return 'routine';
  return 'basic';
}

/** Price tier id (budget | mid | premium): where the model's per-token price sits among all usable models */
export function priceTier(model, models) {
  const price = m => (m.price_input_per_1m || 0) + (m.price_output_per_1m || 0);
  const ps = usable(models).map(price).sort((a, b) => a - b);
  if (!ps.length) return null;
  const below = ps.filter(x => x < price(model)).length / ps.length;
  if (below < 1 / 3) return 'budget';
  if (below < 2 / 3) return 'mid';
  return 'premium';
}

/** Model name without the API's trailing variant note, e.g. "Claude Haiku 5.5 (Max)" -> "Claude Haiku 5.5" */
export function displayName(name) {
  return (name || '').replace(/\s*\([^)]*\)\s*$/, '') || name;
}
