import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Github, Link as LinkIcon, Zap, AlertCircle } from "lucide-react";
import AppShell from "../components/AppShell";
import AnalyzingOverlay from "../components/AnalyzingOverlay";
import { useAuth } from "../context/AuthContext";

export default function Analyze() {
  const { api } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState("github");
  const [url, setUrl] = useState("");
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (demo = false) => {
    setErr("");
    if (!demo && !url.trim()) { setErr("Enter a URL or click 'Use demo profile'"); return; }
    setRunning(true);
    try {
      const body = demo
        ? { demo: true }
        : mode === "github"
          ? { github_url: url.trim() }
          : { project_url: url.trim() };
      const r = await api("/analyze", { method: "POST", body: JSON.stringify(body) });
      nav(`/report/${r.report_id}`);
    } catch (e) {
      setErr(e.message);
      setRunning(false);
    }
  };

  return (
    <AppShell subtitle="INPUT" title="Run a new analysis">
      <div className="max-w-3xl">
        <div className="grid grid-cols-2 gap-[1px] bg-white/10 border border-white/10 mb-6" data-testid="mode-tabs">
          {[
            { k: "github", label: "GitHub profile", icon: Github },
            { k: "project", label: "Project link", icon: LinkIcon },
          ].map((m) => (
            <button
              key={m.k}
              onClick={() => setMode(m.k)}
              data-testid={`tab-${m.k}`}
              className={`flex items-center gap-2 px-6 py-4 text-sm transition ${
                mode === m.k ? "bg-white text-black" : "bg-[rgb(var(--bg))] hover:bg-white/5"
              }`}
            >
              <m.icon className="w-4 h-4" /> {m.label}
            </button>
          ))}
        </div>

        <div className="brutal-surface p-6 mb-6">
          <div className="overline mb-3">
            {mode === "github" ? "GITHUB PROFILE OR REPO URL" : "PROJECT REPO URL"}
          </div>
          <input
            data-testid="input-analysis-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={mode === "github" ? "https://github.com/torvalds  OR  torvalds" : "https://github.com/vercel/next.js"}
            className="w-full bg-black border border-white/10 px-4 py-3 font-mono-data text-sm focus:border-white/30 outline-none"
          />
          <p className="text-xs text-white/40 mt-3">
            We'll pull repos, commits, language breakdown, and run AI-commit detection + Claude Sonnet 4.5 evaluation.
          </p>

          {err && (
            <div className="flex items-center gap-2 text-xs text-[rgb(255_51_102)] mt-4" data-testid="analyze-error">
              <AlertCircle className="w-3.5 h-3.5" /> {err}
            </div>
          )}

          <div className="flex flex-wrap gap-3 mt-6">
            <button
              onClick={() => submit(false)}
              disabled={running}
              data-testid="btn-run-analysis"
              className="bg-white text-black px-6 py-3 font-medium hover:bg-white/90 disabled:opacity-50 transition flex items-center gap-2"
            >
              <Zap className="w-4 h-4" /> Analyze
            </button>
            <button
              onClick={() => submit(true)}
              disabled={running}
              data-testid="btn-run-demo"
              className="border border-white/20 px-6 py-3 font-medium hover:bg-white/5 disabled:opacity-50 transition"
            >
              Use demo profile
            </button>
          </div>
        </div>

        <div className="brutal-surface p-6">
          <div className="overline mb-3">WHAT HAPPENS</div>
          <ol className="text-sm text-white/60 space-y-2 list-decimal list-inside">
            <li>GitHub REST fetch — user, top 5 repos, sample commits, language bytes.</li>
            <li>AI-commit detector scores every commit message 0…1.</li>
            <li>Claude Sonnet 4.5 evaluates four axes & writes specific gap analysis.</li>
            <li>Report saved — re-runnable any time from your dashboard.</li>
          </ol>
        </div>
      </div>

      <AnalyzingOverlay show={running} />
    </AppShell>
  );
}
