'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';

export type ToastTone = 'info' | 'ok' | 'warn' | 'err';

type ToastItem = {
  id: string;
  message: string;
  tone: ToastTone;
};

type ToastContextValue = {
  notify: (message: string, tone?: ToastTone) => void;
};

const ToastContext = createContext<ToastContextValue>({ notify: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts(items => items.filter(item => item.id !== id));
  }, []);

  const notify = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(items => [...items.slice(-2), { id, message, tone }]);
    window.setTimeout(() => dismiss(id), 4200);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-atomic="true">
        {toasts.map(item => (
          <div key={item.id} className={`toast-item is-${item.tone}`} role={item.tone === 'err' ? 'alert' : 'status'}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, flex: 1 }}>
              {item.tone === 'ok' ? (
                <CheckCircle2 size={16} aria-hidden="true" style={{ color: 'var(--status-ok)', flexShrink: 0 }} />
              ) : item.tone === 'err' || item.tone === 'warn' ? (
                <AlertCircle size={16} aria-hidden="true" style={{ color: item.tone === 'err' ? 'var(--status-err)' : 'var(--status-warn)', flexShrink: 0 }} />
              ) : (
                <Info size={16} aria-hidden="true" style={{ color: 'var(--accent)', flexShrink: 0 }} />
              )}
              <span>{item.message}</span>
            </span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              style={{ border: 0, background: 'transparent', color: 'var(--ink-muted)', padding: 2, display: 'grid', placeItems: 'center' }}
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
