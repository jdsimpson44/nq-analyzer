"use client";
import { useState, useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Target,
  Clock,
  BarChart3,
  Zap,
  Layers,
  AlertTriangle,
  Copy,
  RotateCcw,
  Check,
  Settings2,
} from "lucide-react";

export default function SetupAnalyzer() {
  const [direction, setDirection] = useState("long");
  const [scores, setScores] = useState({
    trend: null,
    level: null,
    pattern: null,
    volume: null,
    time: null,
    volatility: null,
    momentum: null,
  });
  const [thesis, setThesis] = useState("");
  const [risk, setRisk] = useState({ stop: "", target: "", size: "" });
  const [copied, setCopied] = useState(false);
  const [showWeights, setShowWeights] = useState(false);
  const [weights, setWeights] = useState({
    trend: 20,
    level: 20,
    pattern: 15,
    volume: 15,
    time: 10,
    volatility: 10,
    momentum: 10,
  });

  const factors = [
    {
      key: "trend",
      label: "Trend Alignment",
      sub: "Weekly / Daily / 1H",
      icon: TrendingUp,
      options: [
        { v: 100, l: "All 3 TFs aligned" },
        { v: 65, l: "2 of 3 aligned" },
        { v: 30, l: "1 of 3 aligned" },
        { v: 0, l: "Counter-trend" },
      ],
    },
    {
      key: "level",
      label: "Key Level",
      sub: "VWAP / PDH / PDL / Round",
      icon: Target,
      options: [
        { v: 100, l: "At HTF level" },
        { v: 70, l: "Approaching (<10pt)" },
        { v: 35, l: "Mid-range" },
        { v: 0, l: "Chop / no edge" },
      ],
    },
    {
      key: "pattern",
      label: "Setup Pattern",
      sub: "Structure + trigger",
      icon: Layers,
      options: [
        { v: 100, l: "Break + retest" },
        { v: 90, l: "Pullback in trend" },
        { v: 85, l: "Liquidity sweep" },
        { v: 60, l: "Range extreme" },
        { v: 10, l: "Choppy / unclear" },
      ],
    },
    {
      key: "volume",
      label: "Volume",
      sub: "Confirmation",
      icon: BarChart3,
      options: [
        { v: 100, l: "Above avg, confirming" },
        { v: 60, l: "Average" },
        { v: 30, l: "Below avg" },
        { v: 10, l: "Divergent" },
      ],
    },
    {
      key: "time",
      label: "Time of Day",
      sub: "ET session",
      icon: Clock,
      options: [
        { v: 100, l: "9:30–10:30 Open" },
        { v: 85, l: "10:30–11:30" },
        { v: 80, l: "1:30–3:00 PM" },
        { v: 65, l: "3:00–4:00 Close" },
        { v: 25, l: "11:30–1:30 Lunch" },
      ],
    },
    {
      key: "volatility",
      label: "Volatility",
      sub: "ATR context",
      icon: Zap,
      options: [
        { v: 100, l: "Normal ATR range" },
        { v: 70, l: "Compressed / coiled" },
        { v: 30, l: "Extended >1.5× ATR" },
        { v: 20, l: "Extreme / news driven" },
      ],
    },
    {
      key: "momentum",
      label: "Momentum",
      sub: "RSI / MACD",
      icon: Activity,
      options: [
        { v: 100, l: "Aligned, room to run" },
        { v: 70, l: "Neutral" },
        { v: 40, l: "Near OB / OS" },
        { v: 10, l: "Divergent" },
      ],
    },
  ];

  const totalWeight = useMemo(
    () => Object.values(weights).reduce((a, b) => a + b, 0),
    [weights]
  );

  const weightedScore = useMemo(() => {
    let sum = 0;
    let activeWeight = 0;
    for (const f of factors) {
      if (scores[f.key] !== null) {
        sum += scores[f.key] * (weights[f.key] / 100);
        activeWeight += weights[f.key];
      }
    }
    if (activeWeight === 0) return null;
    return Math.round((sum / activeWeight) * 100);
  }, [scores, weights]);

  const filledCount = Object.values(scores).filter((v) => v !== null).length;

  const verdict = useMemo(() => {
    if (weightedScore === null)
      return { label: "—", color: "text-zinc-500", bg: "bg-zinc-800", note: "Score the factors above" };
    if (weightedScore >= 80)
      return {
        label: "A+ SETUP",
        color: "text-emerald-400",
        bg: "bg-emerald-500/10 border-emerald-500/30",
        note: "Rare alignment. Full size if rules met.",
      };
    if (weightedScore >= 65)
      return {
        label: "QUALITY",
        color: "text-emerald-300",
        bg: "bg-emerald-500/5 border-emerald-500/20",
        note: "Solid edge. Standard size.",
      };
    if (weightedScore >= 50)
      return {
        label: "MARGINAL",
        color: "text-amber-400",
        bg: "bg-amber-500/10 border-amber-500/30",
        note: "Reduced size or pass. Don't force it.",
      };
    return {
      label: "PASS",
      color: "text-rose-400",
      bg: "bg-rose-500/10 border-rose-500/30",
      note: "No trade. Wait for better.",
    };
  }, [weightedScore]);

  const handleScore = (key, value) => {
    setScores((prev) => ({ ...prev, [key]: prev[key] === value ? null : value }));
  };

  const handleReset = () => {
    setScores({
      trend: null,
      level: null,
      pattern: null,
      volume: null,
      time: null,
      volatility: null,
      momentum: null,
    });
    setThesis("");
    setRisk({ stop: "", target: "", size: "" });
  };

  const handleCopy = () => {
    const now = new Date().toLocaleString("en-US", { timeZone: "America/New_York" });
    const breakdown = factors
      .map((f) => `  ${f.label.padEnd(20)} ${scores[f.key] !== null ? scores[f.key] + "/100" : "—"}`)
      .join("\n");
    const summary = `NQ SETUP — ${now} ET
Direction:  ${direction.toUpperCase()}
Score:      ${weightedScore ?? "—"}/100
Verdict:    ${verdict.label}

Breakdown:
${breakdown}

Risk:
  Stop:     ${risk.stop || "—"}
  Target:   ${risk.target || "—"}
  Size:     ${risk.size || "—"}

Thesis:
${thesis || "—"}`;
    const copyToClipboard = async (text) => {
      // Try modern clipboard API first
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch (e) {
        // Fall through to legacy method
      }
      // Fallback: hidden textarea + execCommand (works in sandboxed iframes)
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        ta.style.top = "0";
        ta.setAttribute("readonly", "");
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        return ok;
      } catch (e) {
        return false;
      }
    };

    copyToClipboard(summary).then((ok) => {
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    });
  };

  const ringColor =
    weightedScore === null
      ? "stroke-zinc-700"
      : weightedScore >= 80
      ? "stroke-emerald-400"
      : weightedScore >= 65
      ? "stroke-emerald-300"
      : weightedScore >= 50
      ? "stroke-amber-400"
      : "stroke-rose-400";

  const dashOffset = weightedScore === null ? 283 : 283 - (283 * weightedScore) / 100;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-mono p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8 pb-6 border-b border-zinc-800">
          <div>
            <div className="text-xs tracking-[0.3em] text-zinc-500 mb-2">SIMPSON · TECH · RESOURCES</div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              NQ <span className="text-cyan-400">SETUP</span> ANALYZER
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Confluence scoring for Nasdaq-100 futures. Score factors, get verdict, journal trade.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex bg-zinc-900 border border-zinc-800 rounded-md overflow-hidden">
              <button
                onClick={() => setDirection("long")}
                className={`px-4 py-2 text-xs tracking-wider flex items-center gap-2 transition ${
                  direction === "long" ? "bg-emerald-500/20 text-emerald-300" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <TrendingUp size={14} /> LONG
              </button>
              <button
                onClick={() => setDirection("short")}
                className={`px-4 py-2 text-xs tracking-wider flex items-center gap-2 transition ${
                  direction === "short" ? "bg-rose-500/20 text-rose-300" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <TrendingDown size={14} /> SHORT
              </button>
            </div>
            <button
              onClick={handleReset}
              className="p-2 bg-zinc-900 border border-zinc-800 rounded-md text-zinc-500 hover:text-zinc-300 transition"
              title="Reset"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Factors */}
          <div className="lg:col-span-3 space-y-3">
            <div className="flex items-center justify-between mb-1">
              <div className="text-xs tracking-[0.2em] text-zinc-500">CONFLUENCE FACTORS</div>
              <div className="text-xs text-zinc-600">{filledCount}/7 scored</div>
            </div>
            {factors.map((f) => {
              const Icon = f.icon;
              const current = scores[f.key];
              return (
                <div
                  key={f.key}
                  className="bg-zinc-900/40 border border-zinc-800 rounded-md p-4 hover:border-zinc-700 transition"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Icon size={16} className="text-cyan-400" />
                      <div>
                        <div className="text-sm font-semibold">{f.label}</div>
                        <div className="text-xs text-zinc-500">{f.sub}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-xs text-zinc-600">w {weights[f.key]}%</div>
                      <div
                        className={`text-sm font-bold tabular-nums ${
                          current === null ? "text-zinc-700" : current >= 70 ? "text-emerald-400" : current >= 40 ? "text-amber-400" : "text-rose-400"
                        }`}
                      >
                        {current === null ? "—" : current}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {f.options.map((opt) => (
                      <button
                        key={opt.v}
                        onClick={() => handleScore(f.key, opt.v)}
                        className={`text-xs px-3 py-1.5 rounded border transition ${
                          current === opt.v
                            ? opt.v >= 70
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                              : opt.v >= 40
                              ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                              : "bg-rose-500/15 border-rose-500/40 text-rose-300"
                            : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Weights tuner */}
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-md">
              <button
                onClick={() => setShowWeights(!showWeights)}
                className="w-full flex items-center justify-between p-4 text-xs tracking-[0.2em] text-zinc-500 hover:text-zinc-300 transition"
              >
                <span className="flex items-center gap-2">
                  <Settings2 size={14} /> ADJUST WEIGHTS
                </span>
                <span className="text-zinc-600">{totalWeight}% total</span>
              </button>
              {showWeights && (
                <div className="px-4 pb-4 space-y-2 border-t border-zinc-800 pt-3">
                  {factors.map((f) => (
                    <div key={f.key} className="flex items-center gap-3">
                      <div className="text-xs text-zinc-400 w-32">{f.label}</div>
                      <input
                        type="range"
                        min="0"
                        max="40"
                        value={weights[f.key]}
                        onChange={(e) =>
                          setWeights({ ...weights, [f.key]: parseInt(e.target.value) })
                        }
                        className="flex-1 accent-cyan-400"
                      />
                      <div className="text-xs tabular-nums w-10 text-right text-zinc-300">
                        {weights[f.key]}%
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Score readout */}
          <div className="lg:col-span-2 space-y-4">
            <div className={`border rounded-md p-6 ${verdict.bg}`}>
              <div className="text-xs tracking-[0.3em] text-zinc-500 mb-4">SETUP SCORE</div>

              <div className="flex items-center gap-6">
                <div className="relative w-28 h-28 flex-shrink-0">
                  <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      fill="none"
                      strokeWidth="6"
                      className="stroke-zinc-800"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      fill="none"
                      strokeWidth="6"
                      strokeDasharray="283"
                      strokeDashoffset={dashOffset}
                      strokeLinecap="round"
                      className={`${ringColor} transition-all duration-500`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <div className={`text-3xl font-bold tabular-nums ${verdict.color}`}>
                      {weightedScore ?? "—"}
                    </div>
                    <div className="text-[10px] tracking-widest text-zinc-500">/ 100</div>
                  </div>
                </div>
                <div className="flex-1">
                  <div className={`text-xl font-bold tracking-wide ${verdict.color}`}>
                    {verdict.label}
                  </div>
                  <div className="text-xs text-zinc-400 mt-1 leading-relaxed">{verdict.note}</div>
                </div>
              </div>
            </div>

            {/* Breakdown */}
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-md p-4">
              <div className="text-xs tracking-[0.2em] text-zinc-500 mb-3">BREAKDOWN</div>
              <div className="space-y-1.5">
                {factors.map((f) => {
                  const v = scores[f.key];
                  return (
                    <div key={f.key} className="flex items-center gap-3">
                      <div className="text-xs text-zinc-400 flex-1 truncate">{f.label}</div>
                      <div className="w-24 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            v === null
                              ? ""
                              : v >= 70
                              ? "bg-emerald-400"
                              : v >= 40
                              ? "bg-amber-400"
                              : "bg-rose-400"
                          }`}
                          style={{ width: v === null ? "0%" : `${v}%` }}
                        />
                      </div>
                      <div className="text-xs tabular-nums w-8 text-right text-zinc-500">
                        {v ?? "—"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Risk */}
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-md p-4">
              <div className="text-xs tracking-[0.2em] text-zinc-500 mb-3">RISK PARAMETERS</div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] tracking-wider text-zinc-500">STOP</label>
                  <input
                    value={risk.stop}
                    onChange={(e) => setRisk({ ...risk, stop: e.target.value })}
                    placeholder="—"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-sm tabular-nums focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] tracking-wider text-zinc-500">TARGET</label>
                  <input
                    value={risk.target}
                    onChange={(e) => setRisk({ ...risk, target: e.target.value })}
                    placeholder="—"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-sm tabular-nums focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] tracking-wider text-zinc-500">SIZE</label>
                  <input
                    value={risk.size}
                    onChange={(e) => setRisk({ ...risk, size: e.target.value })}
                    placeholder="—"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-sm tabular-nums focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
              </div>
            </div>

            {/* Thesis */}
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-md p-4">
              <div className="text-xs tracking-[0.2em] text-zinc-500 mb-2">TRADE THESIS</div>
              <textarea
                value={thesis}
                onChange={(e) => setThesis(e.target.value)}
                placeholder="Why this trade? What invalidates it?"
                rows={3}
                className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-cyan-500/50 resize-none"
              />
              <button
                onClick={handleCopy}
                disabled={weightedScore === null}
                className="mt-3 w-full flex items-center justify-center gap-2 bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-30 disabled:cursor-not-allowed py-2 rounded text-xs tracking-wider transition"
              >
                {copied ? (
                  <>
                    <Check size={14} /> COPIED
                  </>
                ) : (
                  <>
                    <Copy size={14} /> COPY JOURNAL ENTRY
                  </>
                )}
              </button>
            </div>

            {/* Disclaimer */}
            <div className="flex gap-2 text-[11px] text-zinc-500 leading-relaxed p-3 border border-zinc-800/60 rounded-md">
              <AlertTriangle size={14} className="text-amber-500/70 flex-shrink-0 mt-0.5" />
              <div>
                Educational tool. Not financial advice. Confluence does not predict outcomes — it
                systematizes a checklist. Stops, position sizing, and max daily loss matter more
                than entry quality.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}