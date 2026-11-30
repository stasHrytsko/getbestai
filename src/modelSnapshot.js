/* Fallback model list, used only when live prices and the browser cache are both unavailable.
   Regenerate from the live API with:  ARTIFICIAL_ANALYSIS_API_KEY=xxx npm run snapshot
   The hand-written list below holds approximate public list prices (USD per 1M tokens) and
   rough quality scores on the Artificial Analysis intelligence-index scale. */
export const SNAPSHOT_SAVED_AT = '2025-07-01';
export const SNAPSHOT_IS_MANUAL = true;

export const SNAPSHOT_MODELS = [
  { id: 'gemini-2-5-pro',    name: 'Gemini 2.5 Pro',    creator: 'Google',    quality_score: 65, price_input_per_1m: 1.25, price_output_per_1m: 10   },
  { id: 'claude-4-sonnet',   name: 'Claude Sonnet 4',   creator: 'Anthropic', quality_score: 59, price_input_per_1m: 3,    price_output_per_1m: 15   },
  { id: 'gpt-4-1',           name: 'GPT-4.1',           creator: 'OpenAI',    quality_score: 53, price_input_per_1m: 2,    price_output_per_1m: 8    },
  { id: 'gemini-2-5-flash',  name: 'Gemini 2.5 Flash',  creator: 'Google',    quality_score: 53, price_input_per_1m: 0.3,  price_output_per_1m: 2.5  },
  { id: 'deepseek-v3',       name: 'DeepSeek V3',       creator: 'DeepSeek',  quality_score: 53, price_input_per_1m: 0.27, price_output_per_1m: 1.1  },
  { id: 'gpt-4-1-mini',      name: 'GPT-4.1 mini',      creator: 'OpenAI',    quality_score: 50, price_input_per_1m: 0.4,  price_output_per_1m: 1.6  },
  { id: 'gpt-4o-mini',       name: 'GPT-4o mini',       creator: 'OpenAI',    quality_score: 36, price_input_per_1m: 0.15, price_output_per_1m: 0.6  },
  { id: 'claude-3-5-haiku',  name: 'Claude 3.5 Haiku',  creator: 'Anthropic', quality_score: 35, price_input_per_1m: 0.8,  price_output_per_1m: 4    },
];
