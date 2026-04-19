import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ChevronDown, ChevronRight, Sparkles, Target, Wrench, ArrowLeft } from "lucide-react";
import AppShell from "../components/AppShell";
import AnalyzingOverlay from "../components/AnalyzingOverlay";
import { useAuth } from "../context/AuthContext";

export default function Roadmap() {
  const { id: paramId } = useParams();
  const { api } = useAuth();
  const nav = useNavigate();
  const [id, setId] = useState(paramId);
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reports, setReports] = useState([]);
  const [open, setOpen] = useState(1);

  useEffect(() => {
    (async () => {
      if (!id) {
        const list = await api("/reports");
        setReports(list);
        if (list[0]) setId(list[0].report_id);
        setLoading(false);
        return;
      }
      try {
        const rep = await api(`/reports/${id}`);
        if (rep.roadmap) setRoadmap(rep.roadmap);
      } catch (e) { console.error(e); }
      setLoading(false);
    })();
  }, [id]); // eslint-disable-line

  const generate = async () => {
    if (!id) return;
    setGenerating(true);
    try {
      const r = await api(`/reports/${id}/roadmap`, { method: "POST" });
      setRoadmap(r);
    } catch (e) { alert(e.message); }
    setGenerating(false);
  };

  if (loading) return <AppShell title="Roadmap"><div className="h-64 shimmer brutal-surface" /></AppShell>;

  if (!id) {
    return (
      <AppShell title="90-Day Roadmap" subtitle="NO REPORT YET">
        <div className="brutal-surface p-10 text-center">
          <p className="text-white/60 mb-6">You need at least one analysis to generate a roadmap.</p>
          <Link to="/analyze" className="bg-white text-black px-5 py-3 font-medium" data-testid="btn-go-analyze">Start analysis</Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      subtitle="12 WEEKS · 90 DAYS"
      title="Your upskilling roadmap"
      actions={
        <Link to={`/report/${id}`} className="inline-flex items-center gap-2 border border-white/20 px-4 py-2 text-sm hover:bg-white/5" data-testid="btn-back-report">
          <ArrowLeft className="w-4 h-4" /> Report
        </Link>
      }
    >
      {!roadmap ? (
        <div className="brutal-surface p-10 text-center" data-testid="roadmap-empty">
          <Sparkles className="w-6 h-6 mx-auto mb-3 text-[rgb(0_229_153)]" />
          <h3 className="font-display text-2xl mb-3">Generate your 90-day plan</h3>
          <p className="text-sm text-white/50 mb-6 max-w-md mx-auto">
            Claude Sonnet 4.5 will write a concrete 12-week plan based on your gap analysis — skills, projects, and weekly practice.
          </p>
          <button
            onClick={generate}
            disabled={generating}
            data-testid="btn-generate-roadmap"
            className="bg-white text-black px-6 py-3 font-medium hover:bg-white/90 disabled:opacity-50"
          >
            Generate roadmap
          </button>
        </div>
      ) : (
        <div className="relative pl-8 md:pl-12" data-testid="roadmap-timeline">
          <div className="absolute left-2 md:left-4 top-0 bottom-0 w-[1px] bg-white/10" />
          {roadmap.weeks.map((w) => (
            <div key={w.week} className="relative mb-4">
              <div className="absolute -left-[30px] md:-left-[34px] top-5 w-3 h-3 border-2 border-[rgb(0_229_153)] bg-black" />
              <button
                onClick={() => setOpen(open === w.week ? null : w.week)}
                data-testid={`week-${w.week}-toggle`}
                className="w-full text-left brutal-surface p-5 hover-lift"
              >
                <div className="flex items-center gap-4">
                  <span className="font-mono-data text-xs text-white/40 w-20">WEEK {String(w.week).padStart(2, "0")}</span>
                  <span className="font-display text-lg flex-1">{w.theme}</span>
                  {open === w.week ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </div>
                {open === w.week && (
                  <div className="grid md:grid-cols-3 gap-6 mt-5 pt-5 border-t border-white/10">
                    <Section icon={Target} title="SKILLS TO LEARN" items={w.skills} color="rgb(0 163 255)" />
                    <Section icon={Wrench} title="PROJECTS TO BUILD" items={w.projects} color="rgb(0 229 153)" />
                    <Section icon={Sparkles} title="PRACTICE" items={w.practice} color="rgb(255 204 0)" />
                  </div>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      <AnalyzingOverlay show={generating} />
    </AppShell>
  );
}

function Section({ icon: Icon, title, items, color }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Icon className="w-3.5 h-3.5" style={{ color }} />
        <span className="overline" style={{ color }}>{title}</span>
      </div>
      <ul className="space-y-2">
        {(items || []).map((it, i) => (
          <li key={i} className="text-sm text-white/75 flex gap-2">
            <span className="text-white/30">›</span><span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
