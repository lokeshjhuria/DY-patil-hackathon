import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Plus, Activity, BarChart3, Trash2 } from "lucide-react";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { api, user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api("/reports");
      setReports(r);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const del = async (id) => {
    if (!window.confirm("Delete this report?")) return;
    await api(`/reports/${id}`, { method: "DELETE" });
    load();
  };

  const totalAnalyses = reports.length;
  const avgScore = totalAnalyses ? Math.round(reports.reduce((a, r) => a + (r.overall_score || 0), 0) / totalAnalyses) : 0;
  const bestLevel = reports[0]?.skill_level || "—";

  return (
    <AppShell
      subtitle={`WELCOME, ${(user?.name || "DEV").toUpperCase()}`}
      title="Dashboard"
      actions={
        <Link
          to="/analyze"
          data-testid="btn-new-analysis"
          className="inline-flex items-center gap-2 bg-white text-black px-5 py-2.5 font-medium hover:bg-white/90 transition"
        >
          <Plus className="w-4 h-4" /> New analysis
        </Link>
      }
    >
      {/* metrics row */}
      <div className="grid md:grid-cols-3 gap-[1px] bg-white/10 border border-white/10 mb-10">
        <MetricCard label="TOTAL ANALYSES" value={totalAnalyses} icon={BarChart3} />
        <MetricCard label="AVG SCORE" value={avgScore} icon={Activity} color="rgb(0 229 153)" />
        <MetricCard label="LAST SKILL LEVEL" value={bestLevel} icon={ArrowRight} />
      </div>

      {/* reports */}
      <div className="mb-4 flex items-center justify-between">
        <div className="overline">RECENT ANALYSES</div>
        <div className="text-xs text-white/40 font-mono-data">{reports.length} report(s)</div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 shimmer brutal-surface" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="brutal-surface p-16 text-center">
          <div className="overline mb-3">NO REPORTS YET</div>
          <h3 className="font-display text-2xl mb-3">Run your first analysis.</h3>
          <p className="text-sm text-white/50 mb-8 max-w-md mx-auto">
            Drop a GitHub profile, a project link, or just try the built-in demo profile.
          </p>
          <Link
            to="/analyze"
            data-testid="btn-empty-start"
            className="inline-flex items-center gap-2 bg-white text-black px-5 py-3 font-medium hover:bg-white/90 transition"
          >
            Start analysis <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4" data-testid="reports-grid">
          {reports.map((r) => (
            <div key={r.report_id} className="brutal-surface p-5 flex items-center gap-5 hover-lift">
              {r.avatar_url && <img src={r.avatar_url} alt="" className="w-12 h-12 border border-white/10" />}
              <div className="flex-1 min-w-0">
                <div className="font-display text-lg">{r.login || "Unknown"}</div>
                <div className="text-xs text-white/50 truncate font-mono-data">{r.input_url || "demo"}</div>
                <div className="flex items-center gap-4 mt-2 text-xs font-mono-data">
                  <span className="text-[rgb(0_229_153)]">{r.skill_level || "—"}</span>
                  <span className="text-white/60">{r.overall_score ?? "—"}/100</span>
                  <span className="text-white/30">{new Date(r.created_at).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Link
                  to={`/report/${r.report_id}`}
                  data-testid={`open-report-${r.report_id}`}
                  className="text-xs border border-white/20 px-3 py-1.5 hover:bg-white/5"
                >
                  Open →
                </Link>
                <button
                  onClick={() => del(r.report_id)}
                  data-testid={`delete-report-${r.report_id}`}
                  className="text-xs text-[rgb(255_51_102)] px-3 py-1.5 border border-[rgb(255_51_102)]/30 hover:bg-[rgb(255_51_102)]/10 flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}

function MetricCard({ label, value, icon: Icon, color = "white" }) {
  return (
    <div className="bg-[rgb(var(--bg))] p-6 flex items-center justify-between">
      <div>
        <div className="overline mb-2">{label}</div>
        <div className="font-mono-data text-4xl font-bold" style={{ color }}>{value}</div>
      </div>
      <Icon className="w-5 h-5 text-white/20" />
    </div>
  );
}
