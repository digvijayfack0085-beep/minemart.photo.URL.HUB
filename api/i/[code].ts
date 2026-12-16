const SHORT_CODE_PATTERN = /^[A-Za-z0-9_-]{4,24}$/;

interface VercelRequestLike {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelResponseLike {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => VercelResponseLike;
  send: (body: string) => void;
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method Not Allowed');
  }

  const rawCode = req.query?.code;
  const code = Array.isArray(rawCode) ? rawCode[0] : rawCode;

  if (!code || !SHORT_CODE_PATTERN.test(code)) {
    return res.status(400).send('Invalid short image code.');
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(
    /\/+$/,
    ''
  );
  const supabaseAnonKey =
    process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(503).send('Short URL service is not configured.');
  }

  try {
    const rpcResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/resolve_short_image_url`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      body: JSON.stringify({ p_code: code }),
    });

    if (!rpcResponse.ok) {
      return res.status(502).send('Failed to resolve short image URL.');
    }

    const publicUrl = (await rpcResponse.json()) as string | null;

    if (!publicUrl || typeof publicUrl !== 'string') {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(404).send('Image not found or deleted.');
    }

    // Strict allowlist check: only redirect to this Supabase project's public minemart-images bucket
    const expectedPrefix = `${supabaseUrl}/storage/v1/object/public/minemart-images/`;
    if (!publicUrl.startsWith(expectedPrefix)) {
      return res.status(403).send('Blocked redirect target.');
    }

    res.setHeader('Location', publicUrl);
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
    return res.status(302).send('');
  } catch {
    return res.status(502).send('Unable to reach Supabase.');
  }
}
