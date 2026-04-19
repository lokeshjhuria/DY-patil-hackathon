import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Copy, Check, Sparkles, Download, ArrowLeft } from "lucide-react";
import AppShell from "../components/AppShell";
import AnalyzingOverlay from "../components/AnalyzingOverlay";
import { useAuth } from "../context/AuthContext";

export default function Resume() {
  const { id: paramId } = useParams();
  const { api } = useAuth();
  const [id, setId] = useState(paramId);
  const [resume, setResume] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(null);

  useEffect(() => {
    (async () => {
      if (!id) {
        const list = await api("/reports");
        if (list[0]) setId(list[0].report_id);
        setLoading(false);
        return;
      }
      try {
        const rep = await api(`/reports/${id}`);
        setReport(rep);
        if (rep.resume) setResume(rep.resume);
      } catch (e) { console.error(e); }
      setLoading(false);
    })();
  }, [id]); // eslint-disable-line

  const generate = async () => {
    if (!id) return;
    setGenerating(true);
    try {
      const r = await api(`/reports/${id}/resume`, { method: "POST" });
      setResume(r);
    } catch (e) { alert(e.message); }
    setGenerating(false);
  };

  const copy = async (text, key) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1200);
  };

  const exportTxt = () => {
    if (!resume) return;
    let txt = `PROFESSIONAL SUMMARY\n${resume.summary}\n\n`;
    txt += `SKILLS\n${resume.skills_line}\n\n`;
    txt += `PROJECTS\n`;
    resume.bullets.forEach((b) => {
      txt += `\n${b.project}\n`;
      b.bullets.forEach((bl) => (txt += `  • ${bl}\n`));
    });
    txt += `\nATS NOTES\n`;
    (resume.ats_notes || []).forEach((n) => (txt += `  • ${n}\n`));
    const blob = new Blob([txt], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "devscope-resume.txt";
    a.click();
  };

  if (loading) return <AppShell title="Resume"><div className="h-64 shimmer brutal-surface" /></AppShell>;

  if (!id) {
    return (
      <AppShell title="Resume Improver" subtitle="NO REPORT YET">
        <div className="brutal-surface p-10 text-center">
          <p className="text-white/60 mb-6">You need at least one analysis first.</p>
          <Link to="/analyze" className="bg-white text-black px-5 py-3 font-medium">Start analysis</Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      subtitle="ATS-OPTIMIZED"
      title="Resume Improver"
      actions={
        <div className="flex gap-2">
          {resume && (
            <button onClick={exportTxt} data-testid="btn-export-txt"
              className="inline-flex items-center gap-2 border border-white/20 px-4 py-2 text-sm hover:bg-white/5">
              <Download className="w-4 h-4" /> Export .txt
            </button>
          )}
          <Link to={`/report/${id}`} className="inline-flex items-center gap-2 border border-white/20 px-4 py-2 text-sm hover:bg-white/5" data-testid="btn-back">
            <ArrowLeft className="w-4 h-4" /> Report
          </Link>
        </div>
      }
    >
      {!resume ? (
        <div className="brutal-surface p-10 text-center" data-testid="resume-empty">
          <Sparkles className="w-6 h-6 mx-auto mb-3 text-[rgb(0_229_153)]" />
          <h3 className="font-display text-2xl mb-3">Turn your repos into resume bullets</h3>
          <p className="text-sm text-white/50 mb-6 max-w-md mx-auto">
            Metric-driven, action-verb bullets, ready for ATS. Zero "passionate developer" clichés.
          </p>
          <button
            onClick={generate}
            disabled={generating}
            data-testid="btn-generate-resume"
            className="bg-white text-black px-6 py-3 font-medium hover:bg-white/90 disabled:opacity-50"
          >
            Generate bullets
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 space-y-6">
            {/* Summary */}
            <Panel title="PROFESSIONAL SUMMARY" onCopy={() => copy(resume.summary, "sum")} copied={copied === "sum"}>
              <p className="text-white/80 leading-relaxed font-mono-data text-sm">{resume.summary}</p>
            </Panel>
            {/* Bullets */}
            {resume.bullets.map((b, i) => (
              <Panel
                key={i}
                title={b.project.toUpperCase()}
                onCopy={() => copy(b.bullets.map((x) => `• ${x}`).join("\n"), `b-${i}`)}
                copied={copied === `b-${i}`}
              >
                <ul className="space-y-2">
                  {b.bullets.map((bl, j) => (
                    <li key={j} className="flex gap-2 text-sm font-mono-data">
                      <span className="text-[rgb(0_229_153)]">▸</span>
                      <span className="text-white/85">{bl}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            ))}
          </div>
          <div className="lg:col-span-2 space-y-6">
            <Panel title="SKILLS LINE" onCopy={() => copy(resume.skills_line, "sk")} copied={copied === "sk"}>
              <div className="font-mono-data text-sm text-white/80">{resume.skills_line}</div>
            </Panel>
            <Panel title="ATS NOTES">
              <ul className="space-y-2 text-sm">
                {(resume.ats_notes || []).map((n, i) => (
                  <li key={i} className="flex gap-2 text-white/75"><span className="text-[rgb(255_204_0)]">!</span>{n}</li>
                ))}
              </ul>
            </Panel>
            <Panel title="SOURCE DATA">
              <ul className="space-y-1 text-xs font-mono-data text-white/60">
                {(report?.profile?.repos || []).slice(0, 6).map((r) => (
                  <li key={r.name}>- {r.name} · {r.language}</li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      )}

      <AnalyzingOverlay show={generating} />
    </AppShell>
  );
}

function Panel({ title, children, onCopy, copied }) {
  return (
    <div className="brutal-surface p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="overline">{title}</div>
        {onCopy && (
          <button
            onClick={onCopy}
            data-testid={`copy-${title.toLowerCase().replace(/\s+/g, "-")}`}
            className="flex items-center gap-1 text-xs text-white/50 hover:text-white"
          >
            {copied ? <Check className="w-3 h-3 text-[rgb(0_229_153)]" /> : <Copy className="w-3 h-3" />}
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
