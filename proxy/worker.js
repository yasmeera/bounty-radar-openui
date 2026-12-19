// Bounty Radar Monid CORS proxy.
// api.monid.ai sends no Access-Control-Allow-Origin, so browsers block
// direct calls from yasmeera.github.io. This worker forwards the request
// (including the user's own Authorization header) to api.monid.ai and adds
// CORS headers. It stores nothing and logs nothing; the key only passes
// through in memory for the single request.
const ALLOWED_ORIGIN = "https://yasmeera.github.io";
const ALLOWED_PATHS = new Set(["/v1/discover", "/v1/inspect", "/v1/run"]);

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(origin) });
    }
    const url = new URL(request.url);
    if (request.method !== "POST" || !ALLOWED_PATHS.has(url.pathname)) {
      return new Response(JSON.stringify({ message: "Not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json", ...cors(origin) },
      });
    }
    const auth = request.headers.get("Authorization") || "";
    if (!auth.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ message: "Missing Authorization" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...cors(origin) },
      });
    }
    const upstream = await fetch(`https://api.monid.ai${url.pathname}`, {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/json" },
      body: await request.text(),
    });
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: { "Content-Type": "application/json", ...cors(origin) },
    });
  },
};
