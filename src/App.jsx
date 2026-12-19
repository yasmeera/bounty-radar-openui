import React, { useEffect, useRef, useState } from "react";
import { Renderer } from "@openuidev/react-lang";
import { library } from "./library.jsx";
import { analyze, PRESETS } from "./engine.js";
import { monidDiscover, monidInspect, monidRun, DEMO_TOOLS } from "./monid.js";

export default function App() {
  const [text, setText] = useState(PRESETS[0].text);
  const [filters, setFilters] = useState({ noKyc: true, noDeposit: true });
  const [program, setProgram] = useState("");
  const [streamed, setStreamed] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [toast, setToast] = useState("");
  const [queue, setQueue] = useState([]);
  const timer = useRef(null);

  // Monid state
  const [monidKey, setMonidKey] = useState(() => localStorage.getItem("monidKey") || "");
  const [monidQuery, setMonidQuery] = useState("twitter post scraper verify giveaway");
  const [tools, setTools] = useState(null);
  const [monidLog, setMonidLog] = useState("");
  const [monidBusy, setMonidBusy] = useState(false);
  const monidRef = useRef(null);

  function runAnalysis(input = text) {
    const { program: prog } = analyze(input, filters);
    setProgram(prog);
    const lines = prog.split("\n");
    setStreamed("");
    setStreaming(true);
    clearInterval(timer.current);
    let i = 0;
    timer.current = setInterval(() => {
      i += 1;
      setStreamed(lines.slice(0, i).join("\n"));
      if (i >= lines.length) { clearInterval(timer.current); setStreaming(false); }
    }, 110);
  }

  useEffect(() => { runAnalysis(PRESETS[0].text); }, []); // eslint-disable-line

  function onAction(event) {
    const msg = event.humanFriendlyMessage || event.params?.message || "";
    if (msg === "queue") {
      setQueue((q) => [...q, text.slice(0, 60) + "…"]);
      setToast("Added to your queue. Work it one item at a time.");
    } else if (msg === "skip") {
      setToast("Skipped and logged. Next item.");
    } else if (msg === "verify-monid") {
      monidRef.current?.scrollIntoView({ behavior: "smooth" });
      setToast("Use Monid below to verify the official source before you work it.");
    }
  }

  async function discover() {
    if (!monidKey.trim()) {
      setTools(DEMO_TOOLS);
      setMonidLog("Demo catalog shown — paste your Monid API key to run a live Discover (free).");
      return;
    }
    localStorage.setItem("monidKey", monidKey.trim());
    setMonidBusy(true); setMonidLog("Discovering tools on Monid…");
    try {
      const data = await monidDiscover(monidKey.trim(), monidQuery);
      const list = data.results || data.tools || data.endpoints || data.data || [];
      setTools(Array.isArray(list) ? list.slice(0, 6) : []);
      setMonidLog(`Live Discover returned ${Array.isArray(list) ? list.length : 0} tools. Discover is free.`);
    } catch (e) {
      setMonidLog(`Discover failed: ${e.message}`);
    } finally { setMonidBusy(false); }
  }

  async function inspect(tool) {
    if (!monidKey.trim()) { setMonidLog("Inspect needs your Monid API key (Inspect itself is free)."); return; }
    setMonidBusy(true);
    try {
      const data = await monidInspect(monidKey.trim(), tool.provider, tool.endpoint);
      setMonidLog(`Inspect ${tool.provider}${tool.endpoint}: ${JSON.stringify(data).slice(0, 420)}…`);
    } catch (e) { setMonidLog(`Inspect failed: ${e.message}`); }
    finally { setMonidBusy(false); }
  }

  async function runTool(tool) {
    if (!monidKey.trim()) { setMonidLog("Run needs your Monid API key. This app always sends maxCost: 0, so only free endpoints can run."); return; }
    setMonidBusy(true);
    try {
      const data = await monidRun(monidKey.trim(), tool.provider, tool.endpoint, { query: monidQuery }, 0);
      setMonidLog(`Run finished (maxCost 0 guard): ${JSON.stringify(data).slice(0, 420)}…`);
    } catch (e) { setMonidLog(`Run stopped: ${e.message}`); }
    finally { setMonidBusy(false); }
  }

  return (
    <div className="app">
      <header className="top">
        <div className="logo">◎</div>
        <div>
          <h1>Bounty Radar</h1>
          <p>Burn the chat. Paste a bounty, get a screen — verdict, score, checklist, plan.</p>
        </div>
        <span className="badge">OpenUI Lang · Renderer</span>
      </header>

      <main className="layout">
        <section className="panel input-panel">
          <h2>1 · Paste the bounty</h2>
          <div className="chips">
            {PRESETS.map((p) => (
              <button key={p.name} type="button" className="chip"
                onClick={() => { setText(p.text); runAnalysis(p.text); }}>{p.name}</button>
            ))}
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7}
            placeholder="Paste the giveaway / quest / contest text here…" />
          <label className="toggle">
            <input type="checkbox" checked={filters.noKyc}
              onChange={(e) => setFilters({ ...filters, noKyc: e.target.checked })} />
            Hard-skip KYC / ID upload
          </label>
          <label className="toggle">
            <input type="checkbox" checked={filters.noDeposit}
              onChange={(e) => setFilters({ ...filters, noDeposit: e.target.checked })} />
            Hard-skip locked deposits
          </label>
          <button type="button" className="primary big" onClick={() => runAnalysis()}>
            Triage it →
          </button>
          {queue.length > 0 && (
            <div className="queue"><h3>Queue ({queue.length})</h3>
              {queue.map((q, i) => <div key={i} className="queue-item">{i + 1}. {q}</div>)}
            </div>
          )}
        </section>

        <section className="panel output-panel">
          <div className="output-head">
            <h2>2 · The answer is a screen</h2>
            <button type="button" className="chip" onClick={() => setShowCode(!showCode)}>
              {showCode ? "Hide" : "Show"} OpenUI Lang
            </button>
          </div>
          <Renderer library={library} response={streamed} isStreaming={streaming} onAction={onAction} />
          {showCode && <pre className="code">{program}</pre>}
        </section>
      </main>

      <section className="panel monid" ref={monidRef}>
        <h2>3 · Verify with Monid <span className="badge alt">Best Use of Monid</span></h2>
        <p className="muted">
          Before working a bounty, verify the official source with a real data tool.
          Monid is one API in front of thousands of endpoints: <b>Discover</b> (free) →
          <b> Inspect</b> schema &amp; price (free) → <b>Run</b> with a hard <code>maxCost: 0</code> guard,
          so this app can never spend your wallet on a paid endpoint.
        </p>
        <div className="monid-row">
          <input type="password" placeholder="Monid API key (app.monid.ai/access/api-keys)"
            value={monidKey} onChange={(e) => setMonidKey(e.target.value)} />
          <input type="text" value={monidQuery} onChange={(e) => setMonidQuery(e.target.value)}
            placeholder="What do you need to verify?" />
          <button type="button" className="primary" disabled={monidBusy} onClick={discover}>
            {monidBusy ? "Working…" : "Discover tools"}
          </button>
        </div>
        {tools && (
          <div className="tools">
            {tools.map((tool, i) => (
              <div className="tool" key={i}>
                <strong>{tool.name || tool.title || `${tool.provider}${tool.endpoint}`}</strong>
                <code>{tool.provider}{tool.endpoint}</code>
                <p>{tool.blurb || tool.description || ""}</p>
                <div className="tool-actions">
                  <button type="button" className="chip" onClick={() => inspect(tool)}>Inspect (free)</button>
                  <button type="button" className="chip" onClick={() => runTool(tool)}>Run · maxCost 0</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {monidLog && <p className="monid-log">{monidLog}</p>}
      </section>

      <footer>
        Built with OpenUI Lang + <code>@openuidev/react-lang</code> Renderer. The model emits
        components, not paragraphs. Monid key stays in your browser.
      </footer>
      {toast && <div className="toast" onClick={() => setToast("")}>{toast}</div>}
    </div>
  );
}
