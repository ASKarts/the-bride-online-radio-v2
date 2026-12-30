'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Bookmark, BookOpen, ChevronLeft, ChevronRight, Minus, Plus, Search } from 'lucide-react';
import { BIBLE_BOOKS } from '@/lib/bible-books';
import { useToast } from '@/components/ToastProvider';
import { EdgeGlow, Odometer, TextMorph } from '@/components/MotionPrimitives';

type ChapterMeta = { id: string; number?: string; reference?: string };
type BookMeta = { id: string; name: string; chapters?: ChapterMeta[] };
type VerseContent = { content?: string; reference?: string; copyright?: string; verseCount?: number };
type SearchItem = { id?: string; reference?: string; text?: string };
type Edition = 'WEB' | 'TWI_AKUAPEM' | 'NIV' | 'NKJV';

const EDITIONS: { id: Edition; label: string; language: string; note: string; available: boolean }[] = [
  { id: 'WEB', label: 'World English Bible (WEB)', language: 'English', note: 'Public domain · 66 Protestant books', available: true },
  { id: 'TWI_AKUAPEM', label: 'Akuapem Twi Bible', language: 'Twi', note: 'Pending API.Bible edition connection', available: false },
  { id: 'NIV', label: 'New International Version (NIV)', language: 'English', note: 'Publisher licence required', available: false },
  { id: 'NKJV', label: 'New King James Version (NKJV)', language: 'English', note: 'Publisher licence required', available: false },
];

