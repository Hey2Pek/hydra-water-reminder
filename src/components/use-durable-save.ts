import { useRef, useState } from 'react';
import { flushAppStore } from '../store/useAppStore';

/** Retry persistence, never insert the same record twice. */
export function useDurableSave(onSaved: () => void) {
  const pending = useRef(false);
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const save = async (action: () => void) => {
    if (running.current) return;
    running.current = true; setBusy(true); setFailed(false);
    try {
      if (!pending.current) { action(); pending.current = true; }
      await flushAppStore();
      pending.current = false; onSaved();
    } catch { setFailed(true); }
    finally { running.current = false; setBusy(false); }
  };
  return { save, busy, failed, locked: busy || failed };
}
