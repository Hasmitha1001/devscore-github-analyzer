import React, { useState } from 'react';
import axios from 'axios';
import RecruiterDashboard from './components/RecruiterDashboard';

function App() {
  const [activeTab, setActiveTab] = useState<'analyze' | 'recruiter'>('analyze');
  const [username, setUsername] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const analyzeProfile = async () => {
    if (!username) return;
    setLoading(true);
    setError('');
    try {
      const response = await axios.post('http://localhost:8000/api/analyze', { username });
      setResult(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to analyze profile');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#3b82f6';
    if (score >= 40) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6' }}>
      {/* Header */}
      <div style={{ backgroundColor: 'white', borderBottom: '1px solid #e5e7eb', padding: '24px 16px' }}>
        <div style={{ maxWidth: '1152px', margin: '0 auto' }}>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 'bold', color: '#1f2937' }}>
            DevScore<span style={{ color: '#2563eb' }}>.</span>
          </h1>
          <p style={{ color: '#6b7280', marginTop: '4px' }}>GitHub Contribution Intelligence Dashboard</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ maxWidth: '1152px', margin: '0 auto', padding: '0 16px' }}>
        <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid #e5e7eb' }}>
          <button 
            onClick={() => setActiveTab('analyze')} 
            style={{ 
              padding: '12px 24px', 
              background: 'none', 
              border: 'none', 
              borderBottom: activeTab === 'analyze' ? '2px solid #2563eb' : '2px solid transparent', 
              color: activeTab === 'analyze' ? '#2563eb' : '#6b7280', 
              fontWeight: '600', 
              cursor: 'pointer' 
            }}
          >
            🔍 Analyze Profile
          </button>
          <button 
            onClick={() => setActiveTab('recruiter')} 
            style={{ 
              padding: '12px 24px', 
              background: 'none', 
              border: 'none', 
              borderBottom: activeTab === 'recruiter' ? '2px solid #2563eb' : '2px solid transparent', 
              color: activeTab === 'recruiter' ? '#2563eb' : '#6b7280', 
              fontWeight: '600', 
              cursor: 'pointer' 
            }}
          >
            📊 Recruiter Dashboard
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '1152px', margin: '0 auto', padding: '32px 16px' }}>
        {activeTab === 'analyze' ? (
          <>
            {/* Search Section */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '32px' }}>
              <div style={{ width: '100%', maxWidth: '672px', display: 'flex', gap: '12px' }}>
                <input 
                  type="text" 
                  value={username} 
                  onChange={(e) => setUsername(e.target.value)} 
                  onKeyPress={(e) => e.key === 'Enter' && analyzeProfile()} 
                  placeholder="Enter GitHub username (e.g., octocat, torvalds)" 
                  style={{ flex: 1, padding: '12px 20px', fontSize: '1.125rem', border: '2px solid #d1d5db', borderRadius: '12px', outline: 'none' }} 
                  disabled={loading} 
                />
                <button 
                  onClick={analyzeProfile} 
                  disabled={loading} 
                  style={{ padding: '12px 32px', backgroundColor: loading ? '#93c5fd' : '#2563eb', color: 'white', fontSize: '1.125rem', fontWeight: '600', border: 'none', borderRadius: '12px', cursor: loading ? 'not-allowed' : 'pointer' }}
                >
                  {loading ? 'Analyzing...' : 'Analyze'}
                </button>
              </div>
            </div>

            {/* Loading State */}
            {loading && (
              <div style={{ textAlign: 'center', padding: '48px' }}>
                <div style={{ display: 'inline-block', width: '48px', height: '48px', border: '3px solid #e5e7eb', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                <p>Fetching GitHub data...</p>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
                <p style={{ color: '#dc2626', margin: 0 }}>{error}</p>
              </div>
            )}
            
            {/* Results */}
            {result && !loading && (
              <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '32px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
                <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                  <h2 style={{ fontSize: '1.875rem', fontWeight: 'bold', color: '#1f2937' }}>{result.username}</h2>
                  <p style={{ color: '#6b7280' }}>GitHub Profile Analysis</p>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px' }}>
                  {/* Score Circle */}
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ position: 'relative', display: 'inline-block' }}>
                      <svg width="200" height="200">
                        <circle cx="100" cy="100" r="88" fill="none" stroke="#e5e7eb" strokeWidth="12" />
                        <circle 
                          cx="100" 
                          cy="100" 
                          r="88" 
                          fill="none" 
                          stroke={getScoreColor(result.score)} 
                          strokeWidth="12" 
                          strokeDasharray={`${(result.score / 100) * 553} 553`} 
                          strokeLinecap="round" 
                          transform="rotate(-90 100 100)" 
                        />
                      </svg>
                      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
                        <span style={{ fontSize: '3rem', fontWeight: 'bold', color: getScoreColor(result.score) }}>{result.score}</span>
                      </div>
                    </div>
                    <p style={{ fontSize: '1.25rem', fontWeight: '600', marginTop: '16px', color: getScoreColor(result.score) }}>
                      {result.score >= 80 ? 'Excellent' : result.score >= 60 ? 'Good' : result.score >= 40 ? 'Average' : 'Needs Improvement'}
                    </p>
                  </div>

                  {/* Metrics */}
                  <div>
                    <h3>Key Metrics</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                      <div style={{ backgroundColor: '#f9fafb', padding: '12px', borderRadius: '8px' }}>
                        <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Total Repos</p>
                        <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{result.metrics.total_repos}</p>
                      </div>
                      <div style={{ backgroundColor: '#f9fafb', padding: '12px', borderRadius: '8px' }}>
                        <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Total Commits</p>
                        <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{result.metrics.total_commits}</p>
                      </div>
                      <div style={{ backgroundColor: '#f9fafb', padding: '12px', borderRadius: '8px' }}>
                        <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Pull Requests</p>
                        <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{result.metrics.pull_requests}</p>
                      </div>
                      <div style={{ backgroundColor: '#f9fafb', padding: '12px', borderRadius: '8px' }}>
                        <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Total Stars</p>
                        <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{result.metrics.total_stars}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Score Breakdown */}
                <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid #e5e7eb' }}>
                  <h3>Score Breakdown</h3>
                  {Object.entries(result.breakdown).map(([key, value]: [string, any]) => (
                    <div key={key}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{key.replace('_', ' ')}</span>
                        <span>{value}%</span>
                      </div>
                      <div style={{ backgroundColor: '#e5e7eb', borderRadius: '9999px', height: '8px' }}>
                        <div style={{ width: `${value}%`, backgroundColor: '#2563eb', height: '8px', borderRadius: '9999px' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Welcome Message */}
            {!loading && !result && !error && (
              <div style={{ textAlign: 'center', padding: '48px' }}>
                <div style={{ fontSize: '4rem' }}>🚀</div>
                <h2>Welcome to DevScore</h2>
                <p>Enter a GitHub username above to analyze their developer profile</p>
                <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginTop: '16px' }}>Try: octocat, torvalds, gaearon</p>
              </div>
            )}
          </>
        ) : (
          <RecruiterDashboard />
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default App;