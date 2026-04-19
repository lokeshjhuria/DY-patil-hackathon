import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie,
} from "recharts";
import { FileText, Map as MapIcon, Github, RefreshCw, Sparkles, Percent } from "lucide-react";
import AppShell from "../components/AppShell";
import Gauge from "../components/Gauge";
import CategoryRadar from "../components/CategoryRadar";
import CommitHeatmap from "../components/CommitHeatmap";
import GapAnalysisList from "../components/GapAnalysisList";
import RoleMatchCard from "../components/RoleMatchCard";
import { useAuth } from "../context/AuthContext";

const LANG_COLORS = ["#00E599", "#00A3FF", "#FFCC00", "#FF3366", "#FFFFFF", "#A1A1A1"];

export default function Report() {
  const { id } = useParams();
  const { api } = useAuth();
  const [r, setR] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      try { setR(await api(`/reports/${id}`)); } catch (e) { setErr(e.message); }
    })();
  }, [id]); // eslint-disable-line

  if (err) return <AppShell title="Report"><div className="text-[rgb(255_51_102)]">{err}</div></AppShell>;
  if (!r) return <AppShell title="Loading report…"><div className="h-64 shimmer brutal-surface" /></AppShell>;

  const a = r.analysis;
  const prof = r.profile;
  const ai = r.ai_commits;
  const langs = Object.entries(prof.languages || {}).slice(0, 6).map(([name, value], i) => ({
    name, value, fill: LANG_COLORS[i % LANG_COLORS.length],
  }));
  const repos = (prof.repos || []).slice(0, 6).map((p) => ({
    name: p.name,
    stars: p.stargazers_count,
    size: p.size,
    complexity: p.complexity,
  }));
  const skillColor = a.overall_score >= 70 ? "rgb(0 229 153)" : a.overall_score >= 40 ? "rgb(255 204 0)" : "rgb(255 51 102)";

  return (
    <AppShell
      subtitle={`REPORT · ${new Date(r.created_at).toLocaleString()}`}
      title={prof.user?.name || prof.user?.login || "Analysis"}
      actions={
        <div className="flex gap-2">
          <Link to={`/roadmap/${r.report_id}`} data-testid="btn-view-roadmap"
            className="inline-flex items-center gap-2 border border-white/20 px-4 py-2 text-sm hover:bg-white/5">
            <MapIcon className="w-4 h-4" /> Roadmap
          </Link>
          <Link to={`/resume/${r.report_id}`} data-testid="btn-view-resume"
            className="inline-flex items-center gap-2 border border-white/20 px-4 py-2 text-sm hover:bg-white/5">
            <FileText className="w-4 h-4" /> Resume
          </Link>
          <Link to="/analyze" data-testid="btn-re-analyze"
            className="inline-flex items-center gap-2 bg-white text-black px-4 py-2 text-sm hover:bg-white/90">
            <RefreshCw className="w-4 h-4" /> Re-analyze
          </Link>
        </div>
      }
    >
      {/* Profile header */}
      <div className="brutal-surface p-6 mb-6 flex flex-wrap items-center gap-6">
        {prof.user?.avatar_url && (
          <img src={prof.user.avatar_url} alt="" className="w-20 h-20 border border-white/10" />
        )}
        <div className="flex-1 min-w-0">
          <div className="font-display text-2xl">{prof.user?.name || prof.user?.login}</div>
          <div className="text-sm text-white/50 font-mono-data">@{prof.user?.login}</div>
          {prof.user?.bio && <div className="text-sm text-white/70 mt-1">{prof.user.bio}</div>}
          <div className="flex gap-5 mt-3 text-xs font-mono-data text-white/50">
            <span>{prof.user?.public_repos || 0} repos</span>
            <span>{prof.user?.followers || 0} followers</span>
            {prof.user?.location && <span>{prof.user.location}</span>}
            {prof.demo && <span className="text-[rgb(255_204_0)]">DEMO MODE</span>}
          </div>
        </div>
        <a
          href={`https://github.com/${prof.user?.login}`} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-2 border border-white/20 px-3 py-2 text-xs hover:bg-white/5"
          data-testid="link-github-profile"
        >
          <Github className="w-3.5 h-3.5" /> github.com/{prof.user?.login}
        </a>
      </div>

      {/* Top row */}
      <div className="grid lg:grid-cols-4 gap-[1px] bg-white/10 border border-white/10 mb-6">
        {/* Gauge */}
        <div className="bg-[rgb(var(--bg))] p-6 flex flex-col items-center justify-center lg:col-span-1">
          <Gauge value={a.overall_score} label={a.skill_level?.toUpperCase()} sublabel={`Confidence: ${a.confidence}%`} />
        </div>

        {/* Radar */}
        <div className="bg-[rgb(var(--bg))] p-6 lg:col-span-1">
          <div className="overline mb-3">CATEGORY SCORES</div>
          <CategoryRadar categories={a.categories} />
        </div>

        {/* Heatmap */}
        <div className="bg-[rgb(var(--bg))] p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div className="overline">COMMIT ACTIVITY (52 WEEKS)</div>
            <div className="font-mono-data text-xs text-white/50">market rank <span className="text-[rgb(0_229_153)]">P{a.market_rank_percentile}</span></div>
          </div>
          <CommitHeatmap grid={prof.activity || []} />
        </div>
      </div>

      {/* Summary strip */}
      <div className="brutal-surface p-6 mb-6">
        <div className="overline mb-2">SENIOR ENGINEER VERDICT</div>
        <p className="text-white/80 leading-relaxed">{a.summary}</p>
        {!!a.highlight_weak_areas?.length && (
          <div className="mt-4 flex flex-wrap gap-2">
            {a.highlight_weak_areas.map((w, i) => (
              <span key={i} className="text-xs font-mono-data px-3 py-1.5 border border-[rgb(255_51_102)]/40 text-[rgb(255_51_102)] bg-[rgb(255_51_102)]/5">
                WEAK: {w}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Category bars */}
      <div className="grid lg:grid-cols-3 gap-[1px] bg-white/10 border border-white/10 mb-6">
        <div className="bg-[rgb(var(--bg))] p-6 lg:col-span-1">
          <div className="overline mb-3">CATEGORY BREAKDOWN</div>
          <div className="space-y-3">
            {Object.entries(a.categories).map(([k, v]) => {
              const c = v >= 70 ? "rgb(0 229 153)" : v >= 45 ? "rgb(255 204 0)" : "rgb(255 51 102)";
              return (
                <div key={k}>
                  <div className="flex justify-between text-xs mb-1 font-mono-data">
                    <span className="text-white/60 uppercase tracking-wider">{k.replace("_", " ")}</span>
                    <span style={{ color: c }}>{v}/100</span>
                  </div>
                  <div className="h-2 bg-white/5">
                    <div className="h-full" style={{ width: `${v}%`, background: c, transition: "width 1s" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Languages */}
        <div className="bg-[rgb(var(--bg))] p-6 lg:col-span-1">
          <div className="overline mb-3">LANGUAGES</div>
          {langs.length ? (
            <div className="h-[220px]">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={langs} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                    {langs.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#111", border: "1px solid rgba(255,255,255,0.1)" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="text-xs text-white/40">No language data.</div>}
          <div className="mt-2 grid grid-cols-2 gap-1 text-xs font-mono-data">
            {langs.map((l) => (
              <div key={l.name} className="flex items-center gap-2">
                <span className="w-2 h-2" style={{ background: l.fill }} />
                <span className="text-white/60">{l.name}</span>
                <span className="text-white/40 ml-auto">{l.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* AI-commit detection */}
        <div className="bg-[rgb(var(--bg))] p-6 lg:col-span-1" data-testid="ai-commit-panel">
          <div className="flex items-center justify-between mb-3">
            <div className="overline flex items-center gap-1"><Sparkles className="w-3 h-3" /> AI-COMMIT DETECTION</div>
            <div className="font-mono-data text-[10px] text-white/50">SAMPLE N={ai.total}</div>
          </div>
          <div className="flex items-end gap-6 mb-4">
            <div>
              <div className="font-mono-data text-4xl font-bold text-[rgb(255_204_0)]">{ai.ai_pct}%</div>
              <div className="text-xs text-white/50">likely AI-generated</div>
            </div>
            <div>
              <div className="font-mono-data text-4xl font-bold text-[rgb(0_229_153)]">{Math.round(100 - ai.ai_pct)}%</div>
              <div className="text-xs text-white/50">likely human</div>
            </div>
          </div>
          <div className="h-1.5 bg-white/5 mb-3">
            <div className="h-full bg-[rgb(255_204_0)]" style={{ width: `${ai.ai_pct}%` }} />
          </div>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {(ai.samples || []).map((s, i) => (
              <div key={i} className="flex items-start gap-2 text-xs font-mono-data border-l-2 pl-2 py-1"
                style={{ borderColor: s.verdict === "ai" ? "rgb(255 204 0)" : "rgb(0 229 153)" }}>
                <span className="w-10 text-white/40">{s.sha}</span>
                <span className="flex-1 text-white/70 truncate">{s.message}</span>
                <span className={s.verdict === "ai" ? "text-[rgb(255_204_0)]" : "text-[rgb(0_229_153)]"}>
                  {s.verdict.toUpperCase()} {Math.round(s.score * 100)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Repos table */}
      <div className="brutal-surface p-6 mb-6" data-testid="repos-panel">
        <div className="overline mb-3">REPOSITORY ANALYSIS (PER PROJECT)</div>
        <div className="h-[260px]">
          <ResponsiveContainer>
            <BarChart data={repos} layout="vertical" margin={{ left: 0, right: 20, top: 8, bottom: 8 }}>
              <XAxis type="number" tick={{ fill: "rgba(255,255,255,0.5)", fontFamily: "JetBrains Mono", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={140} tick={{ fill: "rgba(255,255,255,0.7)", fontFamily: "JetBrains Mono", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#111", border: "1px solid rgba(255,255,255,0.1)" }} />
              <Bar dataKey="size" fill="rgb(0 229 153)" background={{ fill: "rgba(255,255,255,0.04)" }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-[1px] bg-white/10 border border-white/10 mt-4">
          {(prof.repos || []).slice(0, 6).map((p) => (
            <div key={p.name} className="bg-[rgb(var(--bg))] p-4">
              <div className="flex items-center justify-between mb-1">
                <div className="font-mono-data text-sm">{p.name}</div>
                <span className={`text-[10px] font-mono-data px-2 py-0.5 border ${
                  p.complexity === "large" ? "text-[rgb(0_229_153)] border-[rgb(0_229_153)]/30" :
                  p.complexity === "medium" ? "text-[rgb(255_204_0)] border-[rgb(255_204_0)]/30" :
                  "text-white/50 border-white/20"
                }`}>{p.complexity.toUpperCase()}</span>
              </div>
              <div className="text-xs text-white/50 truncate mb-2">{p.description}</div>
              <div className="flex gap-4 text-[11px] font-mono-data text-white/40">
                <span>{p.language}</span>
                <span>★ {p.stargazers_count}</span>
                <span>{Math.round((p.size || 0) / 1024)}MB</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Gap analysis + roles */}
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 brutal-surface p-6">
          <div className="overline mb-3">GAP ANALYSIS</div>
          <GapAnalysisList gaps={a.gap_analysis || []} />
        </div>
        <div className="space-y-4">
          <div className="overline flex items-center gap-1 mb-2"><Percent className="w-3 h-3" /> ROLE MATCH</div>
          {(a.role_matches || []).map((rm) => (
            <RoleMatchCard key={rm.role} {...rm} />
          ))}
        </div>
      </div>

      {/* Strengths */}
      {!!a.strengths?.length && (
        <div className="brutal-surface p-6">
          <div className="overline mb-3">STRENGTHS OBSERVED</div>
          <ul className="grid md:grid-cols-2 gap-2 text-sm">
            {a.strengths.map((s, i) => (
              <li key={i} className="flex gap-2"><span className="text-[rgb(0_229_153)]">✓</span><span className="text-white/80">{s}</span></li>
            ))}
          </ul>
        </div>
      )}
    </AppShell>
  );
}
