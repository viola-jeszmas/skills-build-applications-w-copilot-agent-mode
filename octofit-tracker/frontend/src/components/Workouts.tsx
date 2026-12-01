import { useState } from 'react';
import type { FormEvent } from 'react';
import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';
import { CapabilityCard } from './CapabilityCard.js';

type Suggestion = {
  _id?: string;
  title: string;
  reason: string;
  focus?: string;
  minutes?: number;
  difficulty?: string;
};
const loadSuggestions = (path: string) => getJson<{ suggestions: Suggestion[] }>(path);

export default function Workouts() {
  const [email, setEmail] = useState('mona@example.com');
  const [requestedEmail, setRequestedEmail] = useState(email);
  const state = useApiData(
    `/api/workouts/suggestions/${encodeURIComponent(requestedEmail)}`,
    loadSuggestions,
  );

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestedEmail(email.trim());
  }

  return <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns.">
    <form onSubmit={submitEmail} className="mb-3">
      <label htmlFor="workout-email" className="form-label">User email</label>
      <input id="workout-email" type="email" required className="form-control" value={email} onChange={(event) => setEmail(event.target.value)} />
      <button type="submit" className="btn btn-primary mt-2">Get suggestions</button>
    </form>
    {state.status === 'loading' && <p role="status">Loading workout suggestions...</p>}
    {state.status === 'error' && <p role="alert">Unable to load workout suggestions.</p>}
    {state.status === 'success' && (state.data.suggestions.length === 0
      ? <p>No workout suggestions available.</p>
      : <ul>{state.data.suggestions.map((suggestion, index) =>
        <li key={suggestion._id ?? index}>
          <strong>{suggestion.title}</strong>
          <p>{suggestion.reason}</p>
          {suggestion.focus && <p>Focus: {suggestion.focus}</p>}
          {suggestion.minutes !== undefined && <p>Duration: {suggestion.minutes} minutes</p>}
          {suggestion.difficulty && <p>Difficulty: {suggestion.difficulty}</p>}
        </li>
      )}</ul>)}
  </CapabilityCard>;
}
