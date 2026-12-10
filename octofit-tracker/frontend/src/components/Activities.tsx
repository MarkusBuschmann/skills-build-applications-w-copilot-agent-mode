import { useCallback } from 'react';
import { getJson } from '../api/client.js';
import { useApiData } from '../hooks/useApiData.js';

type Activity = { _id?: string; type: string; minutes: number; points: number };
type ActivityResponse = { activities: Activity[] };

export default function Activities() {
  const loadActivities = useCallback(() => getJson<ActivityResponse>('/api/activities'), []);
  const { data, loading, error } = useApiData(loadActivities);

  return (
    <section className="card">
      <div className="card-body">
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>
        {loading ? <p role="status">Loading activities...</p> : error ? <p role="alert">Unable to load activities: {error}</p> : (
          data?.activities.length
            ? <ul>{data.activities.map((activity, index) => <li key={activity._id ?? `${activity.type}-${index}`}>{activity.type}: {activity.minutes} minutes, {activity.points} points</li>)}</ul>
            : <p>No activities yet.</p>
        )}
      </div>
    </section>
  );
}
