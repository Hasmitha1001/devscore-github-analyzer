import React, { useState } from 'react';
import { compareUsers } from '../services/api';

const RecruiterDashboard: React.FC = () => {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [inputUser, setInputUser] = useState('');

  const addCandidate = () => {
    if (inputUser && !selectedUsers.includes(inputUser)) {
      setSelectedUsers([...selectedUsers, inputUser]);
      setInputUser('');
    }
  };

  const removeCandidate = (user: string) => {
    setSelectedUsers(selectedUsers.filter(u => u !== user));
    setCandidates(candidates.filter(c => c.username !== user));
  };

  const handleCompare = async () => {
    if (selectedUsers.length === 0) return;
    setLoading(true);
    try {
      const results = await compareUsers(selectedUsers);
      setCandidates(results);
    } catch (err: any) {
      alert('Comparison failed: ' + (err.response?.data?.detail || 'Error'));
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
    <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px' }}>📊 Recruiter Dashboard</h2>
      
      {/* Add candidates */}
      <div style={{ marginBottom: '24px', padding: '16px', backgroundColor: '#f9fafb', borderRadius: '8px' }}>
        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
          <input
            type="text"
            value={inputUser}
            onChange={(e) => setInputUser(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addCandidate()}
            placeholder="Enter GitHub username (e.g., torvalds)"
            style={{ flex: 1, padding: '10px', border: '1px solid #d1d5db', borderRadius: '8px' }}
          />
          <button onClick={addCandidate} style={{ padding: '10px 20px', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            Add Candidate
          </button>
          <button onClick={handleCompare} disabled={loading || selectedUsers.length === 0} style={{ padding: '10px 20px', backgroundColor: loading || selectedUsers.length === 0 ? '#93c5fd' : '#10b981', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            {loading ? 'Comparing...' : 'Compare'}
          </button>
        </div>
        
        {/* Selected users tags */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {selectedUsers.map(user => (
            <span key={user} style={{ padding: '4px 12px', backgroundColor: '#e5e7eb', borderRadius: '20px', fontSize: '14px' }}>
              {user}
              <button onClick={() => removeCandidate(user)} style={{ marginLeft: '8px', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
            </span>
          ))}
        </div>
      </div>

      {/* Results table */}
      {candidates.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                <th style={{ padding: '12px', textAlign: 'left' }}>Rank</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Developer</th>
                <th style={{ padding: '12px', textAlign: 'center' }}>DevScore</th>
                <th style={{ padding: '12px', textAlign: 'center' }}>Commits</th>
                <th style={{ padding: '12px', textAlign: 'center' }}>PRs</th>
                <th style={{ padding: '12px', textAlign: 'center' }}>Stars</th>
                <th style={{ padding: '12px', textAlign: 'center' }}>Repos</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((c, idx) => (
                <tr key={c.username} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '12px', fontWeight: 'bold' }}>#{idx + 1}</td>
                  <td style={{ padding: '12px' }}>
                    <a href={`https://github.com/${c.username}`} target="_blank" style={{ color: '#2563eb', textDecoration: 'none' }}>{c.username}</a>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <span style={{ display: 'inline-block', padding: '4px 12px', backgroundColor: getScoreColor(c.score), color: 'white', borderRadius: '20px', fontWeight: 'bold' }}>
                      {c.score}
                    </span>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>{c.breakdown?.commits || 0}%</td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>{c.breakdown?.pull_requests || 0}%</td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>{c.breakdown?.stars || 0}%</td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>{c.metrics?.total_repos || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {candidates.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: '48px', color: '#6b7280' }}>
          <p>Add GitHub usernames above and click "Compare" to see rankings</p>
          <p style={{ fontSize: '14px', marginTop: '8px' }}>💡 Try: torvalds, gaearon, sindresorhus</p>
        </div>
      )}
    </div>
  );
};

export default RecruiterDashboard;