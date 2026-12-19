// Local triage engine. In production this is the model call: the system prompt
// is generated from the component library (library.prompt()) and the model
// answers in OpenUI Lang. Here a deterministic rules engine emits the same
// OpenUI Lang so the demo runs offline with no API key.
const q = (s) => JSON.stringify(String(s));

export function analyze(text, filters) {
  const t = " " + text.toLowerCase().replace(/\b(no|without|zero|free of)\s+(kyc|deposit|staking|stake|trading|volume|referrals?|id upload)\b/g, " ") + " ";
  const has = (...words) => words.some((w) => t.includes(w));

  const clean = text.replace(/,/g, "");
  const prizeMatch = clean.match(/\$\s?(\d+(?:\.\d+)?)\s?(k)?/i) || clean.match(/(\d+(?:\.\d+)?)\s?(k)?\s?(?:USDT|USDC|USD)\b/i);
  const prize = prizeMatch ? parseFloat(prizeMatch[1]) * (prizeMatch[2] ? 1000 : 1) : null;
  const winnersMatch = t.match(/(\d+)\s*(winners|pemenang)/);
  const winners = winnersMatch ? parseInt(winnersMatch[1], 10) : null;
  const perWinner = prize && winners ? prize / winners : prize;

  const kyc = has("kyc", "upload id", "identity verification", "passport", "ktp");
  const deposit = has("deposit", "stake", "wager", "top up", "fund your");
  const views = has("views", "impressions", "most viewed", "engagement");
  const referral = has("referral", "invite friends", "invite 10", "refer friends");
  const volume = has("trading volume", "trade volume", "volume target", "swap $", "volume of");
  const socialOnly = has("follow", "join telegram", "join discord", "like", "repost", "retweet", "quote");
  const quiz = has("quiz", "survey", "form");
  const payoutClear = has("usdt", "usdc", "paid via", "payout", "distributed", "bank transfer", "wise", "payoneer");
  const deadline = (text.match(/(?:closes?|deadline|ends?|until)\s+([A-Za-z]{3,9}\s?\d{1,2})/i) || [])[1] || null;

  const checks = [];
  const add = (label, bad, note, unknownNote) =>
    checks.push({ label, status: bad ? "fail" : unknownNote ? "warn" : "pass", note: bad ? note : unknownNote || "clean" });

  add("No KYC / ID upload", kyc && filters.noKyc, "ID upload required — hard skip", kyc ? "KYC mentioned" : null);
  add("No locked deposit", deposit && filters.noDeposit, "deposit/stake required", deposit ? "deposit mentioned" : null);
  add("Not judged by views", views, "ranked by views/engagement — small accounts lose");
  add("Referrals ≤ 10% of judging", referral, "referral-driven");
  add("No required trading volume", volume, "volume requirement");
  add("Payout method stated", false, "", payoutClear ? null : "not stated — verify before working");
  add("Deadline stated", false, "", deadline ? null : "no deadline found — verify it is still open");

  const fails = checks.filter((c) => c.status === "fail").length;
  const warns = checks.filter((c) => c.status === "warn").length;

  let score = 92 - fails * 34 - warns * 9;
  if (perWinner !== null && perWinner < 0.5) score -= 25;
  if (socialOnly && !deposit && !kyc) score += 4;
  score = Math.max(2, Math.min(98, Math.round(score)));

  const verdict = fails > 0 ? "SKIP" : warns > 0 ? "CHECK FIRST" : "WORK IT";
  const headline =
    verdict === "WORK IT" ? "Clean tasks, real payout. Queue it."
    : verdict === "SKIP" ? "Fails your filter. Do not spend time on it."
    : "Promising, but verify the unknowns first.";
  const reason =
    fails > 0 ? `${fails} hard filter${fails > 1 ? "s" : ""} failed — see the red rows below.`
    : warns > 0 ? `${warns} thing${warns > 1 ? "s" : ""} not proven yet — payout and deadline decide.`
    : "Social tasks only, payout and deadline stated, nothing locked.";

  const effort = quiz ? "5 min" : socialOnly ? "3 min" : "30+ min";
  const metrics = [
    { label: "Prize pool", value: prize ? `$${prize.toLocaleString()}` : "?", hint: winners ? `${winners} winners` : "winners unstated" },
    { label: "Per winner", value: perWinner ? `$${perWinner % 1 ? perWinner.toFixed(2) : perWinner}` : "?", hint: perWinner && perWinner < 0.5 ? "below $0.50 floor" : "before fees" },
    { label: "Deadline", value: deadline || "?", hint: deadline ? "submit before this" : "verify still open" },
    { label: "Effort", value: effort, hint: "phone only" },
  ];

  const bars = [
    { label: "Payout clarity", value: payoutClear ? 90 : 35 },
    { label: "Task safety", value: Math.max(5, 100 - fails * 40) },
    { label: "Win chance", value: winners ? Math.min(85, 20 + winners) : 40 },
    { label: "Time value", value: socialOnly || quiz ? 88 : 45 },
  ];

  const steps =
    verdict === "SKIP"
      ? ["Do not register or deposit anything.", "Log it as skipped so it is not re-checked.", "Move to the next item in the queue."]
      : [
          "Open the official post and confirm the deadline is still open.",
          socialOnly ? "Do the social tasks: follow, join, repost." : "Complete the required tasks one by one.",
          "Submit from your own account, then screenshot the confirmation.",
          "Never pay a fee to claim — winners are paid, they do not pay.",
        ];

  const lines = [
    `root = Screen(${q("Bounty triage")}, ${q("One screen. No chat wall. Tap, verify, decide.")}, [verdict, metrics, bars, checks, plan, actions, note])`,
    `verdict = Verdict(${q(verdict)}, ${score}, ${q(headline)}, ${q(reason)})`,
    `metrics = Metrics([${metrics.map((m) => `{label: ${q(m.label)}, value: ${q(m.value)}, hint: ${q(m.hint)}}`).join(", ")}])`,
    `bars = Bars(${q("Why this score")}, [${bars.map((b) => `{label: ${q(b.label)}, value: ${b.value}}`).join(", ")}])`,
    `checks = Checklist(${q("Your hard filter")}, [${checks.map((c) => `{label: ${q(c.label)}, status: ${q(c.status)}, note: ${q(c.note)}}`).join(", ")}])`,
    `plan = Plan(${q("Next steps")}, [${steps.map(q).join(", ")}])`,
    `actions = ButtonRow([queueBtn, verifyBtn, skipBtn])`,
    `queueBtn = ActionButton(${q(verdict === "SKIP" ? "Log as skipped" : "Add to queue")}, "primary", @ToAssistant(${q("queue")}))`,
    `verifyBtn = ActionButton("Verify with Monid", "ghost", @ToAssistant("verify-monid"))`,
    `skipBtn = ActionButton("Skip", "ghost", @ToAssistant("skip"))`,
    `note = Note(${q("Rendered from OpenUI Lang streamed line by line — the model picks the screen, not the paragraph.")})`,
  ];
  return { program: lines.join("\n"), verdict, score };
}

export const PRESETS = [
  {
    name: "Clean giveaway",
    text: "ONRAKE x TaskOn: 500 USDT for 50 winners, 10 USDT each, lucky draw paid via TaskOn. Tasks: follow on X and join the Telegram community. Closes Dec 31. No deposit, no trading.",
  },
  {
    name: "Views trap",
    text: "Creator Challenge: $30,000 prize pool. Top 20 creators ranked by views, minimum 500 views and 5 engagements to share the pool, referral signups break ties. Closes Dec 30.",
  },
  {
    name: "Deposit + KYC trap",
    text: "Holiday giveaway: $1,000 for 10 winners. Deposit $50, trade the volume target, and complete KYC with ID upload to claim your prize. Ends Dec 25.",
  },
];
