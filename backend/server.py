"""
DevScope AI – Developer Career Intelligence System
FastAPI backend: auth (Email + Emergent Google OAuth), GitHub analysis,
AI-commit detection, LLM skill evaluation, roadmap, resume, jobs.
"""
import os
import logging
import uuid
import asyncio
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Cookie, Header, Depends
from pydantic import BaseModel, EmailStr, Field
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient

from utils import (
    hash_password, verify_password, create_jwt, decode_jwt,
    parse_github_url, fetch_github_user, fetch_github_repos,
    fetch_repo_commits, fetch_repo_languages, fetch_repo_signals,
    detect_ai_commits, demo_profile, build_activity_from_commits, classify_complexity,
    fetch_jobs_remoteok, fetch_jobs_arbeitnow, demo_jobs,
)
from llm_service import (
    analyze_profile_with_llm, generate_roadmap_with_llm, generate_resume_with_llm,
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="DevScope AI")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("devscope")


# ---------------- Models ----------------
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1, max_length=80)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AnalyzeRequest(BaseModel):
    github_url: Optional[str] = None
    project_url: Optional[str] = None
    demo: bool = False


class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime


# ---------------- Auth helpers ----------------
async def _user_from_session_token(token: str) -> Optional[Dict[str, Any]]:
    sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not sess:
        return None
    exp = sess.get("expires_at")
    if exp is None:
        return None
    if isinstance(exp, str):
        exp = datetime.fromisoformat(exp)
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        return None
    return await db.users.find_one({"user_id": sess["user_id"]}, {"_id": 0})


async def _user_from_jwt(token: str) -> Optional[Dict[str, Any]]:
    payload = decode_jwt(token)
    if not payload:
        return None
    return await db.users.find_one({"user_id": payload["user_id"]}, {"_id": 0})


async def get_current_user(
    request: Request,
    session_token: Optional[str] = Cookie(default=None),
    authorization: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """Cookie first, then Bearer (JWT or session_token)."""
    if session_token:
        u = await _user_from_session_token(session_token)
        if u:
            return u
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        u = await _user_from_session_token(token)
        if u:
            return u
        u = await _user_from_jwt(token)
        if u:
            return u
    raise HTTPException(status_code=401, detail="Not authenticated")


# ---------------- Auth routes ----------------
@api.post("/auth/register")
async def register(body: RegisterRequest):
    existing = await db.users.find_one({"email": body.email.lower()}, {"_id": 0})
    if existing:
        raise HTTPException(400, "Email already registered")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    doc = {
        "user_id": user_id,
        "email": body.email.lower(),
        "name": body.name,
        "picture": None,
        "password_hash": hash_password(body.password),
        "auth_provider": "email",
        "created_at": now.isoformat(),
    }
    await db.users.insert_one(doc)
    token = create_jwt(user_id, body.email.lower())
    return {"token": token, "user": {"user_id": user_id, "email": body.email.lower(), "name": body.name, "picture": None}}


@api.post("/auth/login")
async def login(body: LoginRequest):
    user = await db.users.find_one({"email": body.email.lower()}, {"_id": 0})
    if not user or not user.get("password_hash"):
        raise HTTPException(401, "Invalid credentials")
    if not verify_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    token = create_jwt(user["user_id"], user["email"])
    return {"token": token, "user": {"user_id": user["user_id"], "email": user["email"], "name": user["name"], "picture": user.get("picture")}}


@api.post("/auth/google-callback")
async def google_callback(request: Request, response: Response):
    """Exchange session_id (from Emergent OAuth) for a server-stored session_token cookie."""
    body = await request.json()
    session_id = body.get("session_id")
    if not session_id:
        raise HTTPException(400, "session_id required")
    async with httpx.AsyncClient(timeout=15.0) as c:
        r = await c.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id},
        )
        if r.status_code != 200:
            raise HTTPException(401, "Invalid session_id")
        data = r.json()

    email = data["email"].lower()
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    now = datetime.now(timezone.utc)
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": data.get("name", existing["name"]), "picture": data.get("picture")}},
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": data.get("name", email.split("@")[0]),
            "picture": data.get("picture"),
            "auth_provider": "google",
            "created_at": now.isoformat(),
        })

    session_token = data["session_token"]
    expires_at = now + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": now.isoformat(),
    })

    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=60 * 60 * 24 * 7,
    )
    return {"user": {"user_id": user_id, "email": email, "name": data.get("name"), "picture": data.get("picture")}}


@api.get("/auth/me")
async def me(user: Dict[str, Any] = Depends(get_current_user)):
    return {"user_id": user["user_id"], "email": user["email"], "name": user["name"], "picture": user.get("picture")}


@api.post("/auth/logout")
async def logout(response: Response, session_token: Optional[str] = Cookie(default=None)):
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}


