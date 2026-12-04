const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);
    const target = `https://api.heigit.org/openrouteservice${url.pathname}${url.search}`;

    let body;
    if (request.method === "POST") {
      const text = await request.text();
      try {
        const json = JSON.parse(text);
        if (json.coordinates && !json.radiuses) {
          json.radiuses = json.coordinates.map(() => 5000);
        }
        body = JSON.stringify(json);
      } catch (e) {
        body = text;
      }
    }

    const headers = { Authorization: env.ORS_KEY };
    if (request.method === "POST") headers["Content-Type"] = "application/json";

    const response = await fetch(target, {
      method: request.method,
      headers,
      body,
    });

    const out = new Response(response.body, { status: response.status });
    for (const [k, v] of Object.entries(CORS)) out.headers.set(k, v);
    return out;
  }
};