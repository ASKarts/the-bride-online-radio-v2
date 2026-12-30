'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BookOpen, Pause, Play, Sparkles, Users } from 'lucide-react';
import {
  DAILY_RHYTHM,
  DAILY_VERSES,
  LISTENING_MOODS,
  getCurrentProgramme,
  getDailyVerse,
} from '@/lib/site-data';
import { useAudio } from '@/components/AudioProvider';
import { EdgeGlow, IconSwap, TextMorph } from '@/components/MotionPrimitives';

type Announcement = {
  id: string;
  title: string;
  body: string;
  category: string;
  published_at: string;
  is_pinned?: boolean;
};

export default function HomePage() {
  const { broadcast, state, playing, togglePlay } = useAudio();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dailyVerse, setDailyVerse] = useState(DAILY_VERSES[0]);
  const [currentSlotId, setCurrentSlotId] = useState('');

  useEffect(() => {
    setDailyVerse(getDailyVerse());
    setCurrentSlotId(getCurrentProgramme().id);
    let active = true;
    fetch('/api/announcements', { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then(payload => {
        if (active && Array.isArray(payload?.announcements)) {
          setAnnouncements(payload.announcements.slice(0, 3));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {/* Full-Bleed Architectural Sanctuary Hero */}
      <section className="hero-fullbleed" aria-label="Welcome to The Bride Online Radio">
        <div className="hero-media">
          <Image
            src="/images/sanctuary-hero.jpg"
            alt="Minimalist concrete and wood sanctuary illuminated by warm golden light"
            fill
            priority
            sizes="100vw"
          />
        </div>
        <div className="hero-scrim" aria-hidden="true" />

        <div className="hero-content">
          <div>
            <div className="stagger-item" style={{ '--stagger-i': 0, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 20 } as React.CSSProperties}>
              <span className="eyebrow">
                <span className="eyebrow-rule" /> The Bride Online Radio
              </span>
              <span className={`status-chip${state === 'live' || broadcast.isLive ? ' is-live' : ''}`}>
                <i className={`live-dot${state === 'live' ? ' pulse' : ''}`} aria-hidden="true" />
                <TextMorph text={state === 'live' ? 'Live Now' : broadcast.streamUrl ? 'On Air Ready' : 'In His Presence'} />
              </span>
            </div>

            <h1 className="display-title stagger-item" style={{ '--stagger-i': 1 } as React.CSSProperties}>
              Come as you are.<br />
              <em>Stay in His presence.</em>
            </h1>

            <p className="lead stagger-item" style={{ '--stagger-i': 2, marginTop: 20 } as React.CSSProperties}>
              A quiet digital sanctuary for continuous Christian worship, Scripture reading, guided reflection with PHOS, and moderated fellowship.
            </p>

            <div className="hero-cta-row stagger-item" style={{ '--stagger-i': 3 } as React.CSSProperties}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void togglePlay()}
              >
                <IconSwap
                  active={playing}
                  size={15}
                  whenTrue={<Pause size={15} fill="currentColor" />}
                  whenFalse={<Play size={15} fill="currentColor" />}
                />
                <TextMorph text={playing ? 'Pause live stream' : 'Listen live'} />
              </button>
              <Link href="/bible" className="btn btn-secondary">
                <BookOpen size={15} /> Open the Bible
              </Link>
              <Link href="/listen" className="btn btn-secondary">
                Enter listening room <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <EdgeGlow as="section" className="hero-verse-card arc-enter" aria-label="Daily Scripture">
            <span className="eyebrow" style={{ color: '#dab878' }}>Today’s Scripture</span>
            <blockquote>“{dailyVerse.text}”</blockquote>
            <footer>
              {dailyVerse.reference} · {dailyVerse.edition}
            </footer>
          </EdgeGlow>
        </div>
      </section>

      {/* Asymmetric 12-Column Editorial Feature Showcase */}
      <section className="page-band">
        <div className="app-container">
          <div className="section-header-row">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-rule" /> Core Sanctuary
              </span>
              <h2 className="section-title" style={{ marginTop: 12 }}>
                Worship, Scripture, and <em>fellowship.</em>
              </h2>
            </div>
            <p className="lead" style={{ fontSize: 14, maxWidth: 420 }}>
              Every room inside The Bride Online Radio keeps audio playback uninterrupted as you read, reflect, and gather.
            </p>
          </div>

          <div className="editorial-grid">
            <EdgeGlow className="span-7 stagger-item" style={{ '--stagger-i': 0, borderRadius: 'var(--radius-lg)' } as React.CSSProperties}>
              <Link href="/listen" className="feature-tile" style={{ minHeight: 420 }}>
                <div className="feature-tile-media">
                  <Image
                    src="/images/worship-studio.jpg"
                    alt="Condenser microphone on a brass boom arm in a warm dimly lit broadcast studio"
                    fill
                    sizes="(max-width: 760px) 100vw, 60vw"
                  />
                </div>
                <div className="feature-tile-scrim" aria-hidden="true" />
                <div className="feature-tile-body">
                  <span className="eyebrow" style={{ color: '#dab878' }}>Live Streaming Service</span>
                  <h3>In His Presence</h3>
                  <p>
                    Now scheduled: {broadcast.currentProgramme}. Continuous worship, sound teaching, and space to be still wherever you are.
                  </p>
                  <span className="feature-link">
                    Enter listening room <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
            </EdgeGlow>

            <EdgeGlow className="span-5 stagger-item" style={{ '--stagger-i': 1, borderRadius: 'var(--radius-lg)' } as React.CSSProperties}>
              <Link href="/bible" className="feature-tile" style={{ minHeight: 420 }}>
                <div className="feature-tile-media">
                  <Image
                    src="/images/open-scripture.jpg"
                    alt="Open hardcover Bible on a dark smoked oak table in warm side light"
                    fill
                    sizes="(max-width: 760px) 100vw, 40vw"
                  />
                </div>
                <div className="feature-tile-scrim" aria-hidden="true" />
                <div className="feature-tile-body">
                  <span className="eyebrow" style={{ color: '#dab878' }}>66-Book Protestant Canon</span>
                  <h3>The Bible</h3>
                  <p>
                    Read chapter by chapter, search Scripture, bookmark passages, and adjust reading type to your comfort.
                  </p>
                  <span className="feature-link">
                    Read Scripture <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
            </EdgeGlow>

            <EdgeGlow className="span-7 stagger-item" style={{ '--stagger-i': 2, borderRadius: 'var(--radius-lg)' } as React.CSSProperties}>
              <Link href="/community" className="feature-tile" style={{ minHeight: 340 }}>
                <div className="feature-tile-media">
                  <Image
                    src="/images/community-gathering.jpg"
                    alt="Diverse group of Christians gathered around a wooden table in warm daylight"
                    fill
                    sizes="(max-width: 760px) 100vw, 58vw"
                  />
                </div>
                <div className="feature-tile-scrim" aria-hidden="true" />
                <div className="feature-tile-body">
                  <span className="eyebrow" style={{ color: '#dab878' }}>Moderated Fellowship</span>
                  <h3>Community & Prayer</h3>
                  <p>
                    Join Scripture study circles, share reflections reviewed by moderators, and submit confidential prayer requests.
                  </p>
                  <span className="feature-link">
                    <Users size={15} /> Visit community <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
            </EdgeGlow>

            <EdgeGlow className="span-5 stagger-item" style={{ '--stagger-i': 3, borderRadius: 'var(--radius-lg)' } as React.CSSProperties}>
              <Link href="/phos" className="feature-tile" style={{ minHeight: 340 }}>
                <div className="feature-tile-media">
                  <Image
                    src="/images/sanctuary-light.jpg"
                    alt="Warm shaft of golden light crossing dark slate stone above still water"
                    fill
                    sizes="(max-width: 760px) 100vw, 42vw"
                  />
                </div>
                <div className="feature-tile-scrim" aria-hidden="true" />
                <div className="feature-tile-body">
                  <span className="eyebrow" style={{ color: '#dab878' }}>Scripture Companion</span>
                  <h3>Meet PHOS</h3>
                  <p>
                    Ask thoughtful questions about biblical context, Christian doctrine, or reading plans with a grounded AI companion.
                  </p>
                  <span className="feature-link">
                    <Sparkles size={15} /> Start a reflection <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
            </EdgeGlow>
          </div>
        </div>
      </section>

      {/* Listening Moments Strip */}
      <section className="page-band-tight">
        <div className="app-container">
          <div className="section-header-row">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-rule" /> Find Your Moment
              </span>
              <h2 className="section-title" style={{ marginTop: 12 }}>
                What does your soul <em>need today?</em>
              </h2>
            </div>
          </div>

          <div className="mood-row">
            {LISTENING_MOODS.map((mood, idx) => (
              <Link
                key={mood.id}
                href="/listen"
                className="mood-cell stagger-item"
                style={{ '--stagger-i': idx } as React.CSSProperties}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mood-cell-index">{mood.index}</span>
                  <ArrowRight size={15} style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
                </div>
                <div>
                  <h3>{mood.title}</h3>
                  <p>{mood.subtitle}</p>
                  <span style={{ display: 'block', marginTop: 12, fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--accent)' }}>
                    {mood.scriptureRef}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Daily Broadcast Rhythm */}
      <section className="page-band">
        <div className="app-container">
          <div className="section-header-row">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-rule" /> Daily Rhythm
              </span>
              <h2 className="section-title" style={{ marginTop: 12 }}>
                On air through the <em>day & night.</em>
              </h2>
            </div>
            <Link href="/listen#schedule" className="btn btn-secondary btn-sm">
              Full broadcast room <ArrowRight size={14} />
            </Link>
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
                      {isCurrent && (
                        <span className="status-chip is-accent">Current window</span>
                      )}
                    </div>
                    <p className="editorial-row-summary">{slot.summary}</p>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                    {slot.host}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Announcements Preview (only shown when live records exist) */}
      {announcements.length > 0 && (
        <section className="page-band-tight hairline-top">
          <div className="app-container">
            <div className="section-header-row">
              <div>
                <span className="eyebrow">
                  <span className="eyebrow-rule" /> Announcements
                </span>
                <h2 className="section-title" style={{ marginTop: 12 }}>
                  Notes from the <em>ministry.</em>
                </h2>
              </div>
              <Link href="/community#announcements" className="btn btn-ghost btn-sm">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <div className="editorial-list">
              {announcements.map(item => (
                <article key={item.id} className="editorial-row">
                  <div className="editorial-row-time">
                    {new Date(item.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                  <div>
                    <h3 className="editorial-row-title">{item.title}</h3>
                    <p className="editorial-row-summary">{item.body}</p>
                  </div>
                  <span className="status-chip">{item.category}</span>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}