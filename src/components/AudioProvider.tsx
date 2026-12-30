'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getCurrentProgramme } from '@/lib/site-data';

export type PlaybackState =
  | 'idle'
  | 'connecting'
  | 'live'
  | 'buffering'
  | 'reconnecting'
  | 'paused'
  | 'error'
  | 'unconfigured';

export type BroadcastInfo = {
  streamUrl: string;
  displayName: string;
  isLive: boolean;
  currentProgramme: string;
  hostName: string;
  description: string;
};

type AudioContextValue = {
  broadcast: BroadcastInfo;
  state: PlaybackState;
  statusMessage: string;
  playing: boolean;
  muted: boolean;
  volume: number;
  elapsedSeconds: number;
  togglePlay: () => Promise<void>;
  retry: () => Promise<void>;
  setVolume: (next: number) => void;
  toggleMute: () => void;
  refreshBroadcast: () => Promise<void>;
};

const DEFAULT_BROADCAST: BroadcastInfo = {
  streamUrl: '',
  displayName: 'In His Presence',
  isLive: false,
  currentProgramme: 'Continuous Worship & Word',
  hostName: 'The Bride Studio',
  description: 'Uninterrupted worship, Scripture encouragement, and quiet stillness.',
};

const AudioContext = createContext<AudioContextValue>({
  broadcast: DEFAULT_BROADCAST,
  state: 'idle',
  statusMessage: 'Ready to listen',
  playing: false,
  muted: false,
  volume: 0.85,
  elapsedSeconds: 0,
  togglePlay: async () => {},
  retry: async () => {},
  setVolume: () => {},
  toggleMute: () => {},
  refreshBroadcast: async () => {},
});

const MAX_RETRIES = 3;

