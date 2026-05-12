import { useSSE } from '../../hooks/useSSE';
import { useProjectStore } from '../../lib/store';

interface SSEProgressPanelProps {
  projectId: string;
}

export default function SSEProgressPanel({ projectId }: SSEProgressPanelProps) {
  const { sseMessages, addSseMessage, sseConnected, setSseConnected } = useProjectStore();

  useSSE({
    projectId,
    onMessage: (data) => {
      const msg = typeof data === 'string' ? data : JSON.stringify(data);
      addSseMessage(msg);
    },
  });

  return (
    <div className="bg-surface-900 rounded-xl p-4 font-mono text-xs">
      <div className="flex items-center gap-2 mb-3">
        <div className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-400' : 'bg-red-400'}`} />
        <span className="text-surface-400">{sseConnected ? 'Live' : 'Disconnected'}</span>
      </div>
      <div className="max-h-48 overflow-y-auto space-y-1">
        {sseMessages.length === 0 ? (
          <p className="text-surface-500 italic">Waiting for updates...</p>
        ) : (
          sseMessages.map((msg, i) => (
            <p key={i} className="text-surface-300 break-all leading-relaxed">
              <span className="text-surface-500">{`[${i + 1}]`}</span> {msg}
            </p>
          ))
        )}
      </div>
    </div>
  );
}
