// Monid integration — Discover -> Inspect -> Run (https://monid.ai/docs).
// Discover and Inspect are free; Run bills the Monid wallet, so this app
// always sends maxCost and defaults it to 0 (free endpoints only).
// The API key is the user's own (app.monid.ai/access/api-keys), kept in
// localStorage. api.monid.ai sends no CORS headers, so calls go through
// the user's own Cloudflare Worker proxy (proxy/worker.js), which forwards
// the Authorization header to api.monid.ai and stores/logs nothing.
const BASE = "https://bounty-radar-monid-proxy.yasmeera0411.workers.dev/v1";

async function post(path, key, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || data?.message || `Monid ${path} failed (${res.status})`);
  return data;
}

export const monidDiscover = (key, query) => post("/discover", key, { query });
export const monidInspect = (key, provider, endpoint) => post("/inspect", key, { provider, endpoint });
export const monidRun = (key, provider, endpoint, input, maxCost = 0) =>
  post("/run", key, { provider, endpoint, input, maxCost });

// Shown only when no key is entered, and labelled as demo data in the UI.
export const DEMO_TOOLS = [
  { provider: "apify", endpoint: "/apidojo/tweet-scraper", name: "Tweet scraper", price: "per run", blurb: "Verify the organizer's official post and deadline." },
  { provider: "exa", endpoint: "/search", name: "Web search", price: "per search", blurb: "Cross-check payout claims against official pages." },
  { provider: "firecrawl", endpoint: "/scrape", name: "Page scrape", price: "per page", blurb: "Read the quest page tasks before you start." },
];
