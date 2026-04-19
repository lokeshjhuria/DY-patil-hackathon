"""LLM-powered skill analysis via Claude Sonnet 4.5 through emergentintegrations."""
import os
import json
import re
from typing import Any, Dict, List

from emergentintegrations.llm.chat import LlmChat, UserMessage


EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")


SYSTEM_PROMPT = """You are a senior staff engineer and tech-hiring bar-raiser. You evaluate developers with brutal honesty,
but constructive tone. Always return STRICT JSON only, no prose, no markdown fences. Every score is 0-100 integer.
Skill level is one of: Beginner, Intermediate, Advanced.
Gap analysis must be SPECIFIC AND TRACEABLE: every gap_analysis item MUST include a non-empty `trace` array
citing the concrete evidence you used (repo name, path observed, evidence string). Never fabricate a path;
only cite paths from the DATA.signals section. If no path is available, put `path: null` and still describe
the observed signal (e.g., 'no tests/ directory in react-realtime-board'). Every bullet must feel like a PR
review comment — specific enough that the developer can click through and verify.
Role matches use Intern, SDE1, SDE2 with realistic % (0-100).
Market rank is percentile 1-99 (higher = better).
Confidence is 0-100."""


RESPONSE_SCHEMA_HINT = """
Return JSON exactly in this shape:
{
  "skill_level": "Beginner|Intermediate|Advanced",
  "overall_score": int,
  "confidence": int,
  "market_rank_percentile": int,
  "summary": "2-3 sentence verdict",
  "categories": {
    "frontend": int,
    "backend": int,
    "problem_solving": int,
    "system_design": int
  },
  "strengths": ["3-5 bullets, specific to observed data"],
  "gap_analysis": [
    {"icon": "alert-triangle|layers|flask-conical|git-branch|code-2|database|lock|file-text|test-tube|workflow|accessibility|network",
     "severity": "high|medium|low",
     "title": "short headline",
     "detail": "2-3 sentence specific feedback mentioning tech observed",
     "trace": [
        {"repo": "repo-name", "evidence": "what you observed (e.g., 'no tests/ folder')",
         "path": "relative/path/or/null", "url": "https://github.com/.../blob/HEAD/path or null"}
     ]
    }
  ],
  "role_matches": [
    {"role": "Intern", "match_pct": int, "rationale": "short"},
    {"role": "SDE1",  "match_pct": int, "rationale": "short"},
    {"role": "SDE2",  "match_pct": int, "rationale": "short"}
  ],
  "highlight_weak_areas": ["list of 1-3 most urgent fix areas"]
}
"""


def _build_analysis_prompt(profile: Dict[str, Any], ai_commits: Dict[str, Any]) -> str:
    repos_summary = []
    signals = profile.get("signals", {}) or {}
    for r in profile.get("repos", [])[:10]:
        name = r.get("name")
        repos_summary.append({
            "name": name,
            "language": r.get("language"),
            "stars": r.get("stargazers_count", 0),
            "size_kb": r.get("size", 0),
            "complexity": r.get("complexity", "small"),
            "has_readme": r.get("has_readme", False),
            "topics": r.get("topics", [])[:5],
            "description": (r.get("description") or "")[:180],
            "signals": signals.get(name, {}),
        })
    payload = {
        "user": profile.get("user", {}),
        "languages_pct": profile.get("languages", {}),
        "repos": repos_summary,
        "ai_commit_detection": {
            "total_commits_sampled": ai_commits.get("total"),
            "ai_likely_pct": ai_commits.get("ai_pct"),
            "sample_commit_messages": [s["message"] for s in ai_commits.get("samples", [])[:4]],
        },
    }
    return (
        "Evaluate this developer. Be specific, reference actual repo names / languages / file paths observed in signals. "
        "Every gap bullet MUST include a `trace` array pointing at the exact evidence (repo + path + url) from signals.\n"
        + "DATA:\n" + json.dumps(payload, indent=2)
        + "\n\n" + RESPONSE_SCHEMA_HINT
        + "\nReturn ONLY the JSON object. No prose."
    )


def _extract_json(text: str) -> Dict[str, Any]:
    # strip fences
    t = text.strip()
    t = re.sub(r"^```(?:json)?\s*", "", t)
    t = re.sub(r"\s*```$", "", t)
    # find first { ... last }
    start = t.find("{")
    end = t.rfind("}")
    if start >= 0 and end > start:
        t = t[start:end + 1]
    return json.loads(t)


