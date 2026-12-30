'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Check, Pause, Play, Radio, RotateCw, Share2, Volume2, VolumeX, BookOpen, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DAILY_RHYTHM, getCurrentProgramme } from '@/lib/site-data';
import { useAudio } from '@/components/AudioProvider';
import { useToast } from '@/components/ToastProvider';
import { ArcPathHalo, EdgeGlow, IconSwap, Odometer, TextMorph } from '@/components/MotionPrimitives';

function formatElapsedParts(totalSeconds: number) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ListenPage() {
  const {
    broadcast,
    state,
    statusMessage,
    playing,
    muted,
    volume,
    elapsedSeconds,
    togglePlay,
    retry,
    setVolume,
    toggleMute,
  } = useAudio();
  const { notify } = useToast();
  const [copied, setCopied] = useState(false);
  const [currentSlotId, setCurrentSlotId] = useState('');
  const [currentSlotTime, setCurrentSlotTime] = useState('24/7 GMT');

  useEffect(() => {
    const slot = getCurrentProgramme();
    setCurrentSlotId(slot.id);
    setCurrentSlotTime(slot.time);
  }, []);

  const shareRoom = async () => {
    try {
      const shareUrl = window.location.href;
      if (navigator.share) {
        await navigator.share({ title: 'In His Presence — The Bride Online Radio', url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      notify('Listening room link copied.', 'ok');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('Copy the URL from your browser address bar to share.', 'warn');
    }
  };

  const stateBadge =
    state === 'live'
      ? 'On Air'
      : state === 'connecting'
      ? 'Connecting'
      : state === 'buffering'
      ? 'Buffering'
      : state === 'reconnecting'
      ? 'Reconnecting'
      : state === 'unconfigured'
      ? 'Setup Pending'
      : state === 'error'
      ? 'Interrupted'
      : 'Ready';

  return (
    <>
      <section className="listen-stage" aria-label="In His Presence live broadcast">
        <div className="listen-stage-media">
          <Image
            src="/images/worship-studio.jpg"
            alt="Broadcast microphone inside The Bride Online Radio studio"
            fill
            priority
            sizes="100vw"
          />
        </div>
        <div className="listen-stage-scrim" aria-hidden="true" />

        <div className="listen-stage-content">
          <div className="stagger-item" style={{ '--stagger-i': 0, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 20 } as React.CSSProperties}>
            <span className="eyebrow" style={{ color: '#dab878' }}>
              <span className="eyebrow-rule" /> Streaming Service
            </span>
            <span
              className={`status-chip${
                state === 'live'
                  ? ' is-live'
                  : state === 'error'
                  ? ' is-warn'
                  : state === 'connecting' || state === 'reconnecting' || state === 'buffering'
                  ? ' is-accent'
                  : ''
              }`}
            >
              <i className={`live-dot${state === 'live' ? ' pulse' : ''}`} aria-hidden="true" />
              <TextMorph text={stateBadge} />
            </span>
          </div>

          <h1 className="display-title stagger-item" style={{ '--stagger-i': 1 } as React.CSSProperties}>
            In His<br />
            <em>Presence.</em>
          </h1>
          <p className="lead stagger-item" style={{ '--stagger-i': 2, color: 'rgba(245, 242, 236, 0.82)', marginTop: 18 } as React.CSSProperties}>
            {broadcast.description} Audio stays active seamlessly as you explore Scripture, PHOS, and community discussions.
          </p>

          <EdgeGlow className="listen-console arc-enter">
            <div className="listen-console-main">
              <div className="arc-orbit-wrap">
                <ArcPathHalo active={state === 'live'} size={108} />
                <button
                  type="button"
                  className="listen-big-play"
                  onClick={() => void togglePlay()}
                  aria-label={playing ? 'Pause In His Presence live stream' : 'Play In His Presence live stream'}
                >
                  <IconSwap
                    active={playing}
                    size={26}
                    whenTrue={<Pause size={26} fill="currentColor" />}
                    whenFalse={<Play size={26} fill="currentColor" style={{ marginLeft: 3 }} />}
                  />
                </button>
              </div>

              <div className="listen-console-meta">
                <strong>{broadcast.currentProgramme}</strong>
                <span aria-live="polite">
                  <TextMorph text={statusMessage} /> · {broadcast.hostName}
                </span>
              </div>

              <div className="listen-console-status" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                <div className={`player-eq${state === 'live' ? '' : ' is-idle'}`} style={{ height: 22 }} aria-hidden="true">
                  <i /><i /><i /><i />
                </div>
                <span className="tabular" style={{ fontSize: 12, color: 'rgba(245, 242, 236, 0.72)' }}>
                  {state === 'live' ? <Odometer value={formatElapsedParts(elapsedSeconds)} /> : currentSlotTime}
                </span>
              </div>
            </div>

            {state === 'unconfigured' && (
              <div className="notice notice-warn" style={{ background: 'rgba(212, 161, 89, 0.14)', color: '#f2d9ad' }}>
                No live stream URL has been configured yet. Administrators can connect an HTTPS MP3 or AAC stream inside{' '}
                <Link href="/admin" style={{ textDecoration: 'underline' }}>Administration → Broadcast</Link>.
              </div>
            )}

            {state === 'error' && (
              <div className="notice notice-err" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <span>We could not maintain the audio connection.</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void retry()}>
                  <RotateCw size={14} /> Reconnect stream
                </button>
              </div>
            )}

            <div className="listen-console-foot">
              <div className="listen-volume">
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 34, height: 34, borderColor: 'rgba(245,242,236,0.2)', color: '#f5f2ec' }}
                  onClick={toggleMute}
                  aria-label={muted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
                >
                  <IconSwap
                    active={muted || volume === 0}
                    size={16}
                    whenTrue={<VolumeX size={16} />}
                    whenFalse={<Volume2 size={16} />}
                  />
                </button>
                <span className="tabular" style={{ minWidth: 42 }}>
                  <Odometer value={muted ? 0 : Math.round(volume * 100)} suffix="%" />
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={muted ? 0 : volume}
                  onChange={event => setVolume(Number(event.target.value))}
                  aria-label="Listening room volume"
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ color: '#f5f2ec', borderColor: 'rgba(245,242,236,0.28)' }}
                  onClick={() => void shareRoom()}
                >
                  <IconSwap
                    active={copied}
                    size={14}
                    whenTrue={<Check size={14} />}
                    whenFalse={<Share2 size={14} />}
                  />
                  <TextMorph text={copied ? 'Copied' : 'Share'} />
                </button>
                <Link href="/bible" className="btn btn-secondary btn-sm" style={{ color: '#f5f2ec', borderColor: 'rgba(245,242,236,0.28)' }}>
                  <BookOpen size={14} /> Read while listening
                </Link>
              </div>
            </div>
          </EdgeGlow>
        </div>
      </section>

      <section className="page-band" id="schedule">
        <div className="app-container">
          <div className="section-header-row">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-rule" /> Broadcast Schedule
              </span>
              <h2 className="section-title" style={{ marginTop: 12 }}>
                Daily programme <em>rhythm.</em>
              </h2>
            </div>
            <span className="status-chip">
              <Radio size={12} aria-hidden="true" /> Times shown in GMT
            </span>
          </div>

          <div className="editorial-list">
            {DAILY_RHYTHM.map(slot => {
              const isCurrent = slot.id === currentSlotId;
              return (
                <div key={slot.id} className="editorial-row">
                  <div className="editorial-row-time">{slot.time}</div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <h3 className="editorial-row-title">{slot.title}</h3>
                      {isCurrent && <span className="status-chip is-accent">Now</span>}
                    </div>
                    <p className="editorial-row-summary">{slot.summary}</p>
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{slot.category}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="page-band-tight hairline-top">
        <div className="app-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
          <div style={{ maxWidth: 620 }}>
            <span className="eyebrow">Meditation</span>
            <blockquote className="font-serif" style={{ margin: '12px 0 8px', fontSize: 'clamp(1.6rem, 3vw, 2.4rem)', fontStyle: 'italic', lineHeight: 1.2 }}>
              “Be still, and know that I am God. I will be exalted among the nations.”
            </blockquote>
            <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--accent)' }}>
              Psalm 46:10 · World English Bible
            </span>
          </div>
          <Link href="/phos" className="btn btn-secondary">
            <Sparkles size={15} /> Reflect with PHOS
          </Link>
        </div>
      </section>
    </>
  );
}
