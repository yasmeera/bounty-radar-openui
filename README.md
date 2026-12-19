# Bounty Radar — Burn the chat, get a screen

**Burn The Chat · OpenUI Buildathon — Application track + Best Use of Monid**

Bounty hunters drown in giveaway posts. The usual AI answer is a wall of chat
text you still have to interpret. Bounty Radar answers with a **screen**:
paste a bounty, and OpenUI Lang streams in line by line, rendering a verdict
banner, prize metrics, score bars, a tappable hard-filter checklist, next
steps, and action buttons. Tap, verify, decide — no paragraph archaeology.

## How OpenUI does the real work

- `src/library.jsx` defines the component library the model may emit
  (`Screen`, `Verdict`, `Metrics`, `Bars`, `Checklist`, `Plan`, `ButtonRow`,
  `ActionButton`, `Note`) with Zod schemas via `defineComponent` /
  `createLibrary` from `@openuidev/react-lang`.
- The answer is an OpenUI Lang program, e.g.
  `verdict = Verdict("WORK IT", 96, "Clean tasks, real payout. Queue it.", …)`,
  streamed into `<Renderer />` statement by statement (`isStreaming`), so the
  interface builds itself progressively — click **Show OpenUI Lang** in the
  app to see the exact program behind the screen.
- Buttons emit `@ToAssistant(...)` actions handled by the app (queue / skip /
  verify), and checklist rows are interactive.
- `src/engine.js` is a deterministic offline triage engine emitting the same
  OpenUI Lang, so the demo runs with no API key. In production it is replaced
  by a model call whose system prompt is generated from the library
  (`library.prompt()`), e.g. through the OpenUI Gateway.

## Best Use of Monid

Before working a bounty, verify the official source with a real data tool.
`src/monid.js` integrates the Monid API (`https://api.monid.ai/v1`):

1. **Discover** (free) — find a verification tool in plain words.
2. **Inspect** (free) — read the endpoint schema and price first.
3. **Run** — executed with a hard `maxCost: 0` guard, so the app can never
   spend the user's Monid wallet on a paid endpoint.

The user's own Monid API key (from app.monid.ai/access/api-keys) is entered in
the app and kept in `localStorage`; it is only sent to `api.monid.ai`. Without
a key the panel shows a clearly-labelled demo catalog.

## Run it

```bash
npm install
npm run dev     # http://127.0.0.1:5173
npm run build   # static build in dist/
```

Try the three presets: a clean giveaway (WORK IT), a views-ranked creator
challenge (SKIP), and a deposit + KYC trap (SKIP) — then paste any real
bounty text and triage it against your own hard filter.

## Stack

React 19 · Vite · `@openuidev/react-lang` (OpenUI Lang Renderer) · Zod ·
Monid Discover/Inspect/Run API.
