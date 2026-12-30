'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Headphones,
  Home,
  Menu,
  Moon,
  Pause,
  Play,
  Radio,
  RotateCw,
  Search,
  Sparkles,
  Sun,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { PRIMARY_NAV, LISTENING_MOODS } from '@/lib/site-data';
import { BIBLE_BOOKS } from '@/lib/bible-books';
import { formatElapsed, useAudio } from '@/components/AudioProvider';
import { useTheme } from '@/components/ThemeProvider';
import { BrandLogoMark } from '@/components/HoldToConfirm';
import { IconSwap, Odometer, TextMorph } from '@/components/MotionPrimitives';

function navIcon(href: string) {
  switch (href) {
    case '/':
      return Home;
    case '/listen':
      return Radio;
    case '/bible':
      return BookOpen;
    case '/community':
      return Users;
    case '/phos':
      return Sparkles;
    default:
      return Home;
  }
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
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

  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(prev => !prev);
      } else if (event.key === 'Escape') {
        setSearchOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [searchOpen]);

  useEffect(() => {
    setDrawerOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen && !searchOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen, searchOpen]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pages = PRIMARY_NAV.concat([
      { href: '/profile', label: 'Profile & Settings', shortLabel: 'Profile', description: 'Account, verification & saved bookmarks' },
      { href: '/login', label: 'Sign in / Create account', shortLabel: 'Sign in', description: 'Access your account & community' },
      { href: '/admin', label: 'Administration Control Room', shortLabel: 'Admin', description: 'Role-gated ministry dashboard' },
    ]).filter(item => !q || `${item.label} ${item.description}`.toLowerCase().includes(q));

    const books = q
      ? BIBLE_BOOKS.filter(book => book.name.toLowerCase().includes(q) || book.id.toLowerCase().includes(q)).slice(0, 6)
      : [];

    const moods = q
      ? LISTENING_MOODS.filter(mood => `${mood.title} ${mood.subtitle} ${mood.scriptureRef}`.toLowerCase().includes(q))
      : [];

    return { pages, books, moods };
  }, [searchQuery]);

  const isAuthPage = pathname === '/login' || pathname === '/reset-password';
  const showFooter = !isAuthPage;

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
        <div className="header-inner">
          <Link href="/" className="brand-link" aria-label="The Bride Online Radio home">
            <span className="brand-mark">
              <BrandLogoMark size={19} />
            </span>
            <span className="brand-wordmark">
              <strong>The Bride</strong>
              <span>Online Radio</span>
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {PRIMARY_NAV.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`desktop-nav-link${isActive(item.href) ? ' is-active' : ''}`}
                aria-current={isActive(item.href) ? 'page' : undefined}
              >
                {item.shortLabel}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            {/* 9. Icon to Search Bar with 6. Genie results dropdown */}
            <div className="morph-search-wrap">
              <div className={`morph-search${searchOpen ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="morph-search-icon-btn"
                  onClick={() => {
                    if (searchOpen && !searchQuery) {
                      setSearchOpen(false);
                    } else {
                      setSearchOpen(true);
                      window.setTimeout(() => searchInputRef.current?.focus(), 40);
                    }
                  }}
                  aria-label={searchOpen ? 'Focus search input' : 'Open quick search'}
                  aria-expanded={searchOpen}
                >
                  <Search size={16} aria-hidden="true" />
                </button>
                <input
                  ref={searchInputRef}
                  className="morph-search-input"
                  value={searchQuery}
                  onChange={event => setSearchQuery(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'Escape') {
                      setSearchOpen(false);
                      setSearchQuery('');
                    }
                  }}
                  placeholder="Search pages, Bible…"
                  aria-label="Search destinations and Bible books"
                  tabIndex={searchOpen ? 0 : -1}
                />
                {searchOpen && (
                  <button
                    type="button"
                    className="morph-search-clear"
                    onClick={() => {
                      if (searchQuery) {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      } else {
                        setSearchOpen(false);
                      }
                    }}
                    aria-label={searchQuery ? 'Clear search' : 'Close search bar'}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {searchOpen && (
                <div className="morph-search-dropdown genie-panel" role="dialog" aria-label="Quick search results">
                  <div className="command-results">
                    {searchResults.pages.length > 0 && (
                      <>
                        <div className="command-group-label">Destinations</div>
                        {searchResults.pages.map((item, idx) => (
                          <button
                            key={item.href}
                            type="button"
                            className="command-item stagger-item"
                            style={{ '--stagger-i': idx } as React.CSSProperties}
                            onClick={() => {
                              router.push(item.href);
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                          >
                            <span>
                              <strong>{item.label}</strong>
                              <small>{item.description}</small>
                            </span>
                            <ArrowUpRight size={15} style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
                          </button>
                        ))}
                      </>
                    )}

                    {searchResults.books.length > 0 && (
                      <>
                        <div className="command-group-label">Bible Books</div>
                        {searchResults.books.map((book, idx) => (
                          <button
                            key={book.id}
                            type="button"
                            className="command-item stagger-item"
                            style={{ '--stagger-i': idx } as React.CSSProperties}
                            onClick={() => {
                              router.push(`/bible?book=${book.id}`);
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                          >
                            <span>
                              <strong>{book.name}</strong>
                              <small>
                                {book.testament} · {book.chapters} chapters
                              </small>
                            </span>
                            <BookOpen size={15} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                          </button>
                        ))}
                      </>
                    )}

                    {searchResults.moods.length > 0 && (
                      <>
                        <div className="command-group-label">Moments</div>
                        {searchResults.moods.map(mood => (
                          <button
                            key={mood.id}
                            type="button"
                            className="command-item"
                            onClick={() => {
                              router.push('/listen');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                          >
                            <span>
                              <strong>{mood.title}</strong>
                              <small>{mood.scriptureRef}</small>
                            </span>
                            <Radio size={15} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                          </button>
                        ))}
                      </>
                    )}

                    {searchResults.pages.length === 0 && searchResults.books.length === 0 && searchResults.moods.length === 0 && (
                      <p style={{ padding: '20px 14px', margin: 0, textAlign: 'center', fontSize: 13, color: 'var(--ink-muted)' }}>
                        No matches for “{searchQuery}”.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              <IconSwap
                active={theme === 'dark'}
                size={17}
                whenTrue={<Sun size={17} />}
                whenFalse={<Moon size={17} />}
              />
            </button>

            <Link
              href="/profile"
              className="account-pill"
              aria-label="Account and profile"
            >
              <User size={15} aria-hidden="true" />
              <span className="account-pill-text">Account</span>
            </Link>

            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setDrawerOpen(prev => !prev)}
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
            >
              <IconSwap
                active={drawerOpen}
                size={18}
                whenTrue={<X size={18} />}
                whenFalse={<Menu size={18} />}
              />
            </button>
          </div>
        </div>
      </header>

      {searchOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'transparent' }}
          onClick={() => setSearchOpen(false)}
          aria-hidden="true"
        />
      )}

      {drawerOpen && (
        <>
          <div className="drawer-scrim" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="mobile-drawer genie-drawer" aria-label="Mobile navigation drawer">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="eyebrow">Navigation</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="mobile-drawer-links" aria-label="Drawer links">
              {PRIMARY_NAV.map((item, idx) => {
                const Icon = navIcon(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`mobile-drawer-link stagger-item${isActive(item.href) ? ' is-active' : ''}`}
                    style={{ '--stagger-i': idx } as React.CSSProperties}
                    aria-current={isActive(item.href) ? 'page' : undefined}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <Link href="/profile" className={`mobile-drawer-link stagger-item${isActive('/profile') ? ' is-active' : ''}`} style={{ '--stagger-i': 5 } as React.CSSProperties}>
                <User size={18} aria-hidden="true" />
                <span>Profile & Settings</span>
              </Link>
              <Link href="/login" className={`mobile-drawer-link stagger-item${isActive('/login') ? ' is-active' : ''}`} style={{ '--stagger-i': 6 } as React.CSSProperties}>
                <Headphones size={18} aria-hidden="true" />
                <span>Sign in / Register</span>
              </Link>
              <Link href="/admin" className={`mobile-drawer-link stagger-item${isActive('/admin') ? ' is-active' : ''}`} style={{ '--stagger-i': 7 } as React.CSSProperties}>
                <ArrowUpRight size={18} aria-hidden="true" />
                <span>Administration</span>
              </Link>
            </nav>

            <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid var(--line)', fontSize: 12, color: 'var(--ink-muted)' }}>
              The Bride Online Radio · In His Presence
            </div>
          </aside>
        </>
      )}

      <main id="main-content" className="site-main">
        {children}

        {showFooter && (
          <footer className="site-footer">
            <div className="app-container">
              <div className="footer-grid">
                <div>
                  <Link href="/" className="brand-link" style={{ marginBottom: 14 }}>
                    <span className="brand-mark">
                      <BrandLogoMark size={18} />
                    </span>
                    <span className="brand-wordmark">
                      <strong>The Bride</strong>
                      <span>Online Radio</span>
                    </span>
                  </Link>
                  <p style={{ margin: '12px 0 0', fontSize: 13, lineHeight: 1.65, color: 'var(--ink-muted)', maxWidth: 320 }}>
                    A contemporary digital sanctuary bringing listeners closer to Christian worship, Scripture, thoughtful reflection, and moderated community.
                  </p>
                </div>

                <div>
                  <div className="footer-heading">Platform</div>
                  <ul className="footer-links">
                    <li><Link href="/listen">In His Presence Radio</Link></li>
                    <li><Link href="/bible">The Bible (66 books)</Link></li>
                    <li><Link href="/community">Community & Prayer</Link></li>
                    <li><Link href="/phos">PHOS Companion</Link></li>
                  </ul>
                </div>

                <div>
                  <div className="footer-heading">Account</div>
                  <ul className="footer-links">
                    <li><Link href="/login">Sign in</Link></li>
                    <li><Link href="/login?mode=signup">Create account</Link></li>
                    <li><Link href="/profile">Profile & Verification</Link></li>
                    <li><Link href="/admin">Administration</Link></li>
                  </ul>
                </div>

                <div>
                  <div className="footer-heading">Broadcast</div>
                  <ul className="footer-links">
                    <li>Continuous online worship</li>
                    <li style={{ color: 'var(--ink-muted)' }}>Stream: In His Presence</li>
                    <li><Link href="/listen#schedule">Daily programme rhythm</Link></li>
                  </ul>
                </div>
              </div>

              <div className="footer-bottom">
                <span>© {new Date().getFullYear()} The Bride Online Radio. All rights reserved.</span>
                <span>Scripture: World English Bible (Public Domain)</span>
              </div>
            </div>
          </footer>
        )}
      </main>

      {/* Persistent Global Audio Player — uninterrupted across all route transitions */}
      <div className="global-player" role="region" aria-label="In His Presence live audio player">
        <div className="global-player-inner">
          <div className="player-meta">
            <Link href="/listen" className="player-disc" aria-label="Open In His Presence listening room">
              <div className={`player-eq${state === 'live' ? '' : ' is-idle'}`} aria-hidden="true">
                <i /><i /><i /><i />
              </div>
            </Link>
            <div className="player-text">
              <strong>
                <span>{broadcast.displayName}</span>
                {state === 'live' && (
                  <span className="status-chip is-live" style={{ padding: '2px 7px', fontSize: 9 }}>
                    <i className="live-dot pulse" aria-hidden="true" />
                    LIVE
                  </span>
                )}
              </strong>
              <span aria-live="polite">
                {state === 'live' ? (
                  <>
                    {broadcast.currentProgramme} · <Odometer value={formatElapsed(elapsedSeconds)} />
                  </>
                ) : (
                  <TextMorph text={statusMessage} />
                )}
              </span>
            </div>
          </div>

          <div className="player-controls">
            {state === 'error' && (
              <button type="button" className="icon-btn" onClick={() => void retry()} aria-label="Retry live stream">
                <RotateCw size={16} />
              </button>
            )}

            <div className="player-volume">
              <button
                type="button"
                className="icon-btn"
                style={{ width: 34, height: 34, border: 0 }}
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
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : volume}
                onChange={event => setVolume(Number(event.target.value))}
                aria-label="Audio volume"
              />
            </div>

            <Link href="/listen" className="btn btn-ghost btn-sm player-open-link">
              Studio
            </Link>

            <button
              type="button"
              className="player-play-btn"
              onClick={() => void togglePlay()}
              aria-label={playing ? 'Pause In His Presence' : 'Play In His Presence'}
            >
              <IconSwap
                active={playing}
                size={18}
                whenTrue={<Pause size={18} fill="currentColor" />}
                whenFalse={<Play size={18} fill="currentColor" style={{ marginLeft: 2 }} />}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Thumb-accessible Mobile Bottom Navigation */}
      <nav className="mobile-tab-bar" aria-label="Mobile bottom navigation">
        {PRIMARY_NAV.map(item => {
          const Icon = navIcon(item.href);
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`mobile-tab${active ? ' is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={19} strokeWidth={active ? 2.1 : 1.7} aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
