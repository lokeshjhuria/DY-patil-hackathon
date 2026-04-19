import React from "react";

const COLORS = [
  "rgba(255,255,255,0.05)",
  "rgba(0,229,153,0.25)",
  "rgba(0,229,153,0.45)",
  "rgba(0,229,153,0.7)",
  "rgb(0,229,153)",
];

export default function CommitHeatmap({ grid }) {
  // grid: 52 weeks x 7 days
  if (!grid || !grid.length) return null;
  return (
    <div className="overflow-x-auto" data-testid="commit-heatmap">
      <div className="flex gap-[3px] min-w-max">
        {grid.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {week.map((v, di) => (
              <div
                key={di}
                title={`level ${v}`}
                className="w-[11px] h-[11px]"
                style={{ background: COLORS[Math.min(4, Math.max(0, v))] }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-3 text-xs text-[rgb(var(--text-tertiary))] font-mono-data">
        <span>less</span>
        {COLORS.map((c, i) => (
          <div key={i} className="w-[10px] h-[10px]" style={{ background: c }} />
        ))}
        <span>more</span>
      </div>
    </div>
  );
}
