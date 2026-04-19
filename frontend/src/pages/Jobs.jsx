import React, { useEffect, useState } from "react";
import { Briefcase, GraduationCap, ExternalLink, MapPin } from "lucide-react";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";

export default function Jobs() {
  const { api } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async (kind) => {
    setLoading(true);
    try {
      const r = await api(`/jobs${kind && kind !== "all" ? `?kind=${kind}` : ""}`);
      setJobs(r.jobs || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(filter); }, [filter]); // eslint-disable-line

  const filtered = jobs.filter((j) => {
    if (!q) return true;
    const hay = `${j.title} ${j.company} ${j.location} ${(j.tags || []).join(" ")}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  return (
    <AppShell
      subtitle="LIVE FEED · REMOTEOK + ARBEITNOW"
      title="Real-time jobs & internships"
      actions={
        <input
          data-testid="input-jobs-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search title, company, stack…"
          className="bg-black border border-white/10 px-3 py-2 text-sm w-64 font-mono-data focus:border-white/30 outline-none"
        />
      }
    >
      <div className="flex gap-2 mb-6" data-testid="jobs-filter-tabs">
        {[
          { k: "all", l: "All" },
          { k: "intern", l: "Internships" },
          { k: "fulltime", l: "Full-time" },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setFilter(t.k)}
            data-testid={`filter-${t.k}`}
            className={`px-4 py-2 text-xs border transition ${
              filter === t.k ? "bg-white text-black border-white" : "border-white/15 text-white/70 hover:bg-white/5"
            }`}
          >{t.l}</button>
        ))}
        <div className="ml-auto text-xs text-white/40 font-mono-data self-center">{filtered.length} OPENINGS</div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 shimmer brutal-surface" />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4" data-testid="jobs-grid">
          {filtered.map((j) => (
            <a
              key={`${j.source}-${j.id}`}
              href={j.url}
              target="_blank"
              rel="noreferrer"
              data-testid={`job-${j.id}`}
              className="brutal-surface p-5 flex gap-4 hover-lift"
            >
              <div className="w-12 h-12 shrink-0 grid place-items-center brutal-surface-2 border border-white/10">
                {j.type === "intern"
                  ? <GraduationCap className="w-5 h-5 text-[rgb(0_163_255)]" />
                  : <Briefcase className="w-5 h-5 text-[rgb(0_229_153)]" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-base truncate flex-1">{j.title}</span>
                  <ExternalLink className="w-3 h-3 text-white/30" />
                </div>
                <div className="text-sm text-white/70 truncate">{j.company}</div>
                <div className="flex items-center gap-3 mt-2 text-xs text-white/40 font-mono-data">
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{j.location}</span>
                  <span>·</span>
                  <span className="uppercase">{j.source}</span>
                </div>
                {!!(j.tags || []).length && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {j.tags.slice(0, 4).map((t) => (
                      <span key={t} className="text-[10px] font-mono-data px-2 py-0.5 border border-white/10 text-white/60">{t}</span>
                    ))}
                  </div>
                )}
              </div>
            </a>
          ))}
        </div>
      )}
    </AppShell>
  );
}
