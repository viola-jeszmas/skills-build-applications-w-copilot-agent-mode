import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { _id?: string; name: string; mascot?: string; members: string[] };
const loadTeams = (path: string) => getJson<{ teams: Team[] }>(path);

export default function Teams() {
  const state = useApiData('/api/teams', loadTeams);

  return <CapabilityCard title="Teams" description="Manage teams and members.">
    {state.status === 'loading' && <p role="status">Loading teams...</p>}
    {state.status === 'error' && <p role="alert">Unable to load teams.</p>}
    {state.status === 'success' && (state.data.teams.length === 0
      ? <p>No teams yet.</p>
      : <ul>{state.data.teams.map((team, index) =>
        <li key={team._id ?? index}>
          <strong>{team.name}</strong>{team.mascot && ` - ${team.mascot}`}
          <p>Members: {team.members.length ? team.members.join(', ') : 'None yet'}</p>
        </li>
      )}</ul>)}
  </CapabilityCard>;
}