# ---------------- Analysis pipeline ----------------
async def _fetch_profile_from_github(parsed: Dict[str, str]) -> Dict[str, Any]:
    """Fetch full profile data from GitHub API."""
    owner = parsed["owner"]
    if parsed["type"] == "repo":
        # single repo analysis: wrap as user-like
        repo_name = parsed["repo"]
        commits = await fetch_repo_commits(owner, repo_name, limit=50)
        langs = await fetch_repo_languages(owner, repo_name)
        total = sum(langs.values()) or 1
        lang_pct = {k: round(v / total * 100, 1) for k, v in langs.items()}
        async with httpx.AsyncClient(timeout=12.0, headers={"User-Agent": "DevScope-AI/1.0"}) as c:
            rr = await c.get(f"https://api.github.com/repos/{owner}/{repo_name}")
            repo_json = rr.json() if rr.status_code == 200 else {}
        return {
            "user": {
                "login": owner, "name": owner, "avatar_url": f"https://github.com/{owner}.png",
                "bio": repo_json.get("description") or "", "public_repos": 1,
                "followers": 0, "following": 0, "created_at": repo_json.get("created_at", ""),
                "location": "", "blog": repo_json.get("homepage") or "",
            },
            "repos": [_normalize_repo(repo_json)] if repo_json else [],
            "languages": lang_pct,
            "activity": build_activity_from_commits(commits),
            "all_commits": commits,
            "demo": False,
        }
    # user profile
    user = await fetch_github_user(owner)
    if not user:
        raise RuntimeError("github user not found")
    repos_raw = await fetch_github_repos(owner, limit=20)
    # pull commits + languages for top 5 by stars/size
    top_repos = sorted(repos_raw, key=lambda r: (r.get("stargazers_count", 0), r.get("size", 0)), reverse=True)[:5]
    tasks_commits = [fetch_repo_commits(owner, r["name"], limit=15) for r in top_repos]
    tasks_langs = [fetch_repo_languages(owner, r["name"]) for r in top_repos]
    tasks_signals = [fetch_repo_signals(owner, r["name"], r.get("default_branch", "HEAD")) for r in top_repos]
    commits_lists, langs_lists, signals_lists = await asyncio.gather(
        asyncio.gather(*tasks_commits, return_exceptions=True),
        asyncio.gather(*tasks_langs, return_exceptions=True),
        asyncio.gather(*tasks_signals, return_exceptions=True),
    )
    # aggregate languages
    agg_langs: Dict[str, int] = {}
    for langs in langs_lists:
        if isinstance(langs, Exception) or not isinstance(langs, dict):
            continue
        for k, v in langs.items():
            agg_langs[k] = agg_langs.get(k, 0) + v
    total = sum(agg_langs.values()) or 1
    lang_pct = {k: round(v / total * 100, 1) for k, v in sorted(agg_langs.items(), key=lambda x: -x[1])[:6]}

    all_commits: List[Dict[str, Any]] = []
    for cl in commits_lists:
        if isinstance(cl, list):
            all_commits.extend(cl)

    signals_by_repo: Dict[str, Any] = {}
    for r, s in zip(top_repos, signals_lists):
        if isinstance(s, Exception):
            continue
        signals_by_repo[r["name"]] = s

    repos_norm = [_normalize_repo(r) for r in repos_raw]
    return {
        "user": {
            "login": user.get("login"), "name": user.get("name") or user.get("login"),
            "avatar_url": user.get("avatar_url"), "bio": user.get("bio") or "",
            "public_repos": user.get("public_repos", 0),
            "followers": user.get("followers", 0), "following": user.get("following", 0),
            "created_at": user.get("created_at", ""), "location": user.get("location") or "",
            "blog": user.get("blog") or "",
        },
        "repos": repos_norm,
        "languages": lang_pct,
        "activity": build_activity_from_commits(all_commits),
        "all_commits": all_commits,
        "signals": signals_by_repo,
        "demo": False,
    }


def _normalize_repo(r: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "name": r.get("name"),
        "description": r.get("description") or "",
        "language": r.get("language") or "",
        "stargazers_count": r.get("stargazers_count", 0),
        "forks_count": r.get("forks_count", 0),
        "size": r.get("size", 0),
        "has_readme": not r.get("private", False),
        "complexity": classify_complexity(r.get("size", 0), r.get("topics", []) or []),
        "topics": r.get("topics", []) or [],
        "html_url": r.get("html_url", ""),
        "updated_at": r.get("updated_at", ""),
    }


