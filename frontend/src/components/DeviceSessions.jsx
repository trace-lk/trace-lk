import { useState } from 'react';
import { sessionFetch } from '../services/session';

async function request(scope, id) {
  const suffix = id ? '/' + encodeURIComponent(id) : '';
  const method = id ? 'DELETE' : 'GET';
  const path = '/auth/sessions' + suffix;
  if (scope === 'academy') {
    const { default: api } = await import('../features/academy/services/api');
    return (await api.request({ method, url: path })).data;
  }
  const response = await sessionFetch('/api' + path, { method });
  if (!response.ok) throw new Error('Session request failed');
  return response.json();
}

export default function DeviceSessions({ scope }) {
  const [sessions, setSessions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function update(id) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      if (id) await request(scope, id);
      const result = await request(scope);
      if (!result.success || !Array.isArray(result.data)) throw new Error();
      setSessions(result.data);
      if (id) setMessage('The other session has been signed out.');
    } catch {
      setSessions([]);
      setMessage('Unable to update sessions. Reopen this section to check again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <details
      onToggle={event => { if (event.currentTarget.open) update(); }}
      style={{ padding: '1rem', marginTop: '1rem', background: '#fff', color: '#172b45', border: '1px solid #d8e0eb', borderRadius: '0.75rem' }}
    >
      <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
        {scope === 'academy' ? 'Academy' : 'Events and Spaces'} sign-in sessions
      </summary>
      <div role="status">{busy ? 'Updating sessions…' : message}</div>
      {sessions.map(session => (
        <div key={session.id} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginTop: '1rem' }}>
          <span>
            <strong>{session.device || 'Browser'}{session.current && ' (this session)'}</strong>
            <br />
            <small>Signed in {new Date(session.createdAt).toLocaleString()}</small>
          </span>
          {!session.current && (
            <button type="button" disabled={busy} onClick={() => update(session.id)}
              style={{ cursor: 'pointer', color: '#a01e35', fontWeight: 600 }}>
              Sign out this session
            </button>
          )}
        </div>
      ))}
    </details>
  );
}
