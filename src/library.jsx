import React, { useState } from "react";
import { z } from "zod/v4";
import { defineComponent, createLibrary, action, useTriggerAction } from "@openuidev/react-lang";

// Component library the model is allowed to emit. Every answer is a screen,
// never a wall of chat text.
const Verdict = defineComponent({
  name: "Verdict",
  description: "Big verdict banner: WORK IT, SKIP, or CHECK FIRST, with a 0-100 score.",
  props: z.object({
    verdict: z.string(),
    score: z.number(),
    headline: z.string(),
    reason: z.string(),
  }),
  component: ({ props }) => {
    const tone = props.verdict === "WORK IT" ? "good" : props.verdict === "SKIP" ? "bad" : "warn";
    return (
      <section className={`verdict ${tone}`}>
        <div className="verdict-score">
          <strong>{props.score}</strong><span>/100</span>
        </div>
        <div>
          <div className="verdict-word">{props.verdict}</div>
          <h3>{props.headline}</h3>
          <p>{props.reason}</p>
        </div>
      </section>
    );
  },
});

const Metrics = defineComponent({
  name: "Metrics",
  description: "Grid of labelled numbers: prize, per winner, deadline, effort.",
  props: z.object({
    items: z.array(z.object({ label: z.string(), value: z.string(), hint: z.string() })),
  }),
  component: ({ props }) => (
    <section className="metrics">
      {props.items.map((m, i) => (
        <div className="metric" key={i}>
          <span>{m.label}</span><strong>{m.value}</strong><small>{m.hint}</small>
        </div>
      ))}
    </section>
  ),
});

const Bars = defineComponent({
  name: "Bars",
  description: "Horizontal score bars, values 0-100.",
  props: z.object({
    title: z.string(),
    items: z.array(z.object({ label: z.string(), value: z.number() })),
  }),
  component: ({ props }) => (
    <section className="card">
      <h4>{props.title}</h4>
      {props.items.map((b, i) => (
        <div className="bar-row" key={i}>
          <span>{b.label}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, b.value))}%` }} /></div>
          <b>{b.value}</b>
        </div>
      ))}
    </section>
  ),
});

const Checklist = defineComponent({
  name: "Checklist",
  description: "Filter checklist. status is pass, warn, or fail. Rows are tappable to mark verified.",
  props: z.object({
    title: z.string(),
    items: z.array(z.object({ label: z.string(), status: z.string(), note: z.string() })),
  }),
  component: ({ props }) => {
    const [done, setDone] = useState({});
    const icon = { pass: "✓", warn: "!", fail: "✕" };
    return (
      <section className="card">
        <h4>{props.title} <small className="muted">— tap a row when you verified it</small></h4>
        {props.items.map((it, i) => (
          <button type="button" key={i} className={`check ${it.status} ${done[i] ? "done" : ""}`}
            onClick={() => setDone((d) => ({ ...d, [i]: !d[i] }))}>
            <span className="check-icon">{done[i] ? "✓" : icon[it.status] || "?"}</span>
            <span className="check-label">{it.label}</span>
            <span className="check-note">{it.note}</span>
          </button>
        ))}
      </section>
    );
  },
});

const Plan = defineComponent({
  name: "Plan",
  description: "Numbered next steps, one action per step.",
  props: z.object({ title: z.string(), steps: z.array(z.string()) }),
  component: ({ props }) => (
    <section className="card">
      <h4>{props.title}</h4>
      <ol className="plan">
        {props.steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
    </section>
  ),
});

const ActionButton = defineComponent({
  name: "ActionButton",
  description: "A tappable action. kind is primary or ghost.",
  props: z.object({ label: z.string(), kind: z.string(), onClick: action().optional() }),
  component: ({ props }) => {
    const trigger = useTriggerAction();
    return (
      <button type="button" className={`action-btn ${props.kind}`}
        onClick={() => trigger(props.label, undefined, props.onClick)}>
        {props.label}
      </button>
    );
  },
});

const ButtonRow = defineComponent({
  name: "ButtonRow",
  description: "Row of action buttons.",
  props: z.object({ items: z.array(ActionButton.ref) }),
  component: ({ props, renderNode }) => <section className="button-row">{renderNode(props.items)}</section>,
});

const Note = defineComponent({
  name: "Note",
  description: "One short warning or footnote line.",
  props: z.object({ text: z.string() }),
  component: ({ props }) => <p className="note">⚠ {props.text}</p>,
});

const Screen = defineComponent({
  name: "Screen",
  description: "Root screen: title, subtitle, then stacked blocks.",
  props: z.object({
    title: z.string(),
    subtitle: z.string(),
    children: z.array(z.union([Verdict.ref, Metrics.ref, Bars.ref, Checklist.ref, Plan.ref, ButtonRow.ref, Note.ref])),
  }),
  component: ({ props, renderNode }) => (
    <div className="screen">
      <header><h2>{props.title}</h2><p>{props.subtitle}</p></header>
      {renderNode(props.children)}
    </div>
  ),
});

export const library = createLibrary({
  components: [Screen, Verdict, Metrics, Bars, Checklist, Plan, ButtonRow, ActionButton, Note],
  root: "Screen",
});
