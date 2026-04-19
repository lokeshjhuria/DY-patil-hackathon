import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Github, ScanSearch, Cpu, Map as MapIcon, FileText, Briefcase,
  LineChart, ShieldCheck, TerminalSquare,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Landing() {
  const { user } = useAuth();
  const cta = user ? "/dashboard" : "/login";
  return (
    <div className="min-h-screen bg-[rgb(var(--bg))] text-white">
      {/* NAV */}
      <header className="border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="logo">
            <TerminalSquare className="w-5 h-5" />
            <span className="font-display text-lg tracking-tight">DevScope<span className="text-[rgb(0_229_153)]">.</span>AI</span>
          </Link>
          <nav className="hidden md:flex gap-6 text-sm text-white/60">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#proof" className="hover:text-white">Proof</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-white/70 hover:text-white" data-testid="nav-login">Sign in</Link>
            <Link
              to={cta}
              data-testid="nav-cta"
              className="text-sm bg-white text-black px-4 py-2 font-medium hover:bg-white/90 transition"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 grid-bg opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/80" />
        <div className="relative max-w-7xl mx-auto px-6 md:px-10 pt-28 pb-32 grid md:grid-cols-12 gap-10">
          <div className="md:col-span-8 fade-up">
            <div className="overline mb-6" data-testid="hero-tagline">
              <span className="text-[rgb(0_229_153)]">●</span> Developer Career Intelligence
            </div>
            <h1 className="font-display text-5xl md:text-7xl leading-[1.02] tracking-tighter font-medium mb-6">
              Not what you claim.<br />
              <span className="text-[rgb(var(--text-secondary))]">What your </span>
              <span className="relative inline-block">
                <span>code proves.</span>
                <span className="absolute left-0 right-0 bottom-0 h-[4px] bg-[rgb(0_229_153)]"></span>
              </span>
            </h1>
            <p className="text-lg text-white/60 max-w-xl mb-10 leading-relaxed">
              DevScope scans your GitHub, detects AI-generated commits, scores four engineering
              axes, and benchmarks you against the global developer market — in 45 seconds.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to={cta}
                data-testid="hero-cta-primary"
                className="inline-flex items-center gap-2 bg-white text-black px-6 py-3 font-medium hover:bg-white/90 transition"
              >
                <Github className="w-4 h-4" /> Connect GitHub
              </Link>
              <Link
                to={cta}
                data-testid="hero-cta-demo"
                className="inline-flex items-center gap-2 border border-white/20 px-6 py-3 font-medium hover:bg-white/5 transition"
              >
                <ScanSearch className="w-4 h-4" /> Try demo profile
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-5 text-xs text-white/40 font-mono-data">
              <span>NO CC REQUIRED</span>
              <span>●</span>
              <span>45 SEC ANALYSIS</span>
              <span>●</span>
              <span>CLAUDE SONNET 4.5</span>
            </div>
          </div>

          <div className="md:col-span-4 fade-up delay-200 hidden md:block">
            <div className="brutal-surface p-5 space-y-4">
              <div className="overline">LIVE PREVIEW</div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="font-mono-data text-6xl font-bold text-[rgb(0_229_153)] glow-success">82</div>
                  <div className="text-xs text-white/50 mt-1">Overall Skill · Advanced</div>
                </div>
                <div className="text-right">
                  <div className="font-mono-data text-xs text-white/60">P87</div>
                  <div className="text-xs text-white/40">MARKET</div>
                </div>
              </div>
              <div className="h-[1px] bg-white/10" />
              <div className="space-y-2 text-xs">
                {[
                  ["Frontend", 78, "rgb(0,229,153)"],
                  ["Backend", 85, "rgb(0,229,153)"],
                  ["Problem Solving", 72, "rgb(255,204,0)"],
                  ["System Design", 58, "rgb(255,51,102)"],
                ].map(([l, v, c]) => (
                  <div key={l} className="flex items-center gap-3">
                    <div className="w-24 text-white/60 font-mono-data text-[10px] uppercase tracking-wider">{l}</div>
                    <div className="flex-1 h-[6px] bg-white/10">
                      <div className="h-full" style={{ width: `${v}%`, background: c }} />
                    </div>
                    <div className="w-8 text-right font-mono-data">{v}</div>
                  </div>
                ))}
              </div>
              <div className="h-[1px] bg-white/10" />
              <div className="text-xs text-white/50">
                AI-commit detection: <span className="text-[rgb(255,204,0)] font-mono-data">34%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-24">
          <div className="overline mb-4">WHAT IT SURFACES</div>
          <h2 className="font-display text-4xl md:text-5xl tracking-tight mb-16 max-w-2xl">
            Six signals nobody else is measuring.
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-[1px] bg-white/10 border border-white/10">
            {FEATURES.map((f, i) => (
              <div key={i} className="bg-[rgb(var(--bg))] p-8 hover-lift">
                <f.icon className="w-5 h-5 mb-5 text-[rgb(0_229_153)]" />
                <div className="font-display text-xl mb-2">{f.title}</div>
                <p className="text-sm text-white/55 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-24 grid md:grid-cols-12 gap-10">
          <div className="md:col-span-4">
            <div className="overline mb-4">THE PIPELINE</div>
            <h2 className="font-display text-4xl tracking-tight">Four stages.<br />Zero fluff.</h2>
          </div>
          <div className="md:col-span-8 space-y-[1px] bg-white/10 border border-white/10">
            {STEPS.map((s, i) => (
              <div key={i} className="bg-[rgb(var(--bg))] p-8 flex gap-8">
                <div className="font-mono-data text-4xl text-white/20">{String(i + 1).padStart(2, "0")}</div>
                <div>
                  <div className="font-display text-xl mb-1">{s.title}</div>
                  <p className="text-sm text-white/55 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="proof" className="border-b border-white/5">
        <div className="max-w-4xl mx-auto px-6 md:px-10 py-24 text-center">
          <div className="overline mb-4">READY?</div>
          <h2 className="font-display text-4xl md:text-6xl tracking-tighter mb-8">
            Run your first analysis.<br />See exactly where you stand.
          </h2>
          <Link
            to={cta}
            data-testid="footer-cta"
            className="inline-flex items-center gap-2 bg-white text-black px-8 py-4 font-medium hover:bg-white/90 transition"
          >
            Get started free <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <footer className="py-10 text-center text-xs text-white/30 font-mono-data">
        © {new Date().getFullYear()} DEVSCOPE.AI — MADE FOR ENGINEERS WHO SHIP.
      </footer>
    </div>
  );
}

const FEATURES = [
  { icon: ScanSearch, title: "Per-Repo Analysis", desc: "Each project analyzed independently — not a flat average across your graveyard." },
  { icon: Cpu, title: "AI vs Human Commits", desc: "Heuristic + LLM detection flags commits that read like they came out of a chatbot." },
  { icon: LineChart, title: "Market Ranking", desc: "Where you sit in the global dev population as a percentile — not a vanity badge." },
  { icon: ShieldCheck, title: "Role-Match Confidence", desc: "Intern / SDE1 / SDE2 match percentages with rationales, not horoscope guesses." },
  { icon: MapIcon, title: "90-Day Roadmap", desc: "12 weeks of concrete skills, projects, and practice — engineered for your gaps." },
  { icon: FileText, title: "ATS Resume Bullets", desc: "Your READMEs, rewritten into metric-driven bullets hiring managers actually read." },
];

const STEPS = [
  { title: "Ingest", desc: "Drop a GitHub URL, project link, or a ZIP. We fetch repos, commits, languages, and metadata." },
  { title: "Signal extraction", desc: "Language distribution, complexity class, README density, commit patterns, AI-authorship score." },
  { title: "Claude Sonnet 4.5 pass", desc: "A senior-engineer prompt evaluates four axes and writes very specific gap analysis." },
  { title: "Report + roadmap + resume", desc: "Everything rendered on a dense control-room dashboard. Export, save, re-run anytime." },
];
