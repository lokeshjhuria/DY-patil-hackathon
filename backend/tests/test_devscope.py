"""DevScope AI backend tests: auth, analyze, reports, roadmap, resume, jobs, ai-commit detection."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://profile-eval-1.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

DEMO_EMAIL = "demo@devscope.ai"
DEMO_PASSWORD = "demo1234"


@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def demo_token(session):
    # Ensure demo user exists; register is idempotent via 400 if exists
    session.post(f"{API}/auth/register", json={
        "email": DEMO_EMAIL, "password": DEMO_PASSWORD, "name": "Demo User"
    })
    r = session.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD})
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="session")
def auth_headers(demo_token):
    return {"Authorization": f"Bearer {demo_token}", "Content-Type": "application/json"}


# ---------------- Auth ----------------
class TestAuth:
    def test_register_new_user(self, session):
        email = f"TEST_{uuid.uuid4().hex[:8]}@devscope.ai"
        r = session.post(f"{API}/auth/register", json={"email": email, "password": "pass1234", "name": "Tester"})
        assert r.status_code == 200
        data = r.json()
        assert "token" in data and isinstance(data["token"], str)
        assert data["user"]["email"] == email.lower()
        assert data["user"]["name"] == "Tester"
        assert "user_id" in data["user"]

    def test_register_duplicate(self, session):
        session.post(f"{API}/auth/register", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD, "name": "Demo User"})
        r = session.post(f"{API}/auth/register", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD, "name": "Demo User"})
        assert r.status_code == 400

    def test_login_success(self, session):
        r = session.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD})
        assert r.status_code == 200
        d = r.json()
        assert "token" in d
        assert d["user"]["email"] == DEMO_EMAIL

    def test_login_invalid(self, session):
        r = session.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": "wrongpass"})
        assert r.status_code == 401

    def test_me_with_bearer(self, session, demo_token):
        r = session.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {demo_token}"})
        assert r.status_code == 200
        assert r.json()["email"] == DEMO_EMAIL

    def test_me_unauthenticated(self, session):
        r = session.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_logout(self, session, demo_token):
        r = session.post(f"{API}/auth/logout", headers={"Authorization": f"Bearer {demo_token}"})
        assert r.status_code == 200
        assert r.json()["ok"] is True


# ---------------- Analyze (demo) ----------------
class TestAnalyzeDemo:
    report_id = None

    def test_analyze_demo(self, session, auth_headers):
        r = session.post(f"{API}/analyze", json={"demo": True}, headers=auth_headers, timeout=60)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "report_id" in data
        TestAnalyzeDemo.report_id = data["report_id"]
        analysis = data["analysis"]
        assert isinstance(analysis["overall_score"], int)
        assert 0 <= analysis["overall_score"] <= 100
        assert analysis["skill_level"] in ("Beginner", "Intermediate", "Advanced")
        for k in ("frontend", "backend", "problem_solving", "system_design"):
            assert k in analysis["categories"]
            assert 0 <= analysis["categories"][k] <= 100
        assert isinstance(analysis["gap_analysis"], list)
        assert len(analysis["role_matches"]) == 3
        roles = [r["role"] for r in analysis["role_matches"]]
        assert "Intern" in roles and "SDE1" in roles and "SDE2" in roles
        for rm in analysis["role_matches"]:
            assert 0 <= rm["match_pct"] <= 100
        assert 1 <= analysis["market_rank_percentile"] <= 99
        assert 0 <= analysis["confidence"] <= 100
        assert isinstance(analysis["summary"], str) and analysis["summary"]

        # ai_commits required
        aic = data["ai_commits"]
        assert "total" in aic and "ai_likely" in aic and "human_likely" in aic
        assert "ai_pct" in aic and "samples" in aic
        assert isinstance(aic["samples"], list) and len(aic["samples"]) >= 1
        for s in aic["samples"]:
            assert "message" in s and "score" in s and "verdict" in s and "sha" in s
            assert s["verdict"] in ("ai", "human")


# ---------------- Analyze (real GitHub) ----------------
class TestAnalyzeGithub:
    def test_analyze_github_user(self, session, auth_headers):
        # fallback to demo is acceptable per review request
        r = session.post(f"{API}/analyze", json={"github_url": "torvalds"}, headers=auth_headers, timeout=120)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "report_id" in data
        analysis = data["analysis"]
        assert analysis["skill_level"] in ("Beginner", "Intermediate", "Advanced")
        assert "categories" in analysis
        assert len(analysis["role_matches"]) == 3


# ---------------- Reports ----------------
class TestReports:
    def test_list_reports(self, session, auth_headers):
        r = session.get(f"{API}/reports", headers=auth_headers)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        first = data[0]
        for k in ("report_id", "created_at", "overall_score", "skill_level"):
            assert k in first

    def test_get_report_detail(self, session, auth_headers):
        rid = TestAnalyzeDemo.report_id
        assert rid, "report_id missing from earlier test"
        r = session.get(f"{API}/reports/{rid}", headers=auth_headers)
        assert r.status_code == 200
        d = r.json()
        assert d["report_id"] == rid
        assert "profile" in d and "analysis" in d and "ai_commits" in d
        assert "samples" in d["ai_commits"]

    def test_get_report_not_found(self, session, auth_headers):
        r = session.get(f"{API}/reports/rep_nonexistent", headers=auth_headers)
        assert r.status_code == 404

    def test_roadmap(self, session, auth_headers):
        rid = TestAnalyzeDemo.report_id
        r = session.post(f"{API}/reports/{rid}/roadmap", headers=auth_headers, timeout=120)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "weeks" in data
        assert len(data["weeks"]) == 12
        for w in data["weeks"]:
            assert "week" in w and "theme" in w
            assert "skills" in w and "projects" in w and "practice" in w

    def test_resume(self, session, auth_headers):
        rid = TestAnalyzeDemo.report_id
        r = session.post(f"{API}/reports/{rid}/resume", headers=auth_headers, timeout=120)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "summary" in data
        assert "bullets" in data and isinstance(data["bullets"], list) and len(data["bullets"]) > 0
        assert "skills_line" in data
        assert "ats_notes" in data


# ---------------- Jobs ----------------
class TestJobs:
    def test_jobs_all(self, session, auth_headers):
        r = session.get(f"{API}/jobs", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert "count" in data and "jobs" in data
        assert isinstance(data["jobs"], list)
        assert data["count"] >= 1
        j0 = data["jobs"][0]
        for k in ("source", "title", "company", "location", "tags", "url", "type"):
            assert k in j0

    def test_jobs_intern(self, session, auth_headers):
        r = session.get(f"{API}/jobs?kind=intern", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        data = r.json()
        # not strictly required to have items, but if any, should be intern-like
        for j in data["jobs"]:
            assert j.get("type") == "intern" or "intern" in j.get("title", "").lower()

    def test_jobs_unauth(self, session):
        r = session.get(f"{API}/jobs")
        assert r.status_code == 401


# ---------------- Unit: AI-commit detection ----------------
class TestAiCommitDetection:
    def test_detection_function(self):
        import sys
        sys.path.insert(0, "/app/backend")
        from utils import detect_ai_commits
        commits = [
            {"sha": "aaaaaaa", "commit": {"message": "Refactored authentication module leveraging robust patterns to streamline readability."}},
            {"sha": "bbbbbbb", "commit": {"message": "fix typo"}},
            {"sha": "ccccccc", "commit": {"message": "Implemented comprehensive error handling utilizing best practices."}},
            {"sha": "ddddddd", "commit": {"message": "wip"}},
        ]
        out = detect_ai_commits(commits)
        assert out["total"] == 4
        assert out["ai_likely"] >= 1
        assert 0 <= out["ai_pct"] <= 100
        assert len(out["samples"]) >= 2
