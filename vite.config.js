import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fetchAllModels, AAError } from './lib/aaModels.js';

// Vite dev-server plugin that replicates the /api/models Vercel function locally.
// In production (Vercel) this file is ignored; the real serverless handler in api/models.js is used.
const localApiPlugin = {
  name: 'local-api-models',
  configureServer(server) {
    server.middlewares.use('/api/models', async (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Access-Control-Allow-Origin', '*');

      if (req.method !== 'GET') {
        res.statusCode = 405;
        return res.end(JSON.stringify({ error: 'Method not allowed' }));
      }

      const API_KEY = process.env.ARTIFICIAL_ANALYSIS_API_KEY || process.env.VITE_AA_API_KEY;
      if (!API_KEY) {
        console.warn('[local-api] No API key found – returning 500 so the frontend falls back to cached or snapshot data.');
        res.statusCode = 500;
        return res.end(JSON.stringify({ error: 'API key not configured' }));
      }

      try {
        const { tier, models } = await fetchAllModels(API_KEY);
        console.log(`[local-api] ${models.length} models, tier ${tier}`);
        res.statusCode = 200;
        res.end(JSON.stringify({
          success: true,
          timestamp: new Date().toISOString(),
          tier,
          models_count: models.length,
          data: { data: models },
        }));
      } catch (err) {
        console.error('[local-api] Error:', err.status ?? '', err.body ?? err.message);
        res.statusCode = err instanceof AAError ? err.status : 500;
        res.end(JSON.stringify({ error: 'Upstream API error', message: err.body ?? err.message }));
      }
    });
  },
};

export default defineConfig({
  plugins: [react(), localApiPlugin],
});
