export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const { password, action, path, content, sha, message } = body;

  if (!env.ADMIN_PASSWORD || !env.GITHUB_TOKEN) {
    return json({ error: 'Server is missing ADMIN_PASSWORD or GITHUB_TOKEN environment variables in Cloudflare Pages.' }, 500);
  }

  if (!password || password !== env.ADMIN_PASSWORD) {
    return json({ error: 'Incorrect password.' }, 401);
  }

  const repo = env.GITHUB_REPO || '223510266945/amber-crest-site';
  const branch = env.GITHUB_BRANCH || 'main';
  const allowedPaths = ['index.html', 'style.css'];

  if (!allowedPaths.includes(path)) {
    return json({ error: 'File path not allowed.' }, 400);
  }

  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Ambercrest-Admin-Function',
    'Content-Type': 'application/json',
  };

  if (action === 'get') {
    const r = await fetch(`https://api.github.com/repos/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`, { headers });
    const data = await r.json();
    if (!r.ok) return json({ error: data.message || `GitHub error (${r.status})` }, r.status);
    return json({ sha: data.sha, content: data.content });
  }

  if (action === 'put') {
    const r = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: message || `Update ${path} via admin dashboard`,
        content,
        sha,
        branch,
      }),
    });
    const data = await r.json();
    if (!r.ok) return json({ error: data.message || `GitHub save failed (${r.status})` }, r.status);
    return json({ sha: data.content.sha });
  }

  return json({ error: 'Unknown action.' }, 400);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
