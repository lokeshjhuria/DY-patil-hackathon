import React from "react";
import * as LIcons from "lucide-react";

const ICON_MAP = {
  "alert-triangle": LIcons.AlertTriangle,
  "layers": LIcons.Layers,
  "flask-conical": LIcons.FlaskConical,
  "git-branch": LIcons.GitBranch,
  "code-2": LIcons.Code2,
  "database": LIcons.Database,
  "lock": LIcons.Lock,
  "file-text": LIcons.FileText,
  "test-tube": LIcons.TestTube2,
  "workflow": LIcons.Workflow,
  "accessibility": LIcons.Accessibility,
  "network": LIcons.Network,
};

const SEV = {
  high: { color: "rgb(255,51,102)", bg: "rgba(255,51,102,0.08)", border: "rgba(255,51,102,0.35)", label: "HIGH" },
  medium: { color: "rgb(255,204,0)", bg: "rgba(255,204,0,0.06)", border: "rgba(255,204,0,0.3)", label: "MED" },
  low: { color: "rgb(0,229,153)", bg: "rgba(0,229,153,0.06)", border: "rgba(0,229,153,0.28)", label: "LOW" },
};

export default function GapAnalysisList({ gaps = [] }) {
  if (!gaps.length) return <div className="text-sm text-white/50">No gaps detected.</div>;
  return (
    <ul className="flex flex-col" data-testid="gap-analysis-list">
      {gaps.map((g, i) => {
        const Icon = ICON_MAP[g.icon] || LIcons.AlertCircle;
        const s = SEV[g.severity] || SEV.medium;
        const traces = (g.trace || []).filter((t) => t && (t.repo || t.evidence || t.url));
        return (
          <li
            key={i}
            data-testid={`gap-item-${i}`}
            className="flex gap-4 p-4 border-b border-white/5 hover-lift"
            style={{ borderLeft: `2px solid ${s.color}`, background: s.bg }}
          >
            <div
              className="w-9 h-9 shrink-0 grid place-items-center"
              style={{ background: "rgba(0,0,0,0.4)", border: `1px solid ${s.border}` }}
            >
              <Icon className="w-4 h-4" style={{ color: s.color }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <span className="font-mono-data text-[10px] font-bold" style={{ color: s.color }}>
                  {s.label}
                </span>
                <span className="text-sm font-medium">{g.title}</span>
              </div>
              <p className="text-sm text-white/60 leading-relaxed">{g.detail}</p>

              {traces.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/5" data-testid={`gap-trace-${i}`}>
                  <div className="overline mb-2" style={{ color: s.color }}>EVIDENCE · TRACED</div>
                  <div className="flex flex-wrap gap-2">
                    {traces.map((t, j) => {
                      const label = t.path ? `${t.repo} · ${t.path}` : t.repo;
                      const Tag = t.url ? "a" : "span";
                      return (
                        <Tag
                          key={j}
                          {...(t.url ? { href: t.url, target: "_blank", rel: "noreferrer" } : {})}
                          title={t.evidence || ""}
                          data-testid={`gap-${i}-trace-${j}`}
                          className={`group inline-flex items-center gap-2 px-2.5 py-1 text-[11px] font-mono-data border transition ${
                            t.url ? "hover:bg-white/5 cursor-pointer" : "cursor-default"
                          }`}
                          style={{ borderColor: s.border, color: "rgba(255,255,255,0.85)" }}
                        >
                          <LIcons.GitBranch className="w-3 h-3" style={{ color: s.color }} />
                          <span className="truncate max-w-[260px]">{label}</span>
                          {t.url && <LIcons.ExternalLink className="w-2.5 h-2.5 text-white/40 group-hover:text-white" />}
                        </Tag>
                      );
                    })}
                  </div>
                  {traces.some((t) => t.evidence) && (
                    <ul className="mt-2 space-y-0.5">
                      {traces
                        .filter((t) => t.evidence)
                        .slice(0, 3)
                        .map((t, j) => (
                          <li key={j} className="text-[11px] text-white/40 font-mono-data">
                            <span className="text-white/30">▸</span> {t.repo ? `${t.repo}: ` : ""}
                            {t.evidence}
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
