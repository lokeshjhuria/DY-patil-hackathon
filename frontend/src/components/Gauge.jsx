import React from "react";

/** Half-circle SVG gauge. 0-100 value with semantic color band. */
export default function Gauge({ value = 0, size = 220, label = "Overall Score", sublabel }) {
  const v = Math.max(0, Math.min(100, value));
  const r = size / 2 - 14;
  const cx = size / 2;
  const cy = size / 2 + 10;
  const circ = Math.PI * r;
  const offset = circ - (v / 100) * circ;

  const color = v < 40 ? "rgb(255 51 102)" : v < 70 ? "rgb(255 204 0)" : "rgb(0 229 153)";
  const glow = v < 40 ? "glow-danger" : v < 70 ? "glow-warning" : "glow-success";

  return (
    <div className="flex flex-col items-center" data-testid="score-gauge">
      <svg width={size} height={size / 2 + 24} viewBox={`0 0 ${size} ${size / 2 + 24}`}>
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className={glow}
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <div className="-mt-10 text-center">
        <div className="font-mono-data text-5xl font-bold" style={{ color }}>
          {Math.round(v)}
        </div>
        <div className="overline mt-1">{label}</div>
        {sublabel && <div className="text-xs text-[rgb(var(--text-tertiary))] mt-1 font-mono-data">{sublabel}</div>}
      </div>
    </div>
  );
}
