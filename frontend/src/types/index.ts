export interface DeveloperMetrics {
  total_repos: number;
  total_commits: number;
  pull_requests: number;
  total_stars: number;
  top_languages?: Record<string, number>;
}

export interface DevScoreResponse {
  username: string;
  score: number;
  metrics: DeveloperMetrics;
  breakdown: {
    commits: number;
    pull_requests: number;
    stars: number;
    recency: number;
  };
}

export interface CompareCandidate {
  username: string;
  score: number;
  breakdown: {
    commits: number;
    pull_requests: number;
    stars: number;
    recency: number;
  };
  metrics: DeveloperMetrics;
  error?: string;
}