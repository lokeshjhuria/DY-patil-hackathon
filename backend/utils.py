"""
Utilities: JWT, GitHub analysis, AI-commit detection, job fetching.
"""
import os
import re
import random
import hashlib
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

import httpx
import jwt
from passlib.context import CryptContext

JWT_SECRET = os.environ.get("JWT_SECRET", "dev-secret")
JWT_ALGO = "HS256"
JWT_EXPIRE_DAYS = 7

pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(raw: str) -> str:
    return pwd_ctx.hash(raw)


def verify_password(raw: str, hashed: str) -> bool:
    try:
        return pwd_ctx.verify(raw, hashed)
    except Exception:
        return False


def create_jwt(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRE_DAYS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


def decode_jwt(token: str) -> Optional[Dict[str, Any]]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
    except Exception:
        return None


# ---------------- GitHub analysis ----------------
GITHUB_API = "https://api.github.com"
USER_AGENT = "DevScope-AI/1.0"


async def fetch_github_user(username: str) -> Optional[Dict[str, Any]]:
    url = f"{GITHUB_API}/users/{username}"
    async with httpx.AsyncClient(timeout=15.0, headers={"User-Agent": USER_AGENT}) as c:
        r = await c.get(url)
        if r.status_code != 200:
            return None
        return r.json()


async def fetch_github_repos(username: str, limit: int = 30) -> List[Dict[str, Any]]:
    url = f"{GITHUB_API}/users/{username}/repos"
    params = {"per_page": limit, "sort": "updated"}
    async with httpx.AsyncClient(timeout=20.0, headers={"User-Agent": USER_AGENT}) as c:
        r = await c.get(url, params=params)
        if r.status_code != 200:
            return []
        return r.json()


async def fetch_repo_commits(owner: str, repo: str, limit: int = 30) -> List[Dict[str, Any]]:
    url = f"{GITHUB_API}/repos/{owner}/{repo}/commits"
    async with httpx.AsyncClient(timeout=15.0, headers={"User-Agent": USER_AGENT}) as c:
        try:
            r = await c.get(url, params={"per_page": limit})
            if r.status_code != 200:
                return []
            return r.json()
        except Exception:
            return []


async def fetch_repo_languages(owner: str, repo: str) -> Dict[str, int]:
    url = f"{GITHUB_API}/repos/{owner}/{repo}/languages"
    async with httpx.AsyncClient(timeout=10.0, headers={"User-Agent": USER_AGENT}) as c:
        try:
            r = await c.get(url)
            if r.status_code != 200:
                return {}
            return r.json()
        except Exception:
            return {}


def parse_github_url(url: str) -> Optional[Dict[str, str]]:
    """Parse a GitHub URL into {type: user|repo, owner, repo?}."""
    url = (url or "").strip().rstrip("/")
    m = re.match(r"https?://github\.com/([\w-]+)(?:/([\w.-]+))?/?$", url)
    if not m:
        m2 = re.match(r"^([\w-]+)$", url)
        if m2:
            return {"type": "user", "owner": m2.group(1)}
        return None
    owner, repo = m.group(1), m.group(2)
    if repo:
        return {"type": "repo", "owner": owner, "repo": repo}
    return {"type": "user", "owner": owner}


# ---------------- AI-commit detection ----------------
AI_PHRASES = [
    "leveraging", "utilizing", "streamline", "streamlined", "in order to",
    "robust", "seamlessly", "furthermore", "additionally", "refactored for clarity",
    "improve readability", "enhance user experience", "comprehensive",
    "implemented functionality", "implemented feature", "made changes",
    "updated code", "minor changes", "misc updates", "update code", "improvements",
    "refactor and cleanup", "boilerplate", "best practices",
]


def _ai_commit_score(message: str) -> float:
    """Return 0..1 probability that the commit message is AI-generated/generic."""
    if not message:
        return 0.5
    m = message.lower().strip()
    score = 0.0
    # length heuristics - extremely uniform ~60-90 char first lines indicate AI
    first_line = m.split("\n", 1)[0]
    L = len(first_line)
    if 55 <= L <= 110:
        score += 0.15
    # bullet style with dashes & caps
    if first_line.startswith("feat:") or first_line.startswith("fix:") or first_line.startswith("chore:"):
        score += 0.05
    # multiple AI-ish phrases
    hits = sum(1 for p in AI_PHRASES if p in m)
    score += min(0.55, hits * 0.18)
    # overly polished grammar + no typos + lots of commas
    if first_line.count(",") >= 2 and first_line.endswith((".", "!")):
        score += 0.1
    # starts with verb in gerund
    if re.match(r"^(enhancing|improving|optimizing|refining|introducing|adding)\s", first_line):
        score += 0.1
    # extremely short human-ish commits
    if L < 15:
        score = max(0.0, score - 0.2)
    return max(0.0, min(1.0, score))


def detect_ai_commits(commits: List[Dict[str, Any]]) -> Dict[str, Any]:
    if not commits:
        return {"total": 0, "ai_likely": 0, "human_likely": 0, "ai_pct": 0, "samples": []}
    ai_likely = 0
    samples = []
    scores = []
    for c in commits:
        msg = (c.get("commit") or {}).get("message", "")
        s = _ai_commit_score(msg)
        scores.append(s)
        if s >= 0.5:
            ai_likely += 1
        if len(samples) < 6:
            samples.append({
                "message": msg.split("\n", 1)[0][:140],
                "score": round(s, 2),
                "verdict": "ai" if s >= 0.5 else "human",
                "sha": c.get("sha", "")[:7],
            })
    total = len(commits)
    return {
        "total": total,
        "ai_likely": ai_likely,
        "human_likely": total - ai_likely,
        "ai_pct": round(ai_likely / max(1, total) * 100, 1),
        "samples": samples,
        "avg_score": round(sum(scores) / max(1, total), 2),
    }


# ---------------- Demo profile ----------------
def demo_profile() -> Dict[str, Any]:
    return {
        "user": {
            "login": "demo-dev",
            "name": "Alex Demo",
            "avatar_url": "https://avatars.githubusercontent.com/u/9919?v=4",
            "bio": "Full-stack engineer • building with Python, React, and vibes.",
            "public_repos": 24,
            "followers": 187,
            "following": 92,
            "created_at": "2019-08-12T10:00:00Z",
            "location": "Bangalore, IN",
            "blog": "https://alex.dev",
        },
        "repos": [
            {"name": "expense-tracker-api", "description": "Modular FastAPI expense tracker with JWT auth and Postgres", "language": "Python", "stargazers_count": 34, "forks_count": 7, "size": 2840, "has_readme": True, "complexity": "medium", "topics": ["fastapi", "jwt", "postgres"]},
            {"name": "react-realtime-board", "description": "WebSocket whiteboard with React + Node", "language": "TypeScript", "stargazers_count": 58, "forks_count": 11, "size": 4120, "has_readme": True, "complexity": "large", "topics": ["react", "websocket", "canvas"]},
            {"name": "algo-playground", "description": "200+ DSA solutions with tests", "language": "Python", "stargazers_count": 12, "forks_count": 2, "size": 1820, "has_readme": True, "complexity": "medium", "topics": ["algorithms", "leetcode"]},
            {"name": "portfolio-site", "description": "Personal portfolio, Next.js + Tailwind", "language": "TypeScript", "stargazers_count": 8, "forks_count": 1, "size": 980, "has_readme": True, "complexity": "small", "topics": ["nextjs", "tailwind"]},
            {"name": "ml-handwritten-digits", "description": "CNN digit classifier with 99.2% accuracy", "language": "Python", "stargazers_count": 21, "forks_count": 4, "size": 3200, "has_readme": True, "complexity": "large", "topics": ["pytorch", "cnn", "mnist"]},
        ],
        "languages": {"Python": 48, "TypeScript": 31, "JavaScript": 12, "Go": 6, "CSS": 3},
        "activity": _demo_activity(),
        "demo": True,
    }


def _demo_activity() -> List[List[int]]:
    """52 weeks x 7 days activity."""
    random.seed(7)
    grid = []
    for _ in range(52):
        week = [random.choices([0, 1, 2, 3, 4], weights=[55, 20, 12, 8, 5])[0] for _ in range(7)]
        grid.append(week)
    return grid


def build_activity_from_commits(repos_commits: List[Dict[str, Any]]) -> List[List[int]]:
    """Build 52-week heatmap grid from a flat list of commits (each w/ commit.author.date)."""
    counts: Dict[str, int] = {}
    for c in repos_commits:
        date = ((c.get("commit") or {}).get("author") or {}).get("date")
        if not date:
            continue
        try:
            d = datetime.fromisoformat(date.replace("Z", "+00:00")).date()
        except Exception:
            continue
        key = d.isoformat()
        counts[key] = counts.get(key, 0) + 1

    today = datetime.now(timezone.utc).date()
    # Align to Sunday
    grid = []
    # 52 weeks ending this week
    start = today - timedelta(days=364)
    cursor = start
    for _ in range(52):
        week = []
        for _ in range(7):
            count = counts.get(cursor.isoformat(), 0)
            if count == 0:
                week.append(0)
            elif count <= 1:
                week.append(1)
            elif count <= 3:
                week.append(2)
            elif count <= 6:
                week.append(3)
            else:
                week.append(4)
            cursor += timedelta(days=1)
        grid.append(week)
    return grid


def classify_complexity(size_kb: int, topics: List[str]) -> str:
    if size_kb > 3000 or len(topics) >= 5:
        return "large"
    if size_kb > 800:
        return "medium"
    return "small"


# ---------------- Jobs feed ----------------
JOB_KEYWORDS = ["developer", "engineer", "software", "frontend", "backend", "fullstack", "intern"]


async def fetch_jobs_remoteok() -> List[Dict[str, Any]]:
    try:
        async with httpx.AsyncClient(timeout=12.0, headers={"User-Agent": USER_AGENT}) as c:
            r = await c.get("https://remoteok.com/api")
            if r.status_code != 200:
                return []
            data = r.json()
            # first item is legal, skip
            items = [d for d in data if isinstance(d, dict) and d.get("position")]
            DEV_KEYWORDS = [
                "developer", "engineer", "software", "frontend", "front-end", "backend", "back-end",
                "fullstack", "full-stack", "full stack", "devops", "sre", "mobile dev",
                "react", "python developer", "golang developer", "rust developer",
                "data engineer", "data scientist", "machine learning", "ml engineer",
                "qa engineer", "test engineer", "ios ", "android ",
            ]
            def _is_dev(j):
                t = (j.get("position") or "").lower()
                return any(k in t for k in DEV_KEYWORDS)
            items = [j for j in items if _is_dev(j)]
            out = []
            for j in items[:40]:
                out.append({
                    "source": "RemoteOK",
                    "id": str(j.get("id", "")),
                    "title": j.get("position", ""),
                    "company": j.get("company", ""),
                    "location": j.get("location") or "Remote",
                    "tags": (j.get("tags") or [])[:5],
                    "url": j.get("url") or j.get("apply_url") or "",
                    "date": j.get("date", ""),
                    "logo": j.get("company_logo") or j.get("logo") or "",
                    "type": "intern" if "intern" in (j.get("position") or "").lower() else "full-time",
                })
            return out
    except Exception:
        return []


async def fetch_jobs_arbeitnow() -> List[Dict[str, Any]]:
    try:
        async with httpx.AsyncClient(timeout=12.0, headers={"User-Agent": USER_AGENT}) as c:
            r = await c.get("https://www.arbeitnow.com/api/job-board-api")
            if r.status_code != 200:
                return []
            data = r.json().get("data", [])
            out = []
            for j in data[:40]:
                title = j.get("title", "")
                if not any(k in title.lower() for k in JOB_KEYWORDS):
                    continue
                out.append({
                    "source": "Arbeitnow",
                    "id": j.get("slug", ""),
                    "title": title,
                    "company": j.get("company_name", ""),
                    "location": j.get("location") or "Remote",
                    "tags": (j.get("tags") or [])[:5],
                    "url": j.get("url", ""),
                    "date": str(j.get("created_at", "")),
                    "logo": "",
                    "type": "intern" if "intern" in title.lower() else "full-time",
                })
            return out
    except Exception:
        return []


def demo_jobs() -> List[Dict[str, Any]]:
    return [
        {"source": "Demo", "id": "d1", "title": "Software Engineer Intern", "company": "Razorpay", "location": "Bangalore, India", "tags": ["python", "react", "fastapi"], "url": "https://razorpay.com/jobs", "date": "", "logo": "", "type": "intern"},
        {"source": "Demo", "id": "d2", "title": "SDE 1 – Full Stack", "company": "Zerodha", "location": "Remote (IN)", "tags": ["go", "postgres", "react"], "url": "https://zerodha.com/careers", "date": "", "logo": "", "type": "full-time"},
        {"source": "Demo", "id": "d3", "title": "Frontend Engineer (React)", "company": "Vercel", "location": "Remote", "tags": ["react", "typescript", "nextjs"], "url": "https://vercel.com/careers", "date": "", "logo": "", "type": "full-time"},
        {"source": "Demo", "id": "d4", "title": "Backend Engineer – Platform", "company": "CRED", "location": "Bangalore, India", "tags": ["python", "aws", "kafka"], "url": "https://cred.club/careers", "date": "", "logo": "", "type": "full-time"},
        {"source": "Demo", "id": "d5", "title": "Software Engineering Intern", "company": "Microsoft", "location": "Hyderabad, India", "tags": ["c#", "azure", "react"], "url": "https://careers.microsoft.com", "date": "", "logo": "", "type": "intern"},
        {"source": "Demo", "id": "d6", "title": "Junior Full-Stack Developer", "company": "Cloudflare", "location": "Remote", "tags": ["typescript", "rust", "workers"], "url": "https://cloudflare.com/careers", "date": "", "logo": "", "type": "full-time"},
    ]


def stable_hash(s: str) -> int:
    return int(hashlib.sha256(s.encode()).hexdigest()[:8], 16)
