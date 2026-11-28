import type { PlayResult } from '../domain/state/GameState';

export interface Ranking {
  name: string;
  score: number;
  seconds: number;
  victims: number;
  wave: number;
}

async function api(path: string, options?: RequestInit): Promise<Response> {
  const response = await fetch('/api/' + path, { ...options, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('HTTP ' + String(response.status));
  return response;
}

function post(path: string, data: object) {
  return api(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

function isRanking(value: unknown): value is Ranking {
  if (typeof value !== 'object' || value === null) return false;
  return (
    'name' in value &&
    typeof value.name === 'string' &&
    'score' in value &&
    Number.isInteger(value.score) &&
    'seconds' in value &&
    typeof value.seconds === 'number' &&
    'victims' in value &&
    Number.isInteger(value.victims) &&
    'wave' in value &&
    Number.isInteger(value.wave)
  );
}

export async function leaderboard(): Promise<Ranking[]> {
  const body: unknown = await (await api('leaderboard')).json();
  if (
    typeof body !== 'object' ||
    body === null ||
    !('scores' in body) ||
    !Array.isArray(body.scores) ||
    !body.scores.every(isRanking)
  )
    throw new Error('Invalid leaderboard response');
  return body.scores;
}

export async function saveScore(
  id: string,
  name: string,
  { score, seconds, wave, victims }: PlayResult,
): Promise<void> {
  await post('leaderboard', { id, name, score, seconds, wave, victims });
}

export async function reportPlaytest(result: PlayResult): Promise<void> {
  await post('telemetry', result);
}
