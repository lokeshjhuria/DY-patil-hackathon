import React from "react";
import { GraduationCap, Code2, Rocket } from "lucide-react";

const ROLE_META = {
  Intern: { icon: GraduationCap, color: "rgb(0,163,255)" },
  SDE1: { icon: Code2, color: "rgb(0,229,153)" },
  SDE2: { icon: Rocket, color: "rgb(255,204,0)" },
};

function Ring({ value, color, size = 86 }) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  const off = c - (value / 100) * c;
  return (
    <svg width={size} height={size} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="4" fill="none" />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        stroke={color} strokeWidth="4" fill="none"
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        strokeDasharray={c} strokeDashoffset={off}
        style={{ transition: "stroke-dashoffset 1s" }}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle"
        fontFamily="JetBrains Mono" fontSize="16" fontWeight="700" fill={color}>
        {Math.round(value)}%
      </text>
    </svg>
  );
}

export default function RoleMatchCard({ role, match_pct, rationale }) {
  const meta = ROLE_META[role] || ROLE_META.SDE1;
  const Icon = meta.icon;
  return (
    <div
      className="brutal-surface p-5 flex items-center gap-5 hover-lift"
      data-testid={`role-match-${role.toLowerCase()}`}
    >
      <Ring value={match_pct} color={meta.color} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <Icon className="w-4 h-4" style={{ color: meta.color }} />
          <span className="overline" style={{ color: meta.color }}>{role}</span>
        </div>
        <div className="font-display text-xl mb-1">{role} Match</div>
        <p className="text-xs text-white/50">{rationale}</p>
      </div>
    </div>
  );
}
