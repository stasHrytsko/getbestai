/* ─────────────────────────────────────────────────────────────
   Model data: API loading, normalisation, caching, fallback.
   Order of preference: live API → last live list saved in this
   browser → snapshot shipped with the app (src/modelSnapshot.js).
───────────────────────────────────────────────────────────── */
import { SNAPSHOT_MODELS, SNAPSHOT_SAVED_AT } from './modelSnapshot.js';

const CACHE_KEY = 'getbestai.models.v1';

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
  const qi = m.evaluations?.artificial_analysis_intelligence_index;
  return {
    id:                  m.id,
    name:                m.name,
    creator:             normalizeCreator(m.model_creator?.name),
    quality_score:       qi != null ? Math.round(qi) : null,
    price_input_per_1m:  m.pricing?.price_1m_input_tokens  || 0,
    price_output_per_1m: m.pricing?.price_1m_output_tokens || 0,
  };
}

/** Keep only models the calculator can use: a quality score and a price */
export function isUsable(m) {
  return m.quality_score != null &&
    ((m.price_input_per_1m || 0) > 0 || (m.price_output_per_1m || 0) > 0);
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    return Array.isArray(c.models) && c.models.length ? c : null;
  } catch { return null; }
}

function writeCache(models) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), models }));
  } catch { /* storage full or blocked: fine */ }
}

/**
 * Returns { models, source, savedAt }.
 * source: 'live' | 'cache' | 'snapshot'. savedAt is set for cache and snapshot.
 */
export async function loadModels() {
  try {
    const res = await fetch('/api/models');
    if (res.ok) {
      const result = await res.json();
      if (result.success && Array.isArray(result.data?.data)) {
        const models = result.data.data.map(normalizeApiModel).filter(isUsable);
        if (models.length) {
          writeCache(models);
          return { models, source: 'live', savedAt: null };
        }
      }
    }
  } catch (err) {
    console.error('[loadModels] error:', err);
  }
  const cached = readCache();
  if (cached) return { models: cached.models, source: 'cache', savedAt: cached.savedAt };
  return { models: SNAPSHOT_MODELS, source: 'snapshot', savedAt: SNAPSHOT_SAVED_AT };
}
