from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any
import httpx
import os
from datetime import datetime
from dotenv import load_dotenv
import asyncio

load_dotenv()

app = FastAPI(title="DevScore API")

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GITHUB_TOKEN = os.getenv("GITHUB_TOKEN")
GITHUB_HEADERS = {
    "Authorization": f"Bearer {GITHUB_TOKEN}",
    "Accept": "application/vnd.github.v3+json"
}

class GitHubUser(BaseModel):
    username: str

class DevScoreResponse(BaseModel):
    username: str
    score: float
    metrics: Dict[str, Any]
    breakdown: Dict[str, float]

# Scoring weights
WEIGHTS = {
    "commits": 0.30,
    "pull_requests": 0.25,
    "stars": 0.20,
    "recency": 0.25
}

async def fetch_user_repos(username: str) -> List[Dict]:
    """Fetch all repositories for a user"""
    async with httpx.AsyncClient() as client:
        url = f"https://api.github.com/users/{username}/repos"
        params = {"per_page": 100, "sort": "updated"}
        response = await client.get(url, headers=GITHUB_HEADERS, params=params)
        
        if response.status_code == 404:
            raise HTTPException(status_code=404, detail=f"User '{username}' not found")
        if response.status_code == 403:
            raise HTTPException(status_code=403, detail="Rate limit exceeded. Try again later.")
        
        response.raise_for_status()
        return response.json()

async def fetch_commit_count(username: str, repo_name: str) -> int:
    """Fetch commit count for a specific repository"""
    async with httpx.AsyncClient() as client:
        url = f"https://api.github.com/repos/{username}/{repo_name}/commits"
        params = {"per_page": 1, "author": username}
        response = await client.get(url, headers=GITHUB_HEADERS, params=params)
        
        if "link" in response.headers:
            link_header = response.headers["link"]
            if 'rel="last"' in link_header:
                import re
                match = re.search(r'page=(\d+)>; rel="last"', link_header)
                if match:
                    return int(match.group(1))
        return len(response.json())

async def fetch_pr_count(username: str) -> int:
    """Fetch total pull requests created by user"""
    async with httpx.AsyncClient() as client:
        query = f"type:pr author:{username}"
        url = "https://api.github.com/search/issues"
        params = {"q": query, "per_page": 1}
        response = await client.get(url, headers=GITHUB_HEADERS, params=params)
        response.raise_for_status()
        data = response.json()
        return data.get("total_count", 0)

def calculate_recency_score(repos: List[Dict]) -> float:
    """Calculate score based on how recently user has been active"""
    if not repos:
        return 0.0
    
    today = datetime.now()
    scores = []
    
    for repo in repos:
        pushed_at = datetime.strptime(repo["pushed_at"], "%Y-%m-%dT%H:%M:%SZ")
        days_ago = (today - pushed_at).days
        
        if days_ago <= 7:
            scores.append(100)
        elif days_ago <= 30:
            scores.append(80)
        elif days_ago <= 90:
            scores.append(60)
        elif days_ago <= 180:
            scores.append(40)
        elif days_ago <= 365:
            scores.append(20)
        else:
            scores.append(0)
    
    return sum(scores) / len(scores)

def calculate_stars_score(repos: List[Dict]) -> float:
    """Calculate score based on stars received"""
    if not repos:
        return 0.0
    
    total_stars = sum(repo["stargazers_count"] for repo in repos)
    
    if total_stars >= 1000:
        return 100.0
    elif total_stars >= 500:
        return 90.0
    elif total_stars >= 100:
        return 75.0
    elif total_stars >= 50:
        return 60.0
    elif total_stars >= 10:
        return 40.0
    elif total_stars >= 1:
        return 20.0
    else:
        return 0.0

def calculate_commits_score(total_commits: int) -> float:
    """Calculate score based on commit count"""
    if total_commits >= 1000:
        return 100.0
    elif total_commits >= 500:
        return 80.0
    elif total_commits >= 200:
        return 60.0
    elif total_commits >= 50:
        return 40.0
    elif total_commits >= 10:
        return 20.0
    else:
        return 5.0