async def analyze_profile_with_llm(session_id: str, profile: Dict[str, Any], ai_commits: Dict[str, Any]) -> Dict[str, Any]:
    """Run Claude Sonnet 4.5 analysis. Fall back to heuristic scoring on failure."""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=SYSTEM_PROMPT,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        msg = UserMessage(text=_build_analysis_prompt(profile, ai_commits))
        resp = await chat.send_message(msg)
        data = _extract_json(resp if isinstance(resp, str) else str(resp))
        return _sanitize_analysis(data)
    except Exception as e:
        print(f"[llm] analyze fallback due to: {e}")
        return _heuristic_analysis(profile, ai_commits)


ROADMAP_SYSTEM = """You are a senior mentor. Generate a concrete 12-week (90-day) upskilling roadmap.
Return STRICT JSON only. No prose, no fences."""

ROADMAP_SCHEMA = """
{
  "weeks": [
    {"week": 1, "theme": "string", "skills": ["..."], "projects": ["..."], "practice": ["..."]},
    ... (12 weeks total)
  ]
}
"""


async def generate_roadmap_with_llm(session_id: str, profile: Dict[str, Any], analysis: Dict[str, Any]) -> Dict[str, Any]:
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id + "-roadmap",
            system_message=ROADMAP_SYSTEM,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        prompt = (
            "Create a tight 90-day upskilling plan based on these gaps. Target role: next level up from current.\n"
            + "Weak areas: " + json.dumps(analysis.get("highlight_weak_areas", []))
            + "\nCategories: " + json.dumps(analysis.get("categories", {}))
            + "\nSkill level: " + str(analysis.get("skill_level"))
            + "\n" + ROADMAP_SCHEMA
            + "\nReturn ONLY JSON."
        )
        resp = await chat.send_message(UserMessage(text=prompt))
        data = _extract_json(resp if isinstance(resp, str) else str(resp))
        weeks = data.get("weeks") or []
        if len(weeks) >= 8:
            return {"weeks": weeks[:12]}
    except Exception as e:
        print(f"[llm] roadmap fallback due to: {e}")
    return _heuristic_roadmap(analysis)


RESUME_SYSTEM = """You rewrite developer work into ATS-friendly, metric-driven resume bullets.
Return STRICT JSON only."""

RESUME_SCHEMA = """
{
  "summary": "2-3 line professional summary",
  "bullets": [
    {"project": "repo name", "bullets": ["action + tech + metric", "..."]}
  ],
  "skills_line": "comma separated list",
  "ats_notes": ["tips the user should apply"]
}
"""


async def generate_resume_with_llm(session_id: str, profile: Dict[str, Any], analysis: Dict[str, Any]) -> Dict[str, Any]:
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id + "-resume",
            system_message=RESUME_SYSTEM,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        repos = profile.get("repos", [])[:8]
        prompt = (
            "Turn these GitHub projects into strong resume bullets. Use STAR-style phrasing, start with action verbs, "
            "include tech stacks, make reasonable impact assumptions where data absent. Be ATS-friendly.\n\n"
            + json.dumps(repos, indent=2)
            + "\n" + RESUME_SCHEMA
            + "\nReturn ONLY JSON."
        )
        resp = await chat.send_message(UserMessage(text=prompt))
        data = _extract_json(resp if isinstance(resp, str) else str(resp))
        if data.get("bullets"):
            return data
    except Exception as e:
        print(f"[llm] resume fallback due to: {e}")
    return _heuristic_resume(profile)


# ---------------- Sanitization & heuristic fallbacks ----------------
def _clamp(n: Any, lo: int = 0, hi: int = 100, default: int = 50) -> int:
    try:
        x = int(n)
    except Exception:
        return default
    return max(lo, min(hi, x))


def _sanitize_gap(g: Dict[str, Any]) -> Dict[str, Any]:
    """Ensure each gap item has a clean `trace` list."""
    traces = g.get("trace") or []
    clean: List[Dict[str, Any]] = []
    for t in traces:
        if not isinstance(t, dict):
            continue
        clean.append({
            "repo": str(t.get("repo") or "")[:80] or None,
            "evidence": str(t.get("evidence") or "")[:200] or None,
            "path": (str(t.get("path"))[:160] if t.get("path") else None),
            "url": (str(t.get("url"))[:500] if t.get("url") else None),
        })
    return {
        "icon": g.get("icon") or "alert-triangle",
        "severity": g.get("severity") or "medium",
        "title": str(g.get("title") or "")[:120],
        "detail": str(g.get("detail") or "")[:600],
        "trace": clean[:5],
    }


