/* ─────────────────────────────────────────────────────────────
   Shared model data: API loading, normalisation, sample fallback.
   Used by the model finder (App.jsx) and the AI vs Human calculator.
───────────────────────────────────────────────────────────── */

export const MOCK_MODELS = [
  {
    id: 'gpt-4-turbo',
    name: 'GPT-4 Turbo',
    creator: 'OpenAI',
    quality_score: 95,
    coding_score:  88,
    math_score:    92,
    output_tps:    150,
    price_per_1k_tokens:  0.030,
    price_input_per_1m:   20,
    price_output_per_1m:  60,
    release_date:  '2024-04',
    time_to_first_token:  1.2,
    ttft_answer:          1.2,
    description: 'Most powerful model for complex tasks',
  },
  {
    id: 'claude-3-sonnet',
    name: 'Claude 3 Sonnet',
    creator: 'Anthropic',
    quality_score: 88,
    coding_score:  82,
    math_score:    78,
    output_tps:    170,
    price_per_1k_tokens:  0.015,
    price_input_per_1m:   10,
    price_output_per_1m:  30,
    release_date:  '2024-03',
    time_to_first_token:  0.9,
    ttft_answer:          0.9,
    description: 'Balanced model for most tasks',
  },
  {
    id: 'gemini-pro',
    name: 'Gemini Pro',
    creator: 'Google',
    quality_score: 82,
    coding_score:  75,
    math_score:    85,
    output_tps:    180,
    price_per_1k_tokens:  0.0005,
    price_input_per_1m:   0.35,
    price_output_per_1m:  1.05,
    release_date:  '2023-12',
    time_to_first_token:  0.6,
    ttft_answer:          0.6,
    description: 'Fast and economical model',
  },
];

/** Normalise API creator names to match the provider list */
export function normalizeCreator(name) {
  if (!name) return 'Unknown';
  const n = name.toLowerCase();
  if (n.includes('openai'))                          return 'OpenAI';
  if (n.includes('anthropic'))                       return 'Anthropic';
  if (n.includes('google') || n.includes('deepmind'))return 'Google';
  if (n.includes('meta') || n.includes('llama'))     return 'Meta';
  if (n.includes('mistral'))                         return 'Mistral';
  if (n.includes('cohere'))                          return 'Cohere';
  if (n.includes('deepseek'))                        return 'DeepSeek';
  if (n.includes('alibaba') || n.includes('qwen'))   return 'Qwen';
  if (n.includes('microsoft') || n.includes('phi'))  return 'Microsoft';
  if (n.includes('amazon') || n.includes('aws') || n.includes('titan')) return 'Amazon';
  if (n.includes('ai21'))                            return 'AI21 Labs';
  if (n.includes('nvidia') || n.includes('nemotron'))return 'Nvidia';
  return name;
}

/** Convert one Artificial Analysis API record into the app's model shape */
export function normalizeApiModel(m) {
  const inputPer1M  = m.pricing?.price_1m_input_tokens  || 0;
  const outputPer1M = m.pricing?.price_1m_output_tokens || 0;
  const blendedPerM = m.pricing?.price_1m_blended_3_to_1 != null
    ? m.pricing.price_1m_blended_3_to_1
    : (inputPer1M * 3 + outputPer1M) / 4;
  const qi = m.evaluations?.artificial_analysis_intelligence_index;
  const qc = m.evaluations?.artificial_analysis_coding_index;
  const qm = m.evaluations?.artificial_analysis_math_index;
  return {
    id:                  m.id,
    name:                m.name,
    creator:             normalizeCreator(m.model_creator?.name),
    quality_score:       qi != null ? Math.round(qi) : null,
    coding_score:        qc != null ? Math.round(qc) : null,
    math_score:          qm != null ? Math.round(qm) : null,
    output_tps:          m.median_output_tokens_per_second || null,
    price_per_1k_tokens: blendedPerM / 1000,
    price_input_per_1m:  inputPer1M,
    price_output_per_1m: outputPer1M,
    release_date:        m.release_date || null,
    time_to_first_token: m.median_time_to_first_token_seconds || null,
    ttft_answer:         m.median_time_to_first_answer_token  || null,
    description:         `AI model from ${m.model_creator?.name || 'Unknown'}`,
  };
}

/**
 * Load all models from the serverless proxy.
 * Returns { models, isSample } — isSample is true when the API was
 * unavailable and the built-in sample list is used instead.
 */
export async function loadModels() {
  try {
    const res = await fetch('/api/models');
    if (res.ok) {
      const result = await res.json();
      if (result.success && Array.isArray(result.data?.data)) {
        return { models: result.data.data.map(normalizeApiModel), isSample: false };
      }
    }
  } catch (err) {
    console.error('[loadModels] error:', err);
  }
  return { models: MOCK_MODELS, isSample: true };
}