export function AudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);
  const userPausedRef = useRef(true);

  const [broadcast, setBroadcast] = useState<BroadcastInfo>(DEFAULT_BROADCAST);
  const [state, setState] = useState<PlaybackState>('idle');
  const [statusMessage, setStatusMessage] = useState('Tap play to join In His Presence');
  const [volume, setVolumeState] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const refreshBroadcast = useCallback(async () => {
    try {
      const response = await fetch('/api/broadcast', { cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      const slot = getCurrentProgramme();
      const url = typeof data?.streamUrl === 'string' ? data.streamUrl.trim() : '';
      setBroadcast({
        streamUrl: url,
        displayName: typeof data?.displayName === 'string' && data.displayName.trim() ? data.displayName.trim() : 'In His Presence',
        isLive: Boolean(data?.isLive),
        currentProgramme: typeof data?.currentProgramme === 'string' && data.currentProgramme.trim() ? data.currentProgramme.trim() : slot.title,
        hostName: typeof data?.hostName === 'string' && data.hostName.trim() ? data.hostName.trim() : slot.host,
        description: typeof data?.description === 'string' && data.description.trim() ? data.description.trim() : slot.summary,
      });
      if (!url) {
        setState(prev => (prev === 'live' || prev === 'connecting' ? prev : 'unconfigured'));
        setStatusMessage('Stream URL not configured yet');
      } else {
        setState(prev => (prev === 'unconfigured' ? 'idle' : prev));
        setStatusMessage(prev => (prev === 'Stream URL not configured yet' ? 'Ready to listen live' : prev));
      }
    } catch {
      // Retain existing fallback broadcast metadata without breaking playback.
    }
  }, []);

  useEffect(() => {
    try {
      const rawVol = window.localStorage.getItem('bride-volume');
      if (rawVol !== null && rawVol !== '') {
        const savedVol = Number(rawVol);
        if (Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1) {
          setVolumeState(savedVol);
        }
      }
    } catch {
      // Ignore storage access errors.
    }
    const slot = getCurrentProgramme();
    setBroadcast(prev => ({
      ...prev,
      currentProgramme: prev.currentProgramme || slot.title,
      hostName: prev.hostName || slot.host,
      description: prev.description || slot.summary,
    }));
    void refreshBroadcast();
    return () => clearRetryTimer();
  }, [refreshBroadcast, clearRetryTimer]);

  // Apply volume & mute directly to the persistent audio element
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = volume;
    audioRef.current.muted = muted;
  }, [volume, muted]);

  // Track continuous listening duration while live
  useEffect(() => {
    if (state !== 'live') return;
    const id = window.setInterval(() => {
      setElapsedSeconds(prev => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [state]);

  const startPlayback = useCallback(async () => {
    const el = audioRef.current;
    if (!el) return;
    clearRetryTimer();
    if (!broadcast.streamUrl) {
      setState('unconfigured');
      setStatusMessage('The live stream is awaiting administrator configuration.');
      return;
    }
    userPausedRef.current = false;
    setState('connecting');
    setStatusMessage('Connecting to In His Presence…');
    try {
      if (el.src !== broadcast.streamUrl) {
        el.src = broadcast.streamUrl;
      }
      el.volume = volume;
      el.muted = muted;
      await el.play();
      retryCountRef.current = 0;
      setState('live');
      setStatusMessage('Live now · In His Presence');
    } catch {
      setState('error');
      setStatusMessage('Unable to start the stream. Check your connection and retry.');
    }
  }, [broadcast.streamUrl, clearRetryTimer, muted, volume]);

  const pausePlayback = useCallback(() => {
    clearRetryTimer();
    userPausedRef.current = true;
    retryCountRef.current = 0;
    audioRef.current?.pause();
    setState('paused');
    setStatusMessage('Paused · Return anytime');
  }, [clearRetryTimer]);

  const togglePlay = useCallback(async () => {
    if (state === 'live' || state === 'connecting' || state === 'buffering' || state === 'reconnecting') {
      pausePlayback();
    } else {
      await startPlayback();
    }
  }, [state, pausePlayback, startPlayback]);

  const retry = useCallback(async () => {
    retryCountRef.current = 0;
    await refreshBroadcast();
    await startPlayback();
  }, [refreshBroadcast, startPlayback]);

  const scheduleReconnect = useCallback(() => {
    if (userPausedRef.current || !broadcast.streamUrl) return;
    if (retryCountRef.current >= MAX_RETRIES) {
      setState('error');
      setStatusMessage('Stream connection interrupted. Tap retry to reconnect.');
      return;
    }
    retryCountRef.current += 1;
    const delay = Math.min(8000, 1500 * Math.pow(2, retryCountRef.current - 1));
    setState('reconnecting');
    setStatusMessage(`Reconnecting (${retryCountRef.current}/${MAX_RETRIES})…`);
    clearRetryTimer();
    retryTimerRef.current = window.setTimeout(() => {
      if (userPausedRef.current || !audioRef.current) return;
      audioRef.current.load();
      audioRef.current.play().catch(() => {
        scheduleReconnect();
      });
    }, delay);
  }, [broadcast.streamUrl, clearRetryTimer]);

  // Register Media Session controls for mobile lock screens & media keys
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: broadcast.currentProgramme || broadcast.displayName,
        artist: 'The Bride Online Radio',
        album: broadcast.displayName,
      });
      navigator.mediaSession.setActionHandler('play', () => { void startPlayback(); });
      navigator.mediaSession.setActionHandler('pause', () => { pausePlayback(); });
    } catch {
      // Ignore browsers that reject partial MediaMetadata updates.
    }
  }, [broadcast, startPlayback, pausePlayback]);

  const setVolume = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(1, next));
    setVolumeState(clamped);
    if (clamped > 0 && muted) setMuted(false);
    try {
      window.localStorage.setItem('bride-volume', String(clamped));
    } catch {
      // Ignore storage access errors.
    }
  }, [muted]);

  const toggleMute = useCallback(() => {
    setMuted(prev => !prev);
  }, []);

  const playing = state === 'live' || state === 'connecting' || state === 'buffering' || state === 'reconnecting';

  return (
    <AudioContext.Provider
      value={{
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
        refreshBroadcast,
      }}
    >
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => {
          retryCountRef.current = 0;
          setState('live');
          setStatusMessage('Live now · In His Presence');
        }}
        onWaiting={() => {
          if (!userPausedRef.current) {
            setState('buffering');
            setStatusMessage('Buffering audio…');
          }
        }}
        onPause={() => {
          if (userPausedRef.current) {
            setState('paused');
            setStatusMessage('Paused · Return anytime');
          }
        }}
        onStalled={() => scheduleReconnect()}
        onError={() => {
          if (!userPausedRef.current && broadcast.streamUrl) {
            scheduleReconnect();
          } else if (!broadcast.streamUrl) {
            setState('unconfigured');
            setStatusMessage('Stream URL not configured yet');
          }
        }}
      />
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  return useContext(AudioContext);
}

export function formatElapsed(totalSeconds: number) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
