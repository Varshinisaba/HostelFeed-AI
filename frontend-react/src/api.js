const API = ''; // same-origin in prod (Flask serves the build); Vite proxy handles dev

export async function api(url, opts = {}) {
  try {
    const r = await fetch(API + url, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    return await r.json();
  } catch (e) {
    return { ok: false, message: 'Network error' };
  }
}