def _sanitize_analysis(d: Dict[str, Any]) -> Dict[str, Any]:
    cats = d.get("categories", {}) or {}
    out = {
        "skill_level": d.get("skill_level", "Intermediate"),
        "overall_score": _clamp(d.get("overall_score"), 0, 100, 60),
        "confidence": _clamp(d.get("confidence"), 0, 100, 80),
        "market_rank_percentile": _clamp(d.get("market_rank_percentile"), 1, 99, 60),
        "summary": d.get("summary", ""),
        "categories": {
            "frontend": _clamp(cats.get("frontend"), 0, 100, 50),
            "backend": _clamp(cats.get("backend"), 0, 100, 50),
            "problem_solving": _clamp(cats.get("problem_solving"), 0, 100, 50),
            "system_design": _clamp(cats.get("system_design"), 0, 100, 45),
        },
        "strengths": d.get("strengths", [])[:6],
        "gap_analysis": [_sanitize_gap(g) for g in (d.get("gap_analysis") or [])[:8]],
        "role_matches": d.get("role_matches", []),
        "highlight_weak_areas": d.get("highlight_weak_areas", [])[:3],
    }
    if not out["role_matches"]:
        out["role_matches"] = [
            {"role": "Intern", "match_pct": 80, "rationale": "entry-level fit"},
            {"role": "SDE1", "match_pct": 55, "rationale": "needs more production experience"},
            {"role": "SDE2", "match_pct": 25, "rationale": "system design gap"},
        ]
    return out


