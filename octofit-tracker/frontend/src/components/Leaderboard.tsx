import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';
import { CapabilityCard } from './CapabilityCard.js';

type Entry = { teamName: string; totalPoints: number; rank: number };
const loadLeaderboard = (path: string) => getJson<{ leaderboard: Entry[] }>(path);

export default function Leaderboard() {
  const state = useApiData('/api/leaderboard', loadLeaderboard);

  return <CapabilityCard title="Leaderboard" description="Compare team point totals.">
    {state.status === 'loading' && <p role="status">Loading leaderboard...</p>}
    {state.status === 'error' && <p role="alert">Unable to load leaderboard.</p>}
    {state.status === 'success' && (state.data.leaderboard.length === 0
      ? <p>No leaderboard scores yet.</p>
      : <ol>{state.data.leaderboard.map((entry) =>
        <li key={entry.rank} value={entry.rank}>{entry.teamName}: {entry.totalPoints} points</li>
      )}</ol>)}
  </CapabilityCard>;
}