def calculate_pr_score(pr_count: int) -> float:
    """Calculate score based on pull request count"""
    if pr_count >= 100:
        return 100.0
    elif pr_count >= 50:
        return 80.0
    elif pr_count >= 20:
        return 60.0
    elif pr_count >= 5:
        return 40.0
    elif pr_count >= 1:
        return 20.0
    else:
        return 0.0

def get_top_languages(repos: List[Dict]) -> Dict[str, int]:
    """Extract language distribution from repos"""
    languages = {}
    for repo in repos:
        if repo["language"]:
            languages[repo["language"]] = languages.get(repo["language"], 0) + 1
    sorted_langs = sorted(languages.items(), key=lambda x: x[1], reverse=True)[:5]
    return dict(sorted_langs)

@app.get("/")
async def root():
    return {"message": "DevScore API - GitHub Profile Analyzer"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.post("/api/analyze", response_model=DevScoreResponse)
async def analyze_github_profile(user: GitHubUser):
    """Analyze a GitHub profile and return DevScore"""
    
    repos = await fetch_user_repos(user.username)
    
    if not repos:
        raise HTTPException(status_code=404, detail=f"No repositories found for {user.username}")
    
    stars_score = calculate_stars_score(repos)
    recency_score = calculate_recency_score(repos)
    
    commit_tasks = [fetch_commit_count(user.username, repo["name"]) for repo in repos[:5]]
    commit_counts = await asyncio.gather(*commit_tasks)
    total_commits = sum(commit_counts)
    commits_score = calculate_commits_score(total_commits)
    
    pr_count = await fetch_pr_count(user.username)
    pr_score = calculate_pr_score(pr_count)
    
    final_score = (
        commits_score * WEIGHTS["commits"] +
        pr_score * WEIGHTS["pull_requests"] +
        stars_score * WEIGHTS["stars"] +
        recency_score * WEIGHTS["recency"]
    )
    
    breakdown = {
        "commits": round(commits_score, 2),
        "pull_requests": round(pr_score, 2),
        "stars": round(stars_score, 2),
        "recency": round(recency_score, 2)
    }
    
    metrics = {
        "total_repos": len(repos),
        "total_commits": total_commits,
        "pull_requests": pr_count,
        "total_stars": sum(repo["stargazers_count"] for repo in repos),
        "top_languages": get_top_languages(repos)
    }
    
    return DevScoreResponse(
        username=user.username,
        score=round(final_score, 2),
        metrics=metrics,
        breakdown=breakdown
    )

@app.post("/api/compare")
async def compare_profiles(usernames: List[str]):
    """Compare multiple GitHub profiles"""
    results = []
    
    for username in usernames:
        try:
            repos = await fetch_user_repos(username)
            if repos:
                stars_score = calculate_stars_score(repos)
                recency_score = calculate_recency_score(repos)
                
                commit_tasks = [fetch_commit_count(username, repo["name"]) for repo in repos[:5]]
                commit_counts = await asyncio.gather(*commit_tasks)
                total_commits = sum(commit_counts)
                commits_score = calculate_commits_score(total_commits)
                
                pr_count = await fetch_pr_count(username)
                pr_score = calculate_pr_score(pr_count)
                
                final_score = (
                    commits_score * WEIGHTS["commits"] +
                    pr_score * WEIGHTS["pull_requests"] +
                    stars_score * WEIGHTS["stars"] +
                    recency_score * WEIGHTS["recency"]
                )
                
                results.append({
                    "username": username,
                    "score": round(final_score, 2),
                    "breakdown": {
                        "commits": round(commits_score, 2),
                        "pull_requests": round(pr_score, 2),
                        "stars": round(stars_score, 2),
                        "recency": round(recency_score, 2)
                    },
                    "metrics": {
                        "total_repos": len(repos),
                        "total_commits": total_commits,
                        "pull_requests": pr_count,
                        "total_stars": sum(repo["stargazers_count"] for repo in repos)
                    }
                })
        except Exception as e:
            results.append({
                "username": username,
                "score": 0,
                "error": str(e)
            })
    
    results.sort(key=lambda x: x.get("score", 0), reverse=True)
    return results

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)