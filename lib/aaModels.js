/* Artificial Analysis API — language models list (free tier).
   Docs: https://artificialanalysis.ai/data-api/docs
   The list is paginated: keep requesting pages until pagination.has_more is false.
   Shared by api/models.js (Vercel), the Vite dev server and the scripts. */

export const AA_MODELS_URL = 'https://artificialanalysis.ai/api/v2/language/models/free';

// Safety cap so a pagination bug can't burn the daily quota (100 requests on the free tier)
const MAX_PAGES = 20;

export class AAError extends Error {
  constructor(status, body) {
    super(`Artificial Analysis API error ${status}`);
    this.status = status;
    this.body = body;
  }
}

/** Fetch every page of the models list. Returns { tier, models }. */
export async function fetchAllModels(apiKey) {
  const models = [];
  let tier = null;

  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await fetch(`${AA_MODELS_URL}?page=${page}`, {
      headers: { 'x-api-key': apiKey, 'User-Agent': 'GetBestAI/1.0' },
    });
    if (!res.ok) throw new AAError(res.status, await res.text());

    const json = await res.json();
    tier = json.tier ?? tier;
    if (Array.isArray(json.data)) models.push(...json.data);
    if (!json.pagination?.has_more) break;
  }

  return { tier, models };
}
