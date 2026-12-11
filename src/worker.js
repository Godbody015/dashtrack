// Keeps the latest position of every vehicle.
export class Hub {
  constructor(state) {
    this.state = state;
  }
  async fetch(req) {
    if (req.method === 'POST') {
      const p = await req.json();
      await this.state.storage.put('v:' + p.id, p);
      return new Response('ok');
    }
    const all = await this.state.storage.list({ prefix: 'v:' });
    return Response.json([...all.values()]);
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);

    const hub = env.HUB.get(env.HUB.idFromName('main'));

    if (url.pathname === '/api/position' && req.method === 'POST') {
      let b;
      try { b = await req.json(); } catch { return new Response('bad json', { status: 400 }); }
      const lat = Number(b.lat), lng = Number(b.lng);
      if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) {
        return new Response('bad position', { status: 400 });
      }
      const id = String(b.id || '').trim().toUpperCase().slice(0, 40);
      if (!id) return new Response('missing id', { status: 400 });
      const p = { id, lat, lng, speed: Number(b.speed) || 0, ts: Date.now() };
      return hub.fetch('https://hub/', { method: 'POST', body: JSON.stringify(p) });
    }

    if (url.pathname === '/api/positions' && req.method === 'GET') {
      return hub.fetch('https://hub/', { method: 'GET' });
    }

    return new Response('not found', { status: 404 });
  }
};
