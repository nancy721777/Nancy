// Public runtime configuration only. Private AI provider credentials must never
// be returned to a browser; provider requests belong in authenticated server routes.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  return res.status(200).json({ configured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) });
}
