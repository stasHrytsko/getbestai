// api/models.js — proxies the Artificial Analysis models list so the key stays on the server
import { fetchAllModels, AAError } from '../lib/aaModels.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  const API_KEY = process.env.ARTIFICIAL_ANALYSIS_API_KEY;
  if (!API_KEY) {
    console.error('ARTIFICIAL_ANALYSIS_API_KEY is not set');
    return res.status(500).json({
      error: 'API key not configured',
      message: 'Please add ARTIFICIAL_ANALYSIS_API_KEY to Vercel environment variables',
    });
  }

  try {
    const { tier, models } = await fetchAllModels(API_KEY);
    console.log(`Artificial Analysis: ${models.length} models, tier ${tier}`);

    // Cache on the Vercel edge: fresh for an hour, served stale for up to a week if the API is down
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=604800, stale-if-error=604800');

    return res.status(200).json({
      success: true,
      timestamp: new Date().toISOString(),
      tier,
      models_count: models.length,
      data: { data: models },
    });
  } catch (error) {
    if (error instanceof AAError) {
      console.error('Artificial Analysis API error:', error.status, error.body);
      return res.status(error.status).json({
        error: 'Artificial Analysis API error',
        status: error.status,
        message: error.body,
      });
    }
    console.error('Server error:', error);
    return res.status(500).json({ error: 'Internal server error', message: error.message });
  }
}
