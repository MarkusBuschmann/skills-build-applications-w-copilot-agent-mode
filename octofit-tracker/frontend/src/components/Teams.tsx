import { useCallback } from 'react';
import { getJson } from '../api/client.js';
import { useApiData } from '../hooks/useApiData.js';

type Team = { _id?: string; name: string; mascot: string; members: string[] };
type TeamResponse = { teams: Team[] };

export default function Teams() {
  const loadTeams = useCallback(() => getJson<TeamResponse>('/api/teams'), []);
  const { data, loading, error } = useApiData(loadTeams);

  return (
    <section className="card">
      <div className="card-body">
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        {loading ? <p role="status">Loading teams...</p> : error ? <p role="alert">Unable to load teams: {error}</p> : (
          data?.teams.length
            ? <ul>{data.teams.map((team, index) => <li key={team._id ?? `${team.name}-${index}`}>{team.name} ({team.mascot}) — {team.members.length} members</li>)}</ul>
            : <p>No teams yet.</p>
        )}
      </div>
    </section>
  );
}