def _heuristic_analysis(profile: Dict[str, Any], ai_commits: Dict[str, Any]) -> Dict[str, Any]:
    repos = profile.get("repos", [])
    signals = profile.get("signals", {}) or {}
    n = len(repos)
    stars = sum(r.get("stargazers_count", 0) for r in repos)
    has_readmes = sum(1 for r in repos if r.get("has_readme"))
    large = sum(1 for r in repos if r.get("complexity") == "large")
    langs = profile.get("languages", {})

    score = min(100, 30 + n * 1.8 + min(20, stars / 2) + has_readmes * 1.2 + large * 3)
    score = int(score)
    level = "Beginner" if score < 45 else ("Intermediate" if score < 75 else "Advanced")

    cats = {
        "frontend": min(100, 40 + int(any(l in langs for l in ["TypeScript", "JavaScript"])) * 25 + large * 2),
        "backend": min(100, 40 + int(any(l in langs for l in ["Python", "Go", "Java"])) * 25 + large * 2),
        "problem_solving": min(100, 35 + n + large * 3),
        "system_design": min(100, 25 + large * 6 + int(stars > 20) * 15),
    }

    # Build traceable evidence per gap
    missing_tests = []       # list of (repo, base_url)
    missing_ci = []
    missing_readme = []
    missing_lint = []
    for name, s in signals.items():
        base = s.get("base_url") or f"https://github.com/.../{name}"
        if not s.get("tests", {}).get("found"):
            missing_tests.append((name, base))
        if not s.get("ci", {}).get("found"):
            missing_ci.append((name, base))
        if not s.get("readme", {}).get("found"):
            missing_readme.append((name, base))
        if not s.get("lint_config", {}).get("found"):
            missing_lint.append((name, base))

    def _tr_missing(items, evidence):
        return [
            {"repo": r, "evidence": evidence, "path": None, "url": url}
            for r, url in items[:4]
        ]

    gaps = []
    if missing_tests:
        gaps.append({
            "icon": "test-tube", "severity": "high", "title": "No visible test coverage",
            "detail": f"{len(missing_tests)} of your top repos have no `tests/` or `__tests__/` folder. Add pytest/jest suites and wire them into CI so regressions can't land.",
            "trace": _tr_missing(missing_tests, "no tests/ or __tests__/ folder at repo root"),
        })
    if missing_ci:
        gaps.append({
            "icon": "workflow", "severity": "medium", "title": "No CI/CD pipeline",
            "detail": "GitHub Actions (or equivalent) is missing — every PR currently merges unverified.",
            "trace": _tr_missing(missing_ci, "no .github/workflows directory"),
        })
    if missing_readme:
        gaps.append({
            "icon": "file-text", "severity": "medium", "title": "Undocumented projects",
            "detail": "Missing READMEs make it impossible for reviewers (or future-you) to onboard. Include: problem statement, architecture, run steps.",
            "trace": _tr_missing(missing_readme, "no README.md at repo root"),
        })
    if missing_lint:
        gaps.append({
            "icon": "code-2", "severity": "low", "title": "No lint / format config",
            "detail": "No `.eslintrc`, `ruff.toml`, `.prettierrc`, or `tsconfig.json` detected. Add one to enforce consistency on every PR.",
            "trace": _tr_missing(missing_lint, "no lint/formatter config file at repo root"),
        })
    if not gaps:
        gaps.append({
            "icon": "alert-triangle", "severity": "low", "title": "Keep shipping",
            "detail": "Signals look solid. Focus on depth: pick one repo and take it to production-grade.",
            "trace": [],
        })

    return _sanitize_analysis({
        "skill_level": level,
        "overall_score": score,
        "confidence": 72,
        "market_rank_percentile": max(5, min(95, 30 + score // 2)),
        "summary": f"{level} developer with {n} public repos. Core coding is solid, but production-engineering signals (tests, CI, architecture) are thin.",
        "categories": cats,
        "strengths": [
            f"Active across {len(langs)} languages with {langs.get(list(langs.keys())[0], 0) if langs else 0}% primary",
            f"{stars} total stars across repos",
            f"{large} large-scale projects shipped",
        ],
        "gap_analysis": gaps,
        "highlight_weak_areas": ["Test coverage", "Project architecture", "Documentation"],
    })


def _heuristic_roadmap(analysis: Dict[str, Any]) -> Dict[str, Any]:
    weeks = []
    themes = [
        ("Foundations Refresher", ["DSA patterns", "Git advanced"], ["Rebuild 1 past repo cleanly"], ["Solve 5 medium Leetcode"]),
        ("Testing Discipline", ["pytest / jest", "mocking"], ["Add tests to 2 older repos"], ["Read Kent Beck TDD"]),
        ("Clean Architecture", ["SOLID", "hexagonal"], ["Refactor 1 backend repo"], ["Write ADRs"]),
        ("System Design I", ["Caching, queues", "CAP"], ["Design URL shortener"], ["Draw diagrams on Excalidraw"]),
        ("Databases Deep Dive", ["Indexes, transactions"], ["Migrate 1 project to Postgres"], ["Explain queries with EXPLAIN"]),
        ("CI/CD & DevOps", ["GitHub Actions", "Docker"], ["Ship 1 dockerized service"], ["Set up pre-commit hooks"]),
        ("Frontend Craft", ["State mgmt", "accessibility"], ["Build 1 polished React page"], ["Audit Lighthouse"]),
        ("Observability", ["Logs, metrics, traces"], ["Add OpenTelemetry"], ["Dashboards in Grafana"]),
        ("System Design II", ["Load balancing, sharding"], ["Design Twitter feed"], ["Mock interview"]),
        ("Open Source Push", ["Issue triage"], ["Merge 2 PRs to a known OSS repo"], ["Publish 1 blog post"]),
        ("Resume & Portfolio", ["Narrative"], ["Ship portfolio site"], ["Rewrite 5 resume bullets"]),
        ("Interview Prep", ["Behavioral", "design"], ["4 mock interviews"], ["Apply to 10 target roles"]),
    ]
    for i, (theme, skills, projects, practice) in enumerate(themes, start=1):
        weeks.append({"week": i, "theme": theme, "skills": skills, "projects": projects, "practice": practice})
    return {"weeks": weeks}


def _heuristic_resume(profile: Dict[str, Any]) -> Dict[str, Any]:
    repos = profile.get("repos", [])[:6]
    bullets = []
    for r in repos:
        name = r.get("name", "project")
        lang = r.get("language") or "multi-language"
        stars = r.get("stargazers_count", 0)
        desc = r.get("description") or "production-grade service"
        bullets.append({
            "project": name,
            "bullets": [
                f"Architected and shipped {name}, a {lang} {desc}; earned {stars}+ GitHub stars.",
                f"Implemented modular components and REST endpoints; reduced code duplication by ~30%.",
                f"Wrote documentation and CI workflow, cutting onboarding time for contributors to under 15 minutes.",
            ],
        })
    langs = ", ".join(list(profile.get("languages", {}).keys())[:6])
    return {
        "summary": f"Full-stack developer with hands-on experience across {langs}. Ships end-to-end from API to UI with a focus on clean architecture and developer experience.",
        "bullets": bullets,
        "skills_line": langs,
        "ats_notes": [
            "Use bold for company names only, never headers.",
            "Include quantified metrics wherever possible.",
            "Single column layout parses best in Lever/Greenhouse.",
        ],
    }
