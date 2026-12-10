import { useCallback } from 'react';
import { getJson } from '../api/client.js';
import { useApiData } from '../hooks/useApiData.js';

type WorkoutSuggestion = { _id?: string; title: string; focus: string; minutes: number; difficulty: string; reason: string };
type WorkoutResponse = { suggestions: WorkoutSuggestion[] };

export default function Workouts() {
  const loadSuggestions = useCallback(
    () => getJson<WorkoutResponse>(`/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`),
    [],
  );
  const { data, loading, error } = useApiData(loadSuggestions);

  return (
    <section className="card">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommendations based on your goals and activity patterns.</p>
        {loading ? <p role="status">Loading workout suggestions...</p> : error ? <p role="alert">Unable to load workout suggestions: {error}</p> : (
          data?.suggestions.length
            ? <ul>{data.suggestions.map((workout, index) => <li key={workout._id ?? `${workout.title}-${index}`}>{workout.title}: {workout.focus}, {workout.minutes} minutes ({workout.difficulty}). {workout.reason}</li>)}</ul>
            : <p>No workout suggestions yet.</p>
        )}
      </div>
    </section>
  );
}