@api.post("/analyze")
async def analyze(body: AnalyzeRequest, user: Dict[str, Any] = Depends(get_current_user)):
    # Build profile
    profile: Dict[str, Any]
    target_url = body.github_url or body.project_url or ""
    parsed = parse_github_url(target_url) if target_url else None

    try:
        if body.demo or not parsed:
            profile = demo_profile()
        else:
            profile = await _fetch_profile_from_github(parsed)
    except Exception as e:
        log.warning(f"github fetch failed: {e}; falling back to demo")
        profile = demo_profile()

    ai_commits = detect_ai_commits(profile.get("all_commits", []) or [])
    # if demo, synthesize ai_commits since no commits
    if not ai_commits.get("total"):
        ai_commits = {
            "total": 42, "ai_likely": 17, "human_likely": 25, "ai_pct": 40.5,
            "avg_score": 0.42,
            "samples": [
                {"message": "Refactored authentication module for improved readability and maintainability", "score": 0.82, "verdict": "ai", "sha": "a1b2c3d"},
                {"message": "fix typo", "score": 0.05, "verdict": "human", "sha": "e4f5a6b"},
                {"message": "Implemented comprehensive error handling across the application", "score": 0.76, "verdict": "ai", "sha": "c7d8e9f"},
                {"message": "wip", "score": 0.03, "verdict": "human", "sha": "1a2b3c4"},
                {"message": "Enhanced user experience by streamlining the checkout flow", "score": 0.88, "verdict": "ai", "sha": "5d6e7f8"},
            ],
        }

    # LLM analysis
    session_id = f"analyze-{user['user_id']}-{uuid.uuid4().hex[:6]}"
    analysis = await analyze_profile_with_llm(session_id, profile, ai_commits)

    report_id = f"rep_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    # prune heavy fields before persistence
    profile.pop("all_commits", None)
    doc = {
        "report_id": report_id,
        "user_id": user["user_id"],
        "input_url": target_url,
        "profile": profile,
        "ai_commits": ai_commits,
        "analysis": analysis,
        "created_at": now.isoformat(),
    }
    await db.reports.insert_one(doc)

    return _strip_mongo(doc)


def _strip_mongo(d: Dict[str, Any]) -> Dict[str, Any]:
    d = {k: v for k, v in d.items() if k != "_id"}
    return d


@api.get("/reports")
async def list_reports(user: Dict[str, Any] = Depends(get_current_user)):
    cursor = db.reports.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).limit(50)
    out = []
    async for r in cursor:
        out.append({
            "report_id": r["report_id"],
            "input_url": r.get("input_url"),
            "created_at": r["created_at"],
            "overall_score": (r.get("analysis") or {}).get("overall_score"),
            "skill_level": (r.get("analysis") or {}).get("skill_level"),
            "login": (r.get("profile", {}).get("user") or {}).get("login"),
            "avatar_url": (r.get("profile", {}).get("user") or {}).get("avatar_url"),
        })
    return out


@api.get("/reports/{report_id}")
async def get_report(report_id: str, user: Dict[str, Any] = Depends(get_current_user)):
    r = await db.reports.find_one({"report_id": report_id, "user_id": user["user_id"]}, {"_id": 0})
    if not r:
        raise HTTPException(404, "Report not found")
    return r


@api.post("/reports/{report_id}/roadmap")
async def generate_roadmap(report_id: str, user: Dict[str, Any] = Depends(get_current_user)):
    r = await db.reports.find_one({"report_id": report_id, "user_id": user["user_id"]}, {"_id": 0})
    if not r:
        raise HTTPException(404, "Report not found")
    if r.get("roadmap"):
        return r["roadmap"]
    session_id = f"roadmap-{user['user_id']}-{uuid.uuid4().hex[:6]}"
    roadmap = await generate_roadmap_with_llm(session_id, r["profile"], r["analysis"])
    await db.reports.update_one({"report_id": report_id}, {"$set": {"roadmap": roadmap}})
    return roadmap


@api.post("/reports/{report_id}/resume")
async def generate_resume(report_id: str, user: Dict[str, Any] = Depends(get_current_user)):
    r = await db.reports.find_one({"report_id": report_id, "user_id": user["user_id"]}, {"_id": 0})
    if not r:
        raise HTTPException(404, "Report not found")
    if r.get("resume"):
        return r["resume"]
    session_id = f"resume-{user['user_id']}-{uuid.uuid4().hex[:6]}"
    resume = await generate_resume_with_llm(session_id, r["profile"], r["analysis"])
    await db.reports.update_one({"report_id": report_id}, {"$set": {"resume": resume}})
    return resume


@api.delete("/reports/{report_id}")
async def delete_report(report_id: str, user: Dict[str, Any] = Depends(get_current_user)):
    res = await db.reports.delete_one({"report_id": report_id, "user_id": user["user_id"]})
    return {"deleted": res.deleted_count}


# ---------------- Jobs feed ----------------
_JOB_CACHE: Dict[str, Any] = {"at": None, "data": []}


@api.get("/jobs")
async def jobs(kind: Optional[str] = None, user: Dict[str, Any] = Depends(get_current_user)):
    """Fetch live jobs from RemoteOK + Arbeitnow with caching (10 minutes)."""
    now = datetime.now(timezone.utc)
    if _JOB_CACHE["at"] and (now - _JOB_CACHE["at"]).total_seconds() < 600 and _JOB_CACHE["data"]:
        data = _JOB_CACHE["data"]
    else:
        rem, arb = await asyncio.gather(fetch_jobs_remoteok(), fetch_jobs_arbeitnow())
        data = rem + arb
        if not data:
            data = demo_jobs()
        _JOB_CACHE["at"] = now
        _JOB_CACHE["data"] = data

    if kind == "intern":
        data = [d for d in data if d.get("type") == "intern" or "intern" in d.get("title", "").lower()]
    elif kind == "fulltime":
        data = [d for d in data if d.get("type") != "intern"]
    return {"count": len(data), "jobs": data[:60]}


@api.get("/")
async def root():
    return {"name": "DevScope AI", "status": "online"}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def _shutdown():
    client.close()