function plainText(html: string) {
  return html
    .replace(/<\/(p|div|h[1-6]|li)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

export default function BibleReader() {
  const searchParams = useSearchParams();
  const { notify } = useToast();
  const requestedBook = searchParams.get('book')?.toUpperCase() || '';

  const [books, setBooks] = useState<BookMeta[]>(
    BIBLE_BOOKS.map(book => ({
      id: book.id,
      name: book.name,
      chapters: Array.from({ length: book.chapters }, (_, i) => ({ id: `${book.id}.${i + 1}`, number: String(i + 1) })),
    }))
  );
  const [edition, setEdition] = useState<Edition>('WEB');
  const [selectedBook, setSelectedBook] = useState('GEN');
  const [selectedChapter, setSelectedChapter] = useState('GEN.1');
  const [chapterData, setChapterData] = useState<VerseContent | null>(null);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<SearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [setupRequired, setSetupRequired] = useState(false);
  const [fontScale, setFontScale] = useState(1);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [tab, setTab] = useState<'books' | 'search'>('books');

  const oldBooks = useMemo(() => books.filter(book => BIBLE_BOOKS.find(b => b.id === book.id)?.testament === 'Old Testament'), [books]);
  const newBooks = useMemo(() => books.filter(book => BIBLE_BOOKS.find(b => b.id === book.id)?.testament === 'New Testament'), [books]);
  const currentBook = books.find(book => book.id === selectedBook);
  const chapters = currentBook?.chapters || [];

  useEffect(() => {
    try {
      setBookmarks(JSON.parse(window.localStorage.getItem('bride-bible-bookmarks') || '[]'));
      setHistory(JSON.parse(window.localStorage.getItem('bride-bible-history') || '[]'));
    } catch {
      // Start with empty reading shelf if localStorage is invalid.
    }
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (storageReady) window.localStorage.setItem('bride-bible-bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks, storageReady]);

  useEffect(() => {
    if (storageReady) window.localStorage.setItem('bride-bible-history', JSON.stringify(history));
  }, [history, storageReady]);

  useEffect(() => {
    if (chapterData?.content) {
      setHistory(items => [selectedChapter, ...items.filter(item => item !== selectedChapter)].slice(0, 12));
    }
  }, [chapterData, selectedChapter]);

  const loadChapter = useCallback(async (bookId: string, chapterId: string, activeEdition: Edition = edition) => {
    setLoading(true);
    setError('');
    setChapterData(null);
    setTab('books');
    setSelectedBook(bookId);
    setSelectedChapter(chapterId);
    try {
      const response = await fetch(
        `/api/bible?resource=chapter&edition=${activeEdition}&chapterId=${encodeURIComponent(chapterId)}`
      );
      const payload = await response.json();
      if (!response.ok) {
        setSetupRequired(Boolean(payload?.setupRequired));
        throw new Error(payload.error || 'Could not load this chapter.');
      }
      setSetupRequired(false);
      setChapterData(payload.data as VerseContent);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this chapter.');
    } finally {
      setLoading(false);
    }
  }, [edition]);

  useEffect(() => {
    let active = true;
    const validInitialBook = BIBLE_BOOKS.some(b => b.id === requestedBook) ? requestedBook : 'GEN';
    fetch(`/api/bible?resource=books&edition=${edition}`)
      .then(async response => {
        const payload = await response.json();
        if (!response.ok) {
          throw Object.assign(new Error(payload.error || 'Could not load Bible books.'), {
            setupRequired: payload.setupRequired,
          });
        }
        return payload.data as BookMeta[];
      })
      .then(data => {
        if (!active || !Array.isArray(data)) return;
        const canonical = data.filter(book => BIBLE_BOOKS.some(item => item.id === book.id));
        setBooks(canonical);
        const target = canonical.find(book => book.id === validInitialBook) || canonical[0];
        const firstChapter = target?.chapters?.[0]?.id;
        if (target && firstChapter) {
          void loadChapter(target.id, firstChapter, edition);
        }
      })
      .catch((err: Error & { setupRequired?: boolean }) => {
        if (!active) return;
        setError(err.message);
        setSetupRequired(Boolean(err.setupRequired));
      });
    return () => {
      active = false;
    };
  }, [edition, requestedBook, loadChapter]);

  async function runSearch(event: FormEvent) {
    event.preventDefault();
    if (search.trim().length < 2) return;
    setLoading(true);
    setError('');
    setTab('search');
    try {
      const response = await fetch(
        `/api/bible?resource=search&edition=${edition}&query=${encodeURIComponent(search.trim())}`
      );
      const payload = await response.json();
      if (!response.ok) {
        setSetupRequired(Boolean(payload?.setupRequired));
        throw new Error(payload.error || 'Search could not be completed.');
      }
      setResults(payload.data?.verses || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search could not be completed.');
    } finally {
      setLoading(false);
    }
  }

  function chooseBook(id: string) {
    const book = books.find(item => item.id === id);
    const firstChapter = book?.chapters?.[0]?.id || `${id}.1`;
    void loadChapter(id, firstChapter);
  }

  function changeChapter(direction: -1 | 1) {
    const index = chapters.findIndex(chapter => chapter.id === selectedChapter);
    const next = chapters[index + direction];
    if (next) void loadChapter(selectedBook, next.id);
  }

  function toggleBookmark() {
    setBookmarks(items => {
      const exists = items.includes(selectedChapter);
      notify(exists ? `Removed ${selectedChapter} from bookmarks.` : `Bookmarked ${selectedChapter}.`, 'ok');
      return exists ? items.filter(item => item !== selectedChapter) : [selectedChapter, ...items];
    });
  }

  function openSavedChapter(ref: string) {
    const [bookId] = ref.split('.');
    if (bookId && BIBLE_BOOKS.some(b => b.id === bookId)) {
      void loadChapter(bookId, ref);
    }
  }

  const chapterText = plainText(chapterData?.content || '');
  const canRead = Boolean(chapterData?.content);
  const currentIndex = chapters.findIndex(ch => ch.id === selectedChapter);
  const bookLabel = currentBook?.name || BIBLE_BOOKS.find(b => b.id === selectedBook)?.name || selectedBook;
  const chapterNumber = selectedChapter.split('.')[1] || '1';
  const isBookmarked = bookmarks.includes(selectedChapter);

  return (
    <section className="rise-in" aria-label="Bible Reader">
      <div style={{ marginBottom: 28 }}>
        <span className="eyebrow">
          <span className="eyebrow-rule" /> Scripture · Wisdom · Life
        </span>
        <h1 className="page-title" style={{ marginTop: 12 }}>
          Open the Word. <em>Find your way.</em>
        </h1>
        <p className="lead" style={{ marginTop: 12 }}>
          Explore the complete 66-book Protestant canon — 39 Old Testament and 27 New Testament books, chapter by chapter.
        </p>
      </div>

      <div className="bible-banner">
        <Image
          src="/images/open-scripture.jpg"
          alt="Open Bible resting on a dark wooden table in warm sunlight"
          fill
          sizes="(max-width: 1240px) 100vw, 1200px"
        />
        <div className="bible-banner-body">
          <span className="eyebrow" style={{ color: '#dab878' }}>66 Books · 1,189 Chapters</span>
          <blockquote>“Your word is a lamp to my feet, and a light for my path.”</blockquote>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(245,242,236,0.78)' }}>
            Psalm 119:105 · World English Bible
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
        <div className="tabs" role="tablist" aria-label="Bible view">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'books'}
            className={`tab-btn${tab === 'books' ? ' is-active' : ''}`}
            onClick={() => setTab('books')}
          >
            Read Scripture
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'search'}
            className={`tab-btn${tab === 'search' ? ' is-active' : ''}`}
            onClick={() => setTab('search')}
          >
            Search verses
          </button>
        </div>

        <form onSubmit={runSearch} style={{ display: 'flex', gap: 8, width: 'min(100%, 420px)' }}>
          <input
            className="input"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search a word, phrase, or topic…"
            aria-label="Search Scripture"
          />
          <button type="submit" className="btn btn-primary" disabled={loading || search.trim().length < 2}>
            <Search size={15} /> Search
          </button>
        </form>
      </div>

      {error && (
        <div className="notice notice-warn" role="status" style={{ marginBottom: 20 }}>
          <strong>{setupRequired ? 'Scripture provider not connected yet' : 'Scripture notice'}:</strong>{' '}
          {error}
          {setupRequired && (
            <span style={{ display: 'block', marginTop: 4, fontSize: 12 }}>
              The complete 66-book catalogue, bookmarks, and history are active. Configure <code>API_BIBLE_API_KEY</code> on the server to stream chapter text from API.Bible.
            </span>
          )}
        </div>
      )}

      {tab === 'books' ? (
        <>
          <div className="bible-controls-bar">
            <div className="field">
              <label htmlFor="bible-edition">Translation</label>
              <select
                id="bible-edition"
                className="select"
                value={edition}
                onChange={event => setEdition(event.target.value as Edition)}
              >
                {EDITIONS.map(item => (
                  <option key={item.id} value={item.id} disabled={!item.available}>
                    {item.label}{item.available ? '' : ' (Unavailable)'}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="bible-book">Book</label>
              <select
                id="bible-book"
                className="select"
                value={selectedBook}
                onChange={event => chooseBook(event.target.value)}
              >
                <optgroup label="Old Testament (39)">
                  {oldBooks.map(book => (
                    <option key={book.id} value={book.id}>{book.name}</option>
                  ))}
                </optgroup>
                <optgroup label="New Testament (27)">
                  {newBooks.map(book => (
                    <option key={book.id} value={book.id}>{book.name}</option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="field">
              <label htmlFor="bible-chapter">Chapter</label>
              <select
                id="bible-chapter"
                className="select"
                value={selectedChapter}
                onChange={event => void loadChapter(selectedBook, event.target.value)}
              >
                {chapters.map(ch => (
                  <option key={ch.id} value={ch.id}>
                    Chapter {ch.number || ch.id.split('.')[1]}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <span className="field-label">Reading text size</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setFontScale(v => Math.max(0.85, Number((v - 0.1).toFixed(2))))}
                  aria-label="Decrease text size"
                >
                  <Minus size={15} />
                </button>
                <span className="tabular" style={{ minWidth: 50, textAlign: 'center', fontSize: 13 }}>
                  <Odometer value={Math.round(fontScale * 100)} suffix="%" />
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setFontScale(v => Math.min(1.5, Number((v + 0.1).toFixed(2))))}
                  aria-label="Increase text size"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>
          </div>

          <EdgeGlow as="article" className="bible-text-surface">
            <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingBottom: 20, borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}>
              <div>
                <span className="eyebrow">{EDITIONS.find(item => item.id === edition)?.label}</span>
                <h2 className="section-title" style={{ marginTop: 6 }}>
                  {bookLabel} {chapterNumber}
                </h2>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${isBookmarked ? 'btn-primary squash-toggle' : 'btn-secondary'}`}
                onClick={toggleBookmark}
                aria-pressed={isBookmarked}
              >
                <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
                <TextMorph text={isBookmarked ? 'Bookmarked' : 'Bookmark chapter'} />
              </button>
            </header>

            {loading ? (
              <div style={{ paddingBlock: 36, display: 'grid', gap: 14, maxWidth: '68ch', margin: '0 auto' }} aria-busy="true">
                <div className="skeleton" style={{ height: 18, width: '94%' }} />
                <div className="skeleton" style={{ height: 18, width: '88%' }} />
                <div className="skeleton" style={{ height: 18, width: '92%' }} />
                <div className="skeleton" style={{ height: 18, width: '76%' }} />
              </div>
            ) : canRead ? (
              <div className="bible-reading-measure" style={{ fontSize: `${19 * fontScale}px` }}>
                {chapterText.split('\n').filter(Boolean).map((line, index) => (
                  <p key={`${selectedChapter}-${index}`}>{line}</p>
                ))}
                {chapterData?.copyright && (
                  <p style={{ marginTop: 28, fontSize: 12, fontFamily: 'var(--font-sans)', color: 'var(--ink-muted)' }}>
                    {chapterData.copyright}
                  </p>
                )}
              </div>
            ) : (
              <div style={{ padding: '48px 16px', textAlign: 'center', display: 'grid', justifyItems: 'center', gap: 10, color: 'var(--ink-muted)' }}>
                <BookOpen size={28} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <p style={{ margin: 0, color: 'var(--ink)', fontSize: 15, fontWeight: 500 }}>
                  {bookLabel} chapter {chapterNumber} selected
                </p>
                <p style={{ margin: 0, maxWidth: 440, fontSize: 13 }}>
                  Full chapter text is served securely from API.Bible when configured. You can browse all 66 books and save bookmarks immediately.
                </p>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 20, borderTop: '1px solid var(--line)', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => changeChapter(-1)}
                disabled={currentIndex <= 0}
              >
                <ChevronLeft size={15} /> Previous
              </button>
              <span className="tabular" style={{ fontSize: 12, color: 'var(--ink-muted)', letterSpacing: '0.1em' }}>
                {selectedChapter}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => changeChapter(1)}
                disabled={currentIndex < 0 || currentIndex >= chapters.length - 1}
              >
                Next <ChevronRight size={15} />
              </button>
            </div>

            <div className="bible-shelf">
              <div>
                <span className="field-label">Bookmarked chapters</span>
                {bookmarks.length > 0 ? (
                  <div className="chip-list">
                    {bookmarks.map(ref => (
                      <button key={ref} type="button" className="chip-btn" onClick={() => openSavedChapter(ref)}>
                        {ref}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
                    Your bookmarked chapters will appear here.
                  </p>
                )}
              </div>

              <div>
                <span className="field-label">Recently read</span>
                {history.length > 0 ? (
                  <div className="chip-list">
                    {history.slice(0, 6).map(ref => (
                      <button key={ref} type="button" className="chip-btn" onClick={() => openSavedChapter(ref)}>
                        {ref}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
                    Your recent chapters will appear here once loaded.
                  </p>
                )}
              </div>
            </div>
          </EdgeGlow>
        </>
      ) : (
        <div className="bible-text-surface">
          {loading ? (
            <div style={{ display: 'grid', gap: 14 }} aria-busy="true">
              <div className="skeleton" style={{ height: 22, width: '60%' }} />
              <div className="skeleton" style={{ height: 16, width: '90%' }} />
              <div className="skeleton" style={{ height: 16, width: '78%' }} />
            </div>
          ) : results.length > 0 ? (
            <div>
              {results.map((item, index) => (
                <article key={item.id || index} className="data-row" style={{ flexDirection: 'column', gap: 6 }}>
                  <strong style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)' }}>
                    {item.reference || item.id}
                  </strong>
                  <p className="font-serif" style={{ margin: 0, fontSize: 19, lineHeight: 1.6 }}>
                    {plainText(item.text || '')}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, color: 'var(--ink-muted)', textAlign: 'center', paddingBlock: 32 }}>
              Enter a word, theme, or Scripture phrase above to search the World English Bible.
            </p>
          )}
        </div>
      )}

      <p style={{ marginTop: 20, fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
        World English Bible Updated (WEBP), Protestant 66-book edition. Public domain.{' '}
        <a href="https://www.ebible.org/engwebp/copyright.htm" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
          Usage information
        </a>.
      </p>
    </section>
  );
}