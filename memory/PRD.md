# DevScope AI – PRD

## Problem Statement
Build a production-style AI SaaS web app "DevScope AI – Developer Career Intelligence System" that evaluates a developer's real skill level from GitHub profile / project link / ZIP upload and generates a detailed career intelligence report. Tagline: "Not what you claim. What your code proves."

## Tech Stack
- Backend: FastAPI + MongoDB (motor) + Claude Sonnet 4.5 via emergentintegrations
- Frontend: React 19 + Tailwind + Recharts + Lucide icons
- Auth: Hybrid Email/JWT + Emergent Google OAuth
- Jobs: Live RemoteOK + Arbeitnow public APIs (no keys)

## Core Requirements (Static)
1. Auth: email + Google login with persistent session
2. Input: GitHub URL / project URL / ZIP validation
3. GitHub engine: repos, commits, languages, complexity, README, consistency
4. AI skill evaluation: score 0-100, Beginner/Intermediate/Advanced, 4 categories (FE/BE/ProblemSolving/SysDesign)
5. Gap analysis: senior-engineer specific bullets with unique icons
6. Career matching: Intern/SDE1/SDE2 with % match (separate icons)
7. 90-day roadmap (12 weeks) with skills/projects/practice
8. Resume improver → ATS bullets
9. AI-commit vs human-commit detection per project
10. Market ranking percentile
11. Real-time jobs/internships feed
12. Dark premium SaaS UI — GitHub/Linear/Vercel-inspired

## What's Implemented (Feb 19, 2026)
- ✅ Landing page (hero + features + how-it-works + CTA)
- ✅ Email register/login + Emergent Google OAuth callback flow
- ✅ Dashboard with metric cards + reports list + delete
- ✅ Analyze page (GitHub URL / project / demo) with "Analyzing your profile…" overlay
- ✅ Report page: skill gauge, category radar, commit heatmap, language pie, AI-commit detection panel with sample messages, per-repo bar chart, gap analysis with severity icons, 3 role-match cards with progress rings, market percentile
- ✅ 90-day roadmap timeline (expandable weekly cards, LLM-generated)
- ✅ Resume page (ATS bullets per project, copy buttons, .txt export, LLM-generated)
- ✅ Live jobs feed (RemoteOK + Arbeitnow, filter All/Intern/Full-time, search)
- ✅ GitHub analysis service with demo-mode fallback
- ✅ AI-commit detection heuristic (message uniformity + AI phrases + timing signals)
- ✅ Claude Sonnet 4.5 LLM analysis with JSON schema enforcement + heuristic fallback

## Backlog (P1/P2)
- P1: ZIP upload handler with file extraction + per-file analysis
- P1: OG image + SEO metadata
- P2: PDF resume export (currently .txt)
- P2: Shareable public report URLs
- P2: Payment/pricing tier (Pro: unlimited analyses)
- P2: Teams/Org mode (leaderboards)
- P2: Newsletter-style weekly progress email
