'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Radio, Save } from 'lucide-react';
import { useAudio } from '@/components/AudioProvider';
import { useToast } from '@/components/ToastProvider';
import { RingCheckbox } from '@/components/MotionPrimitives';

export default function BroadcastSettings() {
  const { refreshBroadcast } = useAudio();
  const { notify } = useToast();

  const [streamUrl, setStreamUrl] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [currentProgramme, setCurrentProgramme] = useState('Continuous Worship & Word');
  const [hostName, setHostName] = useState('The Bride Studio');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Loading current broadcast configuration…');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/broadcast', { cache: 'no-store' })
      .then(r => r.json())
      .then(data => {
        setStreamUrl(data.streamUrl || '');
        setIsLive(Boolean(data.isLive));
        setCurrentProgramme(data.currentProgramme || 'Continuous Worship & Word');
        setHostName(data.hostName || 'The Bride Studio');
        setDescription(data.description || '');
        setStatus(data.streamUrl ? 'A live HTTPS audio stream URL is configured.' : 'No stream URL configured yet.');
      })
      .catch(() => setStatus('Could not load broadcast settings.'));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus('Saving broadcast settings…');
    try {
      const response = await fetch('/api/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ streamUrl, isLive, currentProgramme, hostName, description }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save broadcast settings.');
      await refreshBroadcast();
      setStatus('Saved. The global player and listening room now reflect these settings.');
      notify('Broadcast settings updated.', 'ok');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save settings.';
      setStatus(message);
      notify(message, 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="surface surface-pad" id="broadcast" style={{ display: 'grid', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Radio size={20} style={{ color: 'var(--accent)' }} aria-hidden="true" />
        <div>
          <h2 className="font-serif" style={{ fontSize: 28, lineHeight: 1.1 }}>In His Presence — Live Broadcast</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
            Configure the direct HTTPS audio stream URL (MP3/AAC) and current programme metadata.
          </p>
        </div>
      </div>

      <form onSubmit={save} style={{ display: 'grid', gap: 16 }}>
        <div className="field">
          <label htmlFor="radio-stream-url">Direct HTTPS Stream URL</label>
          <input
            id="radio-stream-url"
            className="input"
            type="url"
            inputMode="url"
            placeholder="https://stream.example.com/live.mp3"
            value={streamUrl}
            onChange={e => setStreamUrl(e.target.value)}
            autoComplete="url"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          <div className="field">
            <label htmlFor="radio-programme">Current Programme Title</label>
            <input
              id="radio-programme"
              className="input"
              value={currentProgramme}
              onChange={e => setCurrentProgramme(e.target.value)}
              maxLength={120}
            />
          </div>
          <div className="field">
            <label htmlFor="radio-host">Host / Studio Label</label>
            <input
              id="radio-host"
              className="input"
              value={hostName}
              onChange={e => setHostName(e.target.value)}
              maxLength={80}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="radio-description">Broadcast Description</label>
          <textarea
            id="radio-description"
            className="textarea"
            style={{ minHeight: 84 }}
            value={description}
            onChange={e => setDescription(e.target.value)}
            maxLength={320}
          />
        </div>

        <RingCheckbox
          id="broadcast-live"
          checked={isLive}
          onChange={setIsLive}
          label="Mark broadcast status as On Air"
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <Save size={15} /> {busy ? 'Saving…' : 'Save broadcast settings'}
          </button>
          {streamUrl && (
            <a href={streamUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
              <ExternalLink size={14} /> Open stream
            </a>
          )}
        </div>

        <p role="status" style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>{status}</p>
      </form>
    </section>
  );
}