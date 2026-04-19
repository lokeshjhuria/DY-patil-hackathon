import React, { useEffect, useState } from "react";

const MESSAGES = [
  "Fetching GitHub profile…",
  "Enumerating repositories…",
  "Sampling commit history…",
  "Running AI-commit detector…",
  "Computing language vectors…",
  "Evaluating architecture signals…",
  "Calibrating skill scores…",
  "Generating gap analysis…",
];

export default function AnalyzingOverlay({ show }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!show) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % MESSAGES.length), 1400);
    return () => clearInterval(t);
  }, [show]);
  if (!show) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center" data-testid="analyzing-overlay">
      <div className="brutal-surface w-[420px] max-w-[90vw] p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] overflow-hidden">
          <div className="trace-beam absolute inset-0" />
        </div>
        <div className="overline mb-3">Analyzing your profile</div>
        <div className="font-display text-2xl mb-6">Not what you claim.<br /><span className="text-[rgb(0_229_153)]">What your code proves.</span></div>
        <div className="font-mono-data text-sm text-white/70 min-h-[20px]">
          <span className="text-[rgb(0_229_153)] pulse-dot mr-2">●</span>
          {MESSAGES[idx]}
        </div>
        <div className="mt-6 space-y-2">
          {MESSAGES.slice(0, idx + 1).map((m, i) => (
            <div key={i} className="text-xs font-mono-data text-white/40 flex items-center gap-2">
              <span className="text-[rgb(0_229_153)]">✓</span>
              {m}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
