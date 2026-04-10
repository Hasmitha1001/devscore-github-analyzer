import axios from 'axios';
import { DevScoreResponse, CompareCandidate } from '../types';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const analyzeUser = async (username: string): Promise<DevScoreResponse> => {
  const response = await api.post('/api/analyze', { username });
  return response.data;
};

export const compareUsers = async (usernames: string[]): Promise<CompareCandidate[]> => {
  const response = await api.post('/api/compare', usernames);
  return response.data;
};