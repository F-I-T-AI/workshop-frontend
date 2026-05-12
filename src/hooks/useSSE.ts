import { useEffect, useRef, useState } from 'react';

interface UseSSEOptions {
  projectId: string | null;
  onMessage?: (data: unknown) => void;
}

export function useSSE({ projectId, onMessage }: UseSSEOptions) {
  const [connected, setConnected] = useState(false);
  const sourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!projectId) return;

    const es = new EventSource(`/api/projects/${projectId}/progress`);
    sourceRef.current = es;

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);

    es.addEventListener('progress', (e) => {
      try {
        const data = JSON.parse(e.data);
        onMessage?.(data);
      } catch {
        onMessage?.(e.data);
      }
    });

    es.addEventListener('step', (e) => {
      try {
        const data = JSON.parse(e.data);
        onMessage?.({ type: 'step', ...data });
      } catch {
        onMessage?.({ type: 'step', raw: e.data });
      }
    });

    return () => {
      es.close();
      sourceRef.current = null;
    };
  }, [projectId, onMessage]);

  return { connected };
}
